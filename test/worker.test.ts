import { describe, expect, it, vi } from "vitest";
import { handleRequest } from "../src/index.ts";
import type { CacheLike } from "../src/prices.ts";

const SAMPLE_UPSTREAM_PAYLOAD = {
  status: "success",
  data: {
    prices: [
      {
        code: "WTI_USD",
        name: "WTI Crude Oil (Front-Month Futures)",
        price: 81.31,
        currency: "USD",
        updated_at: "2026-12-24T02:36:15Z",
        change_24h: -3.27,
        source: "OilPriceAPI",
        stale: false,
      },
      {
        code: "BRENT_CRUDE_USD",
        name: "ICE Brent Crude Front-Month Futures",
        price: 90.48,
        currency: "USD",
        updated_at: "2026-12-24T02:36:18Z",
        change_24h: -3.0,
        source: "OilPriceAPI",
        stale: false,
      },
      {
        code: "DIESEL_RETAIL_USD",
        name: "Diesel Retail (DOE National)",
        price: 4.786,
        currency: "USD",
        updated_at: "2026-12-22T15:23:14Z",
        change_24h: null,
        source: "OilPriceAPI",
        stale: false,
      },
      {
        code: "NATURAL_GAS_USD",
        name: "US Natural Gas",
        price: 3.5,
        currency: "USD",
        updated_at: "2026-12-24T02:27:03Z",
        change_24h: -0.28,
        source: "OilPriceAPI",
        stale: false,
      },
      {
        code: "HEATING_OIL_USD",
        name: "NY Harbor ULSD Futures (NYMEX HO)",
        price: 3.3,
        currency: "USD",
        updated_at: "2026-12-24T02:10:39Z",
        change_24h: -3.23,
        source: "OilPriceAPI",
        stale: false,
      },
      {
        code: "GASOLINE_USD",
        name: "Gasoline",
        price: 2.48,
        currency: "USD",
        updated_at: "2026-12-24T00:25:36Z",
        change_24h: 0.4,
        source: "OilPriceAPI",
        stale: false,
      },
    ],
  },
};

function createMemoryCache(): CacheLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    async match(req: Request | string): Promise<Response | undefined> {
      const key = typeof req === "string" ? req : req.url;
      const body = store.get(key);
      if (body === undefined) return undefined;
      return new Response(body, {
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    },
    async put(req: Request | string, res: Response): Promise<void> {
      const key = typeof req === "string" ? req : req.url;
      store.set(key, await res.text());
    },
  };
}

function createCtx() {
  const pending: Promise<unknown>[] = [];
  return {
    ctx: {
      waitUntil(p: Promise<unknown>) {
        pending.push(p);
      },
    },
    async flush() {
      await Promise.all(pending);
    },
  };
}

