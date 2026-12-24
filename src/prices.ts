import type { BenchmarkSpec } from "./catalog.ts";

export interface UpstreamPriceItem {
  code: string;
  name: string;
  price: number;
  currency: string;
  updated_at: string;
  observed_at?: string;
  change_24h?: number | null;
  source?: string;
  stale?: boolean;
}

export interface PriceSnapshot {
  prices: Record<string, UpstreamPriceItem>;
  fetchedAt: string;
  cacheStatus: "HIT" | "MISS" | "STALE";
  stale: boolean;
  upstreamSource?: string;
  upstreamError?: string;
}

export interface CacheLike {
  match(request: Request | string): Promise<Response | undefined>;
  put(request: Request | string, response: Response): Promise<void>;
}

export interface MemoryCacheEntry {
  prices: Record<string, UpstreamPriceItem>;
  fetchedAt: string;
  expiresAtMs: number;
  staleUntilMs: number;
  upstreamSource: string;
}

export interface FetchPricesOptions {
  upstreamUrl: string;
  fallbackUrl?: string;
  ttlSeconds: number;
  apiKey?: string;
  fetcher?: typeof fetch;
  cache?: CacheLike | null;
  memoryCache?: Map<string, MemoryCacheEntry> | null;
  nowMs?: number;
  waitUntil?: (promise: Promise<unknown>) => void;
}

const FRESH_CACHE_KEY = "https://oilpriceapi-widgets.internal/cache/v1/prices-fresh.json";
const STALE_CACHE_KEY = "https://oilpriceapi-widgets.internal/cache/v1/prices-stale.json";
const STALE_TTL_SECONDS = 86_400; // 24 hours resilience window

/**
 * Isolate-level cache of public benchmark snapshots (keyed only by upstream URL,
 * never user/request state). Guarantees sub-ms edge hits alongside PoP-wide
 * caches.default caching on custom domains.
 */
const ISOLATE_PRICE_CACHE = new Map<string, MemoryCacheEntry>();

interface CachedEnvelope {
  prices: Record<string, UpstreamPriceItem>;
  fetchedAt: string;
  upstreamSource?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseUpstreamPayload(payload: unknown): Record<string, UpstreamPriceItem> {
  if (!isRecord(payload)) {
    return {};
  }

  let rawList: unknown[] = [];
  if (Array.isArray(payload.data)) {
    rawList = payload.data;
  } else if (isRecord(payload.data) && Array.isArray(payload.data.prices)) {
    rawList = payload.data.prices;
  } else if (Array.isArray(payload.prices)) {
    rawList = payload.prices;
  } else if (isRecord(payload.data) && typeof payload.data.code === "string") {
    rawList = [payload.data];
  }

  const indexed: Record<string, UpstreamPriceItem> = {};

  for (const item of rawList) {
    if (!isRecord(item)) continue;
    const code = typeof item.code === "string" ? item.code.trim().toUpperCase() : "";
    const price = typeof item.price === "number" ? item.price : Number(item.price);
    if (!code || !Number.isFinite(price)) continue;

    const benchmarkObj = isRecord(item.benchmark) ? item.benchmark : null;
    const benchmarkName =
      benchmarkObj && typeof benchmarkObj.name === "string" && benchmarkObj.name.trim()
        ? benchmarkObj.name.trim()
        : null;

    const changesObj = isRecord(item.changes) ? item.changes : null;
    const change24hObj = changesObj && isRecord(changesObj["24h"]) ? changesObj["24h"] : null;
    const nestedChange24h =
      change24hObj &&
      typeof change24hObj.percent === "number" &&
      Number.isFinite(change24hObj.percent)
        ? change24hObj.percent
        : null;
    const change24h =
      typeof item.change_24h === "number" && Number.isFinite(item.change_24h)
        ? item.change_24h
        : nestedChange24h;

    indexed[code] = {
      code,
      name:
        typeof item.name === "string" && item.name.trim()
          ? item.name.trim()
          : benchmarkName ?? code,
      price,
      currency:
        typeof item.currency === "string" && item.currency.trim()
          ? item.currency.trim()
          : "USD",
      updated_at:
        typeof item.updated_at === "string" && item.updated_at.trim()
          ? item.updated_at.trim()
          : typeof item.created_at === "string" && item.created_at.trim()
            ? item.created_at.trim()
            : new Date().toISOString(),
      observed_at: typeof item.observed_at === "string" ? item.observed_at : undefined,
      change_24h: change24h,
      source: typeof item.source === "string" ? item.source : "OilPriceAPI",
      stale: Boolean(item.stale),
    };
  }

  return indexed;
}

function getDefaultCache(): CacheLike | null {
  try {
    const cfCaches = caches as unknown as { default?: CacheLike } | undefined;
    return cfCaches?.default ?? null;
  } catch {
    return null;
  }
}

async function readEnvelopeFromCache(
  cache: CacheLike | null,
  key: string
): Promise<CachedEnvelope | null> {
  if (!cache) return null;
  try {
    const cached = await cache.match(new Request(key));
    if (!cached) return null;
    const parsed: unknown = await cached.json();
    if (!isRecord(parsed) || !isRecord(parsed.prices) || typeof parsed.fetchedAt !== "string") {
      return null;
    }
    return {
      prices: parsed.prices as Record<string, UpstreamPriceItem>,
      fetchedAt: parsed.fetchedAt,
      upstreamSource:
        typeof parsed.upstreamSource === "string" ? parsed.upstreamSource : undefined,
    };
  } catch {
    return null;
  }
}

function writeEnvelopeToCache(
  cache: CacheLike | null,
  key: string,
  envelope: CachedEnvelope,
  maxAgeSeconds: number,
  waitUntil?: (promise: Promise<unknown>) => void
): void {
  if (!cache) return;
  const response = new Response(JSON.stringify(envelope), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": `public, max-age=${maxAgeSeconds}, s-maxage=${maxAgeSeconds}`,
    },
  });
  const writePromise = cache.put(new Request(key), response).catch((err: unknown) => {
    console.error(
      JSON.stringify({
        event: "cache_put_failed",
        key,
        error: err instanceof Error ? err.message : String(err),
      })
    );
  });
  if (waitUntil) {
    waitUntil(writePromise);
  }
}

