import {
  BENCHMARKS,
  formatBenchmarkPrice,
  formatChangePercent,
  resolveBenchmarkSpec,
} from "./catalog.ts";
import { renderFscCalculatorScript } from "./embed-fsc.ts";
import { renderTickerScript } from "./embed-ticker.ts";
import {
  fetchPriceSnapshot,
  lookupBenchmarkPrice,
  type CacheLike,
  type MemoryCacheEntry,
} from "./prices.ts";
import { renderShowcaseHtml } from "./showcase.ts";
import {
  parseBadgeStyle,
  parseBadgeTheme,
  renderErrorBadgeSvg,
  renderPriceBadgeSvg,
} from "./svg-badge.ts";

export interface RuntimeDeps {
  fetcher?: typeof fetch;
  cache?: CacheLike | null;
  memoryCache?: Map<string, MemoryCacheEntry> | null;
  nowMs?: number;
}

const DEFAULT_UPSTREAM_URL = "https://api.oilpriceapi.com/v1/demo/prices";
const DEFAULT_AUTH_UPSTREAM_URL =
  "https://api.oilpriceapi.com/v1/prices/latest?by_code=WTI_USD,BRENT_CRUDE_USD,DIESEL_RETAIL_USD,DIESEL_USD,NATURAL_GAS_USD,HEATING_OIL_USD,GASOLINE_USD,VLSFO&format=array";
const DEFAULT_FALLBACK_URL = "https://api.oilpriceapi.com/v1/sample";
const DEFAULT_VERIFY_URL = "https://www.oilpriceapi.com/verify";
const BADGE_CACHE_CONTROL = "public, max-age=60, s-maxage=60, stale-while-revalidate=300";
const EMBED_CACHE_CONTROL = "public, max-age=300, s-maxage=300, stale-while-revalidate=3600";

function corsHeaders(extra: Record<string, string> = {}): Headers {
  const headers = new Headers({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Accept, Content-Type",
    "X-Content-Type-Options": "nosniff",
    ...extra,
  });
  return headers;
}

function respondBody(
  request: Request,
  body: string,
  status: number,
  headers: Headers
): Response {
  return new Response(request.method === "HEAD" ? null : body, {
    status,
    headers,
  });
}

function getConfig(env: Partial<Env> & { OILPRICEAPI_KEY?: string }) {
  const apiKey = env.OILPRICEAPI_KEY;
  const configuredUpstream = env.OILPRICEAPI_UPSTREAM_URL || DEFAULT_UPSTREAM_URL;
  const upstreamUrl =
    apiKey && configuredUpstream === DEFAULT_UPSTREAM_URL
      ? DEFAULT_AUTH_UPSTREAM_URL
      : configuredUpstream;
  const fallbackUrl = env.OILPRICEAPI_FALLBACK_URL || DEFAULT_FALLBACK_URL;
  const verifyUrl = env.VERIFY_URL || DEFAULT_VERIFY_URL;
  const ttlSeconds = Number(env.CACHE_TTL_SECONDS) || 60;
  return { upstreamUrl, fallbackUrl, verifyUrl, ttlSeconds, apiKey };
}