describe("Cloudflare Worker HTTP routes, caching & resilience", () => {
  it("serves live verified SVG badge with required headers and caches upstream for 60s", async () => {
    const cache = createMemoryCache();
    const fetcher = vi.fn(async () =>
      new Response(JSON.stringify(SAMPLE_UPSTREAM_PAYLOAD), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const { ctx, flush } = createCtx();
    const res1 = await handleRequest(
      new Request("https://widgets.test/badge/wti.svg"),
      {},
      ctx,
      { cache, memoryCache: null, fetcher }
    );
    await flush();

    expect(res1.status).toBe(200);
    expect(res1.headers.get("Content-Type")).toBe("image/svg+xml; charset=utf-8");
    expect(res1.headers.get("Cache-Control")).toBe(
      "public, max-age=60, s-maxage=60, stale-while-revalidate=300"
    );
    expect(res1.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(res1.headers.get("X-Cache")).toBe("MISS");
    const svg1 = await res1.text();
    expect(svg1).toContain("WTI Crude");
    expect(svg1).toContain("$81.31/bbl");
    expect(svg1).toContain("· Verified");
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Second request hits edge cache without calling origin
    const res2 = await handleRequest(
      new Request("https://widgets.test/badge/brent.svg?style=minimal&theme=light&change=1"),
      {},
      ctx,
      { cache, memoryCache: null, fetcher }
    );
    expect(res2.status).toBe(200);
    expect(res2.headers.get("X-Cache")).toBe("HIT");
    const svg2 = await res2.text();
    expect(svg2).toContain("Brent Crude");
    expect(svg2).toContain("$90.48/bbl");
    expect(svg2).toContain("-3.0%");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("falls back to 24h stale cache when upstream returns 429 rate-limit", async () => {
    const cache = createMemoryCache();
    const okFetcher = vi.fn(async () =>
      new Response(JSON.stringify(SAMPLE_UPSTREAM_PAYLOAD), { status: 200 })
    );
    const { ctx, flush } = createCtx();

    // Prime fresh + stale cache
    await handleRequest(new Request("https://widgets.test/badge/diesel.svg"), {}, ctx, {
      cache,
      memoryCache: null,
      fetcher: okFetcher,
    });
    await flush();

    // Evict fresh cache entry, keep stale cache entry
    cache.store.delete("https://oilpriceapi-widgets.internal/cache/v1/prices-fresh.json");

    const rateLimitedFetcher = vi.fn(async () => new Response("rate limited", { status: 429 }));
    const res = await handleRequest(
      new Request("https://widgets.test/badge/diesel.svg"),
      {},
      ctx,
      { cache, memoryCache: null, fetcher: rateLimitedFetcher }
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("X-Cache")).toBe("STALE");
    const svg = await res.text();
    expect(svg).toContain("US Retail Diesel");
    expect(svg).toContain("$4.786/gal");
  });

  it("falls back to /v1/sample when /v1/demo/prices returns 429 and caches in isolate memory", async () => {
    const memoryCache = new Map();
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const target = String(input);
      if (target.includes("/v1/demo/prices")) {
        return new Response("rate limited", { status: 429 });
      }
      return new Response(
        JSON.stringify({
          status: "success",
          data: {
            prices: [
              {
                code: "WTI_USD",
                name: "WTI Crude Oil",
                price: 81.28,
                currency: "USD",
                updated_at: "2026-12-24T02:46:07Z",
              },
            ],
          },
        }),
        { status: 200 }
      );
    });
    const { ctx } = createCtx();

    const res1 = await handleRequest(
      new Request("https://widgets.test/badge/wti.svg"),
      {},
      ctx,
      { cache: null, memoryCache, fetcher }
    );
    expect(res1.status).toBe(200);
    expect(await res1.text()).toContain("$81.28/bbl");
    expect(fetcher).toHaveBeenCalledTimes(2);

    // Second request hits isolate memory cache with zero upstream calls
    const res2 = await handleRequest(
      new Request("https://widgets.test/badge/wti.svg"),
      {},
      ctx,
      { cache: null, memoryCache, fetcher }
    );
    expect(res2.status).toBe(200);
    expect(res2.headers.get("X-Cache")).toBe("HIT");
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("handles all aliases including VLSFO and escapes custom XSS labels", async () => {
    const cache = createMemoryCache();
    const fetcher = vi.fn(async () =>
      new Response(JSON.stringify(SAMPLE_UPSTREAM_PAYLOAD), { status: 200 })
    );
    const { ctx, flush } = createCtx();

    const codes = ["wti", "brent", "diesel", "natgas", "vlsfo", "HEATING_OIL_USD", "GASOLINE_USD"];
    for (const code of codes) {
      const res = await handleRequest(
        new Request(`https://widgets.test/badge/${code}.svg`),
        {},
        ctx,
        { cache, memoryCache: null, fetcher }
      );
      await flush();
      expect(res.status, `badge ${code} should be 200`).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("image/svg+xml; charset=utf-8");
    }

    const xssRes = await handleRequest(
      new Request(
        "https://widgets.test/badge/wti.svg?label=%3Cscript%3Ealert(1)%3C/script%3E"
      ),
      {},
      ctx,
      { cache, memoryCache: null, fetcher }
    );
    const xssSvg = await xssRes.text();
    expect(xssSvg).not.toContain("<script>");
    expect(xssSvg).toContain("&lt;script&gt;");
  });

  it("returns 404 SVG with guidance header for unknown badge code", async () => {
    const { ctx } = createCtx();
    const res = await handleRequest(
      new Request("https://widgets.test/badge/does_not_exist.svg"),
      {},
      ctx,
      { cache: null }
    );
    expect(res.status).toBe(404);
    expect(res.headers.get("Content-Type")).toBe("image/svg+xml; charset=utf-8");
    expect(res.headers.get("X-Error")).toContain("wti");
    expect(await res.text()).toContain("unknown code");
  });

  it("serves embeddable JS widgets, normalized /api/live JSON, and interactive HTML showcase", async () => {
    const cache = createMemoryCache();
    const fetcher = vi.fn(async () =>
      new Response(JSON.stringify(SAMPLE_UPSTREAM_PAYLOAD), { status: 200 })
    );
    const { ctx, flush } = createCtx();

    const fscRes = await handleRequest(
      new Request("https://widgets.test/embed/fsc-calculator.js"),
      {},
      ctx,
      { cache, fetcher }
    );
    expect(fscRes.status).toBe(200);
    expect(fscRes.headers.get("Content-Type")).toBe("application/javascript; charset=utf-8");
    expect(fscRes.headers.get("Access-Control-Allow-Origin")).toBe("*");
    const fscJs = await fscRes.text();
    expect(fscJs).toContain("oilpriceapi-fsc-calculator");
    expect(fscJs).toContain("https://widgets.test");

    const tickerRes = await handleRequest(
      new Request("https://widgets.test/embed/ticker.js"),
      {},
      ctx,
      { cache, fetcher }
    );
    expect(tickerRes.status).toBe(200);
    expect(tickerRes.headers.get("Content-Type")).toBe("application/javascript; charset=utf-8");

    const liveRes = await handleRequest(
      new Request("https://widgets.test/api/live"),
      {},
      ctx,
      { cache, memoryCache: null, fetcher }
    );
    await flush();
    expect(liveRes.status).toBe(200);
    const liveJson = (await liveRes.json()) as {
      status: string;
      benchmarks: Record<string, { price: number; formatted: string }>;
    };
    expect(liveJson.status).toBe("ok");
    expect(liveJson.benchmarks.WTI_USD?.price).toBe(81.31);
    expect(liveJson.benchmarks.US_DIESEL?.price).toBe(4.786);
    expect(liveJson.benchmarks.US_DIESEL?.formatted).toBe("$4.786/gal");

    const homeRes = await handleRequest(
      new Request("https://widgets.test/"),
      {},
      ctx,
      { cache, memoryCache: null, fetcher }
    );
    expect(homeRes.status).toBe(200);
    expect(homeRes.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    const html = await homeRes.text();
    expect(html).toContain("<oilpriceapi-fsc-calculator");
    expect(html).toContain("<oilpriceapi-ticker");
    expect(html).toContain("/badge/wti.svg");
    expect(html).toContain("Metiri Labs LLC");
    expect(html).toContain("OilPriceAPI");
  });

  it("handles CORS preflight, HEAD, 405, and 404 cleanly", async () => {
    const { ctx } = createCtx();

    const optRes = await handleRequest(
      new Request("https://widgets.test/api/live", { method: "OPTIONS" }),
      {},
      ctx,
      { cache: null }
    );
    expect(optRes.status).toBe(204);
    expect(optRes.headers.get("Access-Control-Allow-Origin")).toBe("*");

    const postRes = await handleRequest(
      new Request("https://widgets.test/api/live", { method: "POST" }),
      {},
      ctx,
      { cache: null }
    );
    expect(postRes.status).toBe(405);

    const notFoundRes = await handleRequest(
      new Request("https://widgets.test/does-not-exist"),
      {},
      ctx,
      { cache: null }
    );
    expect(notFoundRes.status).toBe(404);
    const body = (await notFoundRes.json()) as { endpoints: string[] };
    expect(body.endpoints.length).toBeGreaterThan(0);

    const headRes = await handleRequest(
      new Request("https://widgets.test/health", { method: "HEAD" }),
      {},
      ctx,
      { cache: null }
    );
    expect(headRes.status).toBe(200);
    expect(await headRes.text()).toBe("");
  });

  it("uses authenticated /v1/prices/latest endpoint when OILPRICEAPI_KEY secret is configured", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const target = String(input);
      const auth = new Headers(init?.headers).get("Authorization");
      expect(target).toContain("/v1/prices/latest");
      expect(auth).toBe("Token opa_test_key");
      return new Response(
        JSON.stringify({
          status: "success",
          data: {
            prices: [
              {
                code: "VLSFO_SGSIN_USD",
                price: 779.0,
                currency: "USD",
                updated_at: "2026-12-24T02:09:08Z",
                changes: {
                  "24h": {
                    amount: 8.0,
                    percent: 1.04,
                  },
                },
              },
              {
                code: "DIESEL_RETAIL_USD",
                price: 4.786,
                currency: "USD",
                updated_at: "2026-12-22T15:23:14Z",
              },
            ],
          },
        }),
        { status: 200 }
      );
    });
    const { ctx } = createCtx();
    const memoryCache = new Map();
    const res = await handleRequest(
      new Request("https://widgets.oilpriceapi.com/badge/vlsfo.svg?change=1"),
      { OILPRICEAPI_KEY: "opa_test_key" },
      ctx,
      { cache: null, memoryCache, fetcher }
    );
    expect(res.status).toBe(200);
    const svg = await res.text();
    expect(svg).toContain("VLSFO Bunker");
    expect(svg).toContain("$779.00/mt");
    expect(svg).toContain("+1.0%");
    expect(svg).toContain("· Verified");

    const dieselRes = await handleRequest(
      new Request("https://widgets.oilpriceapi.com/badge/diesel.svg"),
      { OILPRICEAPI_KEY: "opa_test_key" },
      ctx,
      { cache: null, memoryCache, fetcher }
    );
    expect(dieselRes.status).toBe(200);
    const dieselSvg = await dieselRes.text();
    expect(dieselSvg).toContain("US Retail Diesel");
    expect(dieselSvg).toContain("$4.786/gal");
    expect(dieselSvg).toContain("· Verified");
  });
});