async function fetchSingleUpstream(
  url: string,
  doFetch: typeof fetch,
  apiKey?: string
): Promise<{ prices: Record<string, UpstreamPriceItem> } | { error: string }> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "OilPriceAPI-Widgets-Worker/1.0 (+https://www.oilpriceapi.com/verify)",
  };
  if (apiKey) {
    headers.Authorization = `Token ${apiKey}`;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    let response: Response;
    try {
      response = await doFetch(url, {
        method: "GET",
        headers,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      return { error: `Upstream HTTP ${response.status}` };
    }

    const payload: unknown = await response.json();
    const prices = parseUpstreamPayload(payload);
    if (Object.keys(prices).length === 0) {
      return { error: "Upstream returned empty price set" };
    }
    return { prices };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

export async function fetchPriceSnapshot(options: FetchPricesOptions): Promise<PriceSnapshot> {
  const cache = options.cache === undefined ? getDefaultCache() : options.cache;
  const memCache =
    options.memoryCache === undefined ? ISOLATE_PRICE_CACHE : options.memoryCache;
  const ttlSeconds = Math.max(10, Math.min(3600, Math.floor(options.ttlSeconds || 60)));
  const nowMs = options.nowMs ?? Date.now();
  const memKey = options.upstreamUrl;

  // 1. Check isolate memory cache (fast path before Edge Cache API)
  const memEntry = memCache?.get(memKey);
  if (memEntry && nowMs < memEntry.expiresAtMs && Object.keys(memEntry.prices).length > 0) {
    return {
      prices: memEntry.prices,
      fetchedAt: memEntry.fetchedAt,
      cacheStatus: "HIT",
      stale: false,
      upstreamSource: memEntry.upstreamSource,
    };
  }

  // 2. Check Cloudflare Edge Cache API (PoP-wide on custom domains)
  const freshHit = await readEnvelopeFromCache(cache, FRESH_CACHE_KEY);
  if (freshHit && Object.keys(freshHit.prices).length > 0) {
    memCache?.set(memKey, {
      prices: freshHit.prices,
      fetchedAt: freshHit.fetchedAt,
      expiresAtMs: nowMs + ttlSeconds * 1000,
      staleUntilMs: nowMs + STALE_TTL_SECONDS * 1000,
      upstreamSource: freshHit.upstreamSource ?? options.upstreamUrl,
    });
    return {
      prices: freshHit.prices,
      fetchedAt: freshHit.fetchedAt,
      cacheStatus: "HIT",
      stale: false,
      upstreamSource: freshHit.upstreamSource,
    };
  }

  const doFetch = options.fetcher ?? fetch;
  const primary = await fetchSingleUpstream(options.upstreamUrl, doFetch, options.apiKey);

  if ("prices" in primary) {
    const fetchedAt = new Date(nowMs).toISOString();
    const envelope: CachedEnvelope = {
      prices: primary.prices,
      fetchedAt,
      upstreamSource: options.upstreamUrl,
    };
    memCache?.set(memKey, {
      prices: primary.prices,
      fetchedAt,
      expiresAtMs: nowMs + ttlSeconds * 1000,
      staleUntilMs: nowMs + STALE_TTL_SECONDS * 1000,
      upstreamSource: options.upstreamUrl,
    });
    writeEnvelopeToCache(cache, FRESH_CACHE_KEY, envelope, ttlSeconds, options.waitUntil);
    writeEnvelopeToCache(
      cache,
      STALE_CACHE_KEY,
      envelope,
      STALE_TTL_SECONDS,
      options.waitUntil
    );
    return {
      prices: primary.prices,
      fetchedAt,
      cacheStatus: "MISS",
      stale: false,
      upstreamSource: options.upstreamUrl,
    };
  }

  const primaryError = primary.error;
  console.error(
    JSON.stringify({
      event: "upstream_fetch_degraded",
      upstreamUrl: options.upstreamUrl,
      error: primaryError,
    })
  );

  // 3. Fallback to secondary public endpoint (e.g. /v1/sample) if primary failed (e.g. 429)
  if (options.fallbackUrl && options.fallbackUrl !== options.upstreamUrl) {
    const secondary = await fetchSingleUpstream(options.fallbackUrl, doFetch, options.apiKey);
    if ("prices" in secondary) {
      // Merge with any previously cached stale prices so additional benchmarks remain available
      const priorStale =
        (memEntry && nowMs < memEntry.staleUntilMs ? memEntry.prices : null) ??
        (await readEnvelopeFromCache(cache, STALE_CACHE_KEY))?.prices ??
        {};
      const merged = { ...priorStale, ...secondary.prices };
      const fetchedAt = new Date(nowMs).toISOString();
      // Cache fallback for 180s to stay comfortably inside hourly sample limits
      const fallbackTtl = Math.max(ttlSeconds, 180);
      const envelope: CachedEnvelope = {
        prices: merged,
        fetchedAt,
        upstreamSource: options.fallbackUrl,
      };
      memCache?.set(memKey, {
        prices: merged,
        fetchedAt,
        expiresAtMs: nowMs + fallbackTtl * 1000,
        staleUntilMs: nowMs + STALE_TTL_SECONDS * 1000,
        upstreamSource: options.fallbackUrl,
      });
      writeEnvelopeToCache(cache, FRESH_CACHE_KEY, envelope, fallbackTtl, options.waitUntil);
      writeEnvelopeToCache(
        cache,
        STALE_CACHE_KEY,
        envelope,
        STALE_TTL_SECONDS,
        options.waitUntil
      );
      return {
        prices: merged,
        fetchedAt,
        cacheStatus: "MISS",
        stale: false,
        upstreamSource: options.fallbackUrl,
        upstreamError: primaryError,
      };
    }
    console.error(
      JSON.stringify({
        event: "fallback_fetch_degraded",
        fallbackUrl: options.fallbackUrl,
        error: secondary.error,
      })
    );
  }

  // 4. Stale resilience fallback (isolate memory or 24h Cache API)
  if (memEntry && nowMs < memEntry.staleUntilMs && Object.keys(memEntry.prices).length > 0) {
    return {
      prices: memEntry.prices,
      fetchedAt: memEntry.fetchedAt,
      cacheStatus: "STALE",
      stale: true,
      upstreamSource: memEntry.upstreamSource,
      upstreamError: primaryError,
    };
  }

  const staleHit = await readEnvelopeFromCache(cache, STALE_CACHE_KEY);
  if (staleHit && Object.keys(staleHit.prices).length > 0) {
    return {
      prices: staleHit.prices,
      fetchedAt: staleHit.fetchedAt,
      cacheStatus: "STALE",
      stale: true,
      upstreamSource: staleHit.upstreamSource,
      upstreamError: primaryError,
    };
  }

  return {
    prices: {},
    fetchedAt: new Date(nowMs).toISOString(),
    cacheStatus: "MISS",
    stale: true,
    upstreamError: primaryError,
  };
}

export function lookupBenchmarkPrice(
  snapshot: PriceSnapshot,
  spec: BenchmarkSpec
): UpstreamPriceItem | null {
  for (const upstreamCode of spec.upstreamCodes) {
    const found = snapshot.prices[upstreamCode.toUpperCase()];
    if (found && Number.isFinite(found.price)) {
      return found;
    }
  }
  return null;
}