export async function handleRequest(
  request: Request,
  env: Partial<Env> & { OILPRICEAPI_KEY?: string },
  ctx: Pick<ExecutionContext, "waitUntil">,
  deps: RuntimeDeps = {}
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const cfg = getConfig(env);

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders({ "Access-Control-Max-Age": "86400" }),
    });
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(
      JSON.stringify({
        error: "method_not_allowed",
        message: "Only GET, HEAD, and OPTIONS requests are supported.",
      }),
      {
        status: 405,
        headers: corsHeaders({
          "Content-Type": "application/json; charset=utf-8",
          Allow: "GET, HEAD, OPTIONS",
        }),
      }
    );
  }

  // Health check
  if (path === "/health") {
    const payload = JSON.stringify({
      status: "ok",
      service: "oilpriceapi-widgets",
      timestamp: new Date().toISOString(),
    });
    return respondBody(
      request,
      payload,
      200,
      corsHeaders({
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      })
    );
  }

  // Drop-in Embed Scripts
  if (path === "/embed/fsc-calculator.js") {
    const script = renderFscCalculatorScript({
      apiBaseUrl: url.origin,
      verifyUrl: cfg.verifyUrl,
    });
    return respondBody(
      request,
      script,
      200,
      corsHeaders({
        "Content-Type": "application/javascript; charset=utf-8",
        "Cache-Control": EMBED_CACHE_CONTROL,
      })
    );
  }

  if (path === "/embed/ticker.js") {
    const script = renderTickerScript({
      apiBaseUrl: url.origin,
      verifyUrl: cfg.verifyUrl,
    });
    return respondBody(
      request,
      script,
      200,
      corsHeaders({
        "Content-Type": "application/javascript; charset=utf-8",
        "Cache-Control": EMBED_CACHE_CONTROL,
      })
    );
  }

  // Live Verified SVG Price Badges: GET /badge/:code.svg (or /badge/:code)
  if (path.startsWith("/badge/")) {
    const rawSegment = decodeURIComponent(path.slice("/badge/".length)).replace(/\/+$/, "");
    const spec = resolveBenchmarkSpec(rawSegment);

    if (!spec) {
      const svg = renderErrorBadgeSvg(rawSegment || "badge", "unknown code");
      return respondBody(
        request,
        svg,
        404,
        corsHeaders({
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Cache-Control": "public, max-age=60",
          "X-Error": `Unknown code '${rawSegment}'. Try wti, brent, diesel, natgas, heating_oil, gasoline, vlsfo.`,
        })
      );
    }

    const snapshot = await fetchPriceSnapshot({
      upstreamUrl: cfg.upstreamUrl,
      fallbackUrl: cfg.fallbackUrl,
      ttlSeconds: cfg.ttlSeconds,
      apiKey: cfg.apiKey,
      fetcher: deps.fetcher,
      cache: deps.cache,
      memoryCache: deps.memoryCache,
      nowMs: deps.nowMs,
      waitUntil: (p) => ctx.waitUntil(p),
    });

    const item = lookupBenchmarkPrice(snapshot, spec);
    const style = parseBadgeStyle(url.searchParams.get("style"));
    const theme = parseBadgeTheme(url.searchParams.get("theme"));
    const customLabel = url.searchParams.get("label");
    const showChange = url.searchParams.get("change") === "1" || url.searchParams.get("change") === "true";
    const verified = url.searchParams.get("verified") !== "0";

    const label = customLabel && customLabel.trim() ? customLabel.trim() : spec.label;

    let svg: string;
    if (item) {
      const formattedPrice = formatBenchmarkPrice(item.price, spec);
      const changeText = showChange ? formatChangePercent(item.change_24h) : null;
      const changeDirection =
        typeof item.change_24h === "number" && Number.isFinite(item.change_24h)
          ? item.change_24h > 0
            ? "up"
            : item.change_24h < 0
              ? "down"
              : "flat"
          : "flat";

      svg = renderPriceBadgeSvg({
        label,
        value: formattedPrice,
        changeText,
        changeDirection,
        verified,
        stale: snapshot.stale || Boolean(item.stale),
        style,
        theme,
      });
    } else {
      svg = renderPriceBadgeSvg({
        label,
        value: "Live via API",
        verified: false,
        unavailable: true,
        style,
        theme,
        ariaLabel: `${label}: Live via OilPriceAPI`,
      });
    }

    console.log(
      JSON.stringify({
        event: "badge_served",
        code: spec.canonicalCode,
        style,
        theme,
        cache: snapshot.cacheStatus,
        available: Boolean(item),
      })
    );

    return respondBody(
      request,
      svg,
      200,
      corsHeaders({
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": BADGE_CACHE_CONTROL,
        "X-Cache": snapshot.cacheStatus,
        "X-Benchmark-Code": spec.canonicalCode,
      })
    );
  }

  // Normalized JSON live proxy for widgets and developers: GET /api/live
  if (path === "/api/live") {
    const snapshot = await fetchPriceSnapshot({
      upstreamUrl: cfg.upstreamUrl,
      fallbackUrl: cfg.fallbackUrl,
      ttlSeconds: cfg.ttlSeconds,
      apiKey: cfg.apiKey,
      fetcher: deps.fetcher,
      cache: deps.cache,
      memoryCache: deps.memoryCache,
      nowMs: deps.nowMs,
      waitUntil: (p) => ctx.waitUntil(p),
    });

    const requestedCode = url.searchParams.get("code");
    const benchmarks: Record<string, unknown> = {};

    for (const spec of BENCHMARKS) {
      const item = lookupBenchmarkPrice(snapshot, spec);
      if (!item) continue;
      benchmarks[spec.canonicalCode] = {
        code: spec.canonicalCode,
        upstream_code: item.code,
        slug: spec.slug,
        label: spec.label,
        name: item.name && item.name !== item.code ? item.name : spec.label,
        price: item.price,
        formatted: formatBenchmarkPrice(item.price, spec),
        unit: spec.unit,
        currency: item.currency,
        change_24h: item.change_24h ?? null,
        updated_at: item.updated_at,
        source: item.source ?? "OilPriceAPI",
      };
    }

    if (requestedCode) {
      const spec = resolveBenchmarkSpec(requestedCode);
      if (!spec) {
        return respondBody(
          request,
          JSON.stringify({
            status: "error",
            error: "unknown_code",
            message: `Unknown benchmark code '${requestedCode}'.`,
            valid_codes: BENCHMARKS.map((b) => b.canonicalCode),
          }),
          404,
          corsHeaders({
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=60",
          })
        );
      }
      const single = benchmarks[spec.canonicalCode] ?? null;
      return respondBody(
        request,
        JSON.stringify({
          status: single ? "ok" : "unavailable",
          code: spec.canonicalCode,
          benchmark: single,
          updated_at: snapshot.fetchedAt,
          stale: snapshot.stale,
          verify_url: `${cfg.verifyUrl}?utm_source=embed-widget`,
        }),
        200,
        corsHeaders({
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": BADGE_CACHE_CONTROL,
          "X-Cache": snapshot.cacheStatus,
        })
      );
    }

    return respondBody(
      request,
      JSON.stringify({
        status: "ok",
        cached_ttl_seconds: cfg.ttlSeconds,
        cache_status: snapshot.cacheStatus,
        stale: snapshot.stale,
        updated_at: snapshot.fetchedAt,
        verify_url: `${cfg.verifyUrl}?utm_source=embed-widget`,
        benchmarks,
      }),
      200,
      corsHeaders({
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": BADGE_CACHE_CONTROL,
        "X-Cache": snapshot.cacheStatus,
      })
    );
  }

  // Interactive Preview & Copy-Embed Showcase Page: GET /
  if (path === "/" || path === "/index.html") {
    const snapshot = await fetchPriceSnapshot({
      upstreamUrl: cfg.upstreamUrl,
      fallbackUrl: cfg.fallbackUrl,
      ttlSeconds: cfg.ttlSeconds,
      apiKey: cfg.apiKey,
      fetcher: deps.fetcher,
      cache: deps.cache,
      memoryCache: deps.memoryCache,
      nowMs: deps.nowMs,
      waitUntil: (p) => ctx.waitUntil(p),
    });

    const html = renderShowcaseHtml({
      origin: url.origin,
      verifyUrl: cfg.verifyUrl,
      updatedAt: snapshot.fetchedAt,
      cacheStatus: snapshot.cacheStatus,
    });

    return respondBody(
      request,
      html,
      200,
      corsHeaders({
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": BADGE_CACHE_CONTROL,
        "X-Cache": snapshot.cacheStatus,
      })
    );
  }

  return respondBody(
    request,
    JSON.stringify({
      error: "not_found",
      message: `Route '${path}' not found.`,
      endpoints: [
        "GET /",
        "GET /badge/:code.svg (e.g. /badge/wti.svg, /badge/brent.svg, /badge/diesel.svg)",
        "GET /embed/fsc-calculator.js",
        "GET /embed/ticker.js",
        "GET /api/live",
        "GET /health",
      ],
    }),
    404,
    corsHeaders({
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=60",
    })
  );
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return handleRequest(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
