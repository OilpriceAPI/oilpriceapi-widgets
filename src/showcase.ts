import { getFeaturedBenchmarks, BENCHMARKS } from "./catalog.ts";
import { escapeXml } from "./svg-badge.ts";

export interface ShowcaseRenderOptions {
  origin: string;
  verifyUrl: string;
  updatedAt: string;
  cacheStatus: string;
}

export function renderShowcaseHtml(options: ShowcaseRenderOptions): string {
  const origin = options.origin.replace(/\/+$/, "");
  const verifyBase = options.verifyUrl.replace(/\/+$/, "");
  const verifyBadgeHref = `${verifyBase}?utm_source=embed-badge`;
  const verifyWidgetHref = `${verifyBase}?utm_source=embed-widget`;

  const featured = getFeaturedBenchmarks();

  const badgeRowsHtml = featured
    .map((spec) => {
      const badgePath = `${origin}/badge/${spec.slug}.svg`;
      const mdSnippet = `[![${spec.label}](${badgePath})](${verifyBadgeHref})`;
      const htmlSnippet = `<a href="${verifyBadgeHref}" target="_blank" rel="noopener"><img src="${badgePath}" alt="${spec.label} live price verified by OilPriceAPI" /></a>`;
      return `
        <div class="badge-card" data-slug="${escapeXml(spec.slug)}" data-label="${escapeXml(spec.label)}">
          <div class="badge-top">
            <img class="badge-img" src="/badge/${escapeXml(spec.slug)}.svg" alt="${escapeXml(spec.label)} live price badge" loading="lazy" />
            <code class="code-pill">${escapeXml(spec.canonicalCode)}</code>
          </div>
          <div class="badge-meta">
            Aliases: ${spec.aliases.slice(0, 4).map((a) => `<code>${escapeXml(a)}</code>`).join(" ")}
          </div>
          <div class="snippet-actions">
            <button type="button" class="btn-sm" data-copy="${escapeXml(mdSnippet)}" data-kind="md">Copy Markdown</button>
            <button type="button" class="btn-sm" data-copy="${escapeXml(htmlSnippet)}" data-kind="html">Copy HTML</button>
            <a class="btn-link" href="/badge/${escapeXml(spec.slug)}.svg" target="_blank" rel="noopener">Open SVG</a>
          </div>
        </div>`;
    })
    .join("\n");

  const fscSnippet = `<oilpriceapi-fsc-calculator></oilpriceapi-fsc-calculator>\n<script src="${origin}/embed/fsc-calculator.js" async></script>`;
  const fscOneTagSnippet = `<script src="${origin}/embed/fsc-calculator.js" data-auto-mount async></script>`;
  const tickerSnippet = `<oilpriceapi-ticker codes="wti,brent,diesel,natgas,heating_oil,gasoline"></oilpriceapi-ticker>\n<script src="${origin}/embed/ticker.js" async></script>`;

  const aliasTableRows = BENCHMARKS.map(
    (b) => `
      <tr>
        <td><code>${escapeXml(b.canonicalCode)}</code></td>
        <td>${escapeXml(b.label)}</td>
        <td><code>/badge/${escapeXml(b.slug)}.svg</code></td>
        <td>${b.aliases.map((a) => `<code>${escapeXml(a)}</code>`).join(", ")}</td>
      </tr>`
  ).join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>OilPriceAPI Widgets — Live Verified SVG Price Badges & Freight FSC Calculator</title>
  <meta name="description" content="Sub-20ms Cloudflare Edge SVG energy price badges and drop-in Shadow DOM Freight Fuel Surcharge calculator widgets powered by OilPriceAPI." />
  <style>
    :root {
      --bg: #fafafa;
      --card: #ffffff;
      --ink: #0f172a;
      --muted: #475569;
      --subtle: #64748b;
      --border: #e2e8f0;
      --border-strong: #cbd5e1;
      --accent: #047857;
      --accent-soft: #ecfdf5;
      --code-bg: #f1f5f9;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }
    .wrap {
      max-width: 1020px;
      margin: 0 auto;
      padding: 28px 20px 64px;
    }
    header {
      border-bottom: 1px solid var(--border-strong);
      padding-bottom: 20px;
      margin-bottom: 28px;
    }
    .eyebrow {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--accent);
      margin-bottom: 6px;
    }
    h1 {
      font-size: clamp(24px, 3.5vw, 34px);
      letter-spacing: -0.025em;
      line-height: 1.15;
      margin: 0 0 10px;
    }
    .lead {
      font-size: 15.5px;
      color: var(--muted);
      max-width: 72ch;
      margin: 0 0 16px;
    }
    .top-links {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
      font-size: 13px;
    }
    .pill-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 6px;
      text-decoration: none;
      font-weight: 600;
      border: 1px solid var(--border-strong);
      color: var(--ink);
      background: var(--card);
    }
    .pill-link.primary {
      background: var(--ink);
      color: #ffffff;
      border-color: var(--ink);
    }
    .meta-note {
      color: var(--subtle);
      font-size: 12px;
      font-variant-numeric: tabular-nums;
      margin-left: auto;
    }
    section {
      margin-top: 38px;
    }
    .sec-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 14px;
    }
    h2 {
      font-size: 20px;
      letter-spacing: -0.015em;
      margin: 0;
    }
    .sec-desc {
      color: var(--muted);
      font-size: 14px;
      margin: 4px 0 14px;
      max-width: 74ch;
    }
    .controls {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      align-items: center;
      font-size: 12.5px;
    }
    .seg {
      display: inline-flex;
      border: 1px solid var(--border-strong);
      border-radius: 6px;
      overflow: hidden;
      background: var(--card);
    }
    .seg button {
      border: none;
      background: transparent;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 600;
      color: var(--muted);
      cursor: pointer;
    }
    .seg button.active {
      background: var(--ink);
      color: #ffffff;
    }
    .badge-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
      gap: 12px;
    }
    .badge-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .badge-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      min-height: 26px;
    }
    .badge-img {
      max-width: 100%;
      height: auto;
      display: block;
    }
    .code-pill {
      font-size: 11px;
      background: var(--code-bg);
      padding: 2px 6px;
      border-radius: 4px;
      color: var(--muted);
    }
    .badge-meta {
      font-size: 11.5px;
      color: var(--subtle);
    }
    .badge-meta code, td code {
      background: var(--code-bg);
      padding: 1px 4px;
      border-radius: 3px;
      font-size: 11px;
      color: var(--ink);
    }
    .snippet-actions {
      display: flex;
      gap: 6px;
      align-items: center;
      flex-wrap: wrap;
    }
    .btn-sm {
      background: var(--card);
      border: 1px solid var(--border-strong);
      border-radius: 5px;
      padding: 5px 9px;
      font-size: 11.5px;
      font-weight: 600;
      color: var(--ink);
      cursor: pointer;
    }
    .btn-sm:hover {
      background: var(--code-bg);
    }
    .btn-link {
      margin-left: auto;
      font-size: 11.5px;
      color: var(--accent);
      text-decoration: none;
      font-weight: 600;
    }
    .split {
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
      gap: 20px;
      align-items: start;
    }
    @media (max-width: 840px) {
      .split { grid-template-columns: 1fr; }
    }
    .code-box {
      background: #0b1120;
      color: #e2e8f0;
      border-radius: 8px;
      padding: 14px;
      font-size: 12px;
      overflow-x: auto;
      position: relative;
    }
    .code-box pre {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-all;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      line-height: 1.5;
    }
    .code-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #94a3b8;
    }
    .copy-dark {
      background: #1e293b;
      color: #f8fafc;
      border: 1px solid #334155;
      border-radius: 5px;
      padding: 4px 9px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }
    .callout {
      margin-top: 28px;
      background: var(--card);
      border: 1px solid var(--border);
      border-left: 3px solid var(--accent);
      border-radius: 8px;
      padding: 16px 18px;
      font-size: 14px;
      color: var(--muted);
    }
    .callout strong { color: var(--ink); }
    .callout a { color: var(--accent); font-weight: 600; text-decoration: none; }
    table {
      width: 100%;
      border-collapse: collapse;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
      font-size: 13px;
    }
    th, td {
      padding: 9px 12px;
      text-align: left;
      border-bottom: 1px solid var(--border);
    }
    th {
      background: #f8fafc;
      font-size: 11.5px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--subtle);
    }
    footer {
      margin-top: 44px;
      padding-top: 18px;
      border-top: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 12.5px;
      color: var(--subtle);
    }
    footer a { color: var(--accent); text-decoration: none; font-weight: 600; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="eyebrow">OilPriceAPI Edge Widgets</div>
      <h1>Live Verified SVG Price Badges &amp; Drop-In Freight FSC Calculator</h1>
      <p class="lead">
        Zero-dependency embeddable energy benchmarks served from Cloudflare Edge with 60-second caching.
        Drop live WTI, Brent, US Retail Diesel, and Natural Gas badges into GitHub READMEs, docs, and dashboards—or
        embed an interactive Freight Fuel Surcharge calculator on any WordPress, Webflow, Shopify, or static HTML page with one script tag.
      </p>
      <div class="top-links">
        <a class="pill-link primary" href="${escapeXml(verifyWidgetHref)}" target="_blank" rel="noopener">Verify OilPriceAPI Data</a>
        <a class="pill-link" href="https://github.com/OilpriceAPI/oilpriceapi-widgets" target="_blank" rel="noopener">GitHub Repository</a>
        <a class="pill-link" href="/api/live" target="_blank" rel="noopener">Live JSON Feed</a>
        <span class="meta-note">Edge cache: ${escapeXml(options.cacheStatus)} · Updated ${escapeXml(options.updatedAt.replace("T", " ").slice(0, 16))} UTC</span>
      </div>
    </header>

    <section aria-labelledby="sec-ticker">
      <div class="sec-head">
        <h2 id="sec-ticker">Live Energy Ticker Strip</h2>
        <div class="controls">
          <button type="button" class="btn-sm" data-copy="${escapeXml(tickerSnippet)}">Copy Ticker &lt;script&gt;</button>
        </div>
      </div>
      <oilpriceapi-ticker id="demo-ticker" codes="wti,brent,diesel,natgas,heating_oil,gasoline"></oilpriceapi-ticker>
    </section>

    <section aria-labelledby="sec-badges">
      <div class="sec-head">
        <h2 id="sec-badges">Live Verified SVG Price Badges</h2>
        <div class="controls">
          <div class="seg" role="group" aria-label="Badge style">
            <button type="button" class="active" data-style="flat">Flat</button>
            <button type="button" data-style="minimal">Minimal</button>
          </div>
          <div class="seg" role="group" aria-label="Badge theme">
            <button type="button" class="active" data-theme="dark">Dark</button>
            <button type="button" data-theme="light">Light</button>
          </div>
          <div class="seg" role="group" aria-label="24h Change">
            <button type="button" class="active" data-change="0">Price Only</button>
            <button type="button" data-change="1">+ 24h Δ</button>
          </div>
        </div>
      </div>
      <p class="sec-desc">
        Query params: <code>?style=flat|minimal</code>, <code>&amp;theme=dark|light</code>, <code>&amp;change=1</code>, <code>&amp;label=Custom</code>.
        Served as <code>image/svg+xml</code> with <code>Cache-Control: public, max-age=60, s-maxage=60, stale-while-revalidate=300</code>.
      </p>
      <div class="badge-grid" id="badge-grid">
        ${badgeRowsHtml}
      </div>
    </section>

    <section aria-labelledby="sec-fsc">
      <div class="sec-head">
        <h2 id="sec-fsc">Drop-In Freight Fuel Surcharge (FSC) Calculator</h2>
        <div class="controls">
          <div class="seg" role="group" aria-label="FSC widget theme">
            <button type="button" class="active" data-fsc-theme="light">Light</button>
            <button type="button" data-fsc-theme="dark">Dark</button>
          </div>
        </div>
      </div>
      <p class="sec-desc">
        Self-contained Shadow DOM Web Component (zero CSS leakage, zero dependencies). Auto-loads live US Retail Diesel (DOE National),
        computes weekly FSC $/mile and % of linehaul, renders a 5-point sensitivity table, and copies a timestamped audit summary for rate confirmations.
      </p>
      <div class="split">
        <div>
          <oilpriceapi-fsc-calculator id="demo-fsc" base-fuel="1.25" mpg="6.0" linehaul-rate="2.50" miles="500"></oilpriceapi-fsc-calculator>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="code-box">
            <div class="code-head">
              <span>Standard Web Component Embed</span>
              <button type="button" class="copy-dark" id="copy-fsc-std" data-copy="${escapeXml(fscSnippet)}">Copy</button>
            </div>
            <pre id="fsc-std-code">${escapeXml(fscSnippet)}</pre>
          </div>
          <div class="code-box">
            <div class="code-head">
              <span>Single &lt;script&gt; Tag Auto-Mount</span>
              <button type="button" class="copy-dark" data-copy="${escapeXml(fscOneTagSnippet)}">Copy</button>
            </div>
            <pre>${escapeXml(fscOneTagSnippet)}</pre>
          </div>
          <div class="code-box">
            <div class="code-head">
              <span>Live Ticker Strip Embed</span>
              <button type="button" class="copy-dark" data-copy="${escapeXml(tickerSnippet)}">Copy</button>
            </div>
            <pre>${escapeXml(tickerSnippet)}</pre>
          </div>
        </div>
      </div>
    </section>

    <div class="callout">
      <strong>No API key required to embed.</strong> You might expect a free energy data widget to hide behind a sales call,
      an annual contract, or surprise rate-limit walls—none of that exists here. Embed freely with clean attribution, and if your
      backend needs programmatic JSON, historical time-series, or webhooks, grab a self-serve key at
      <a href="https://www.oilpriceapi.com/?utm_source=embed-showcase" target="_blank" rel="noopener">OilPriceAPI.com</a>.
    </div>

    <section aria-labelledby="sec-ref">
      <h2 id="sec-ref">Supported Benchmark Codes &amp; Aliases</h2>
      <p class="sec-desc">Every canonical code and friendly alias works on <code>/badge/:code.svg</code> and <code>/api/live?code=:code</code>.</p>
      <table>
        <thead>
          <tr>
            <th>Canonical Code</th>
            <th>Display Label</th>
            <th>Badge Endpoint</th>
            <th>Accepted Aliases</th>
          </tr>
        </thead>
        <tbody>
          ${aliasTableRows}
        </tbody>
      </table>
    </section>

    <footer>
      <span>Powered by <a href="${escapeXml(verifyWidgetHref)}" target="_blank" rel="noopener">OilPriceAPI</a> · Metiri Labs LLC</span>
      <span>MIT Licensed · Cloudflare Workers Edge</span>
    </footer>
  </div>

  <script src="/embed/fsc-calculator.js" async></script>
  <script src="/embed/ticker.js" async></script>
  <script>
    (() => {
      const origin = window.location.origin;
      const verifyBadge = ${JSON.stringify(verifyBadgeHref)};
      let style = "flat";
      let theme = "dark";
      let change = "0";

      function updateBadges() {
        const qs = new URLSearchParams();
        if (style !== "flat") qs.set("style", style);
        if (theme !== "dark") qs.set("theme", theme);
        if (change === "1") qs.set("change", "1");
        const suffix = qs.toString() ? "?" + qs.toString() : "";

        document.querySelectorAll(".badge-card").forEach((card) => {
          const slug = card.getAttribute("data-slug");
          const label = card.getAttribute("data-label");
          const url = origin + "/badge/" + slug + ".svg" + suffix;
          const img = card.querySelector(".badge-img");
          if (img) img.src = "/badge/" + slug + ".svg" + suffix;
          const mdBtn = card.querySelector('[data-kind="md"]');
          if (mdBtn) mdBtn.setAttribute("data-copy", "[![" + label + "](" + url + ")](" + verifyBadge + ")");
          const htmlBtn = card.querySelector('[data-kind="html"]');
          if (htmlBtn) {
            htmlBtn.setAttribute(
              "data-copy",
              '<a href="' + verifyBadge + '" target="_blank" rel="noopener"><img src="' + url + '" alt="' + label + ' live price verified by OilPriceAPI" /></a>'
            );
          }
          const openLink = card.querySelector(".btn-link");
          if (openLink) openLink.href = "/badge/" + slug + ".svg" + suffix;
        });
      }

      document.querySelectorAll("[data-style]").forEach((btn) => {
        btn.addEventListener("click", () => {
          style = btn.getAttribute("data-style") || "flat";
          document.querySelectorAll("[data-style]").forEach((b) => b.classList.toggle("active", b === btn));
          updateBadges();
        });
      });

      document.querySelectorAll("[data-theme]").forEach((btn) => {
        btn.addEventListener("click", () => {
          theme = btn.getAttribute("data-theme") || "dark";
          document.querySelectorAll("[data-theme]").forEach((b) => b.classList.toggle("active", b === btn));
          updateBadges();
        });
      });

      document.querySelectorAll("[data-change]").forEach((btn) => {
        btn.addEventListener("click", () => {
          change = btn.getAttribute("data-change") || "0";
          document.querySelectorAll("[data-change]").forEach((b) => b.classList.toggle("active", b === btn));
          updateBadges();
        });
      });

      document.querySelectorAll("[data-fsc-theme]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const t = btn.getAttribute("data-fsc-theme") || "light";
          document.querySelectorAll("[data-fsc-theme]").forEach((b) => b.classList.toggle("active", b === btn));
          const fsc = document.getElementById("demo-fsc");
          const ticker = document.getElementById("demo-ticker");
          if (fsc) fsc.setAttribute("theme", t);
          if (ticker) ticker.setAttribute("theme", t);
          const snippet =
            '<oilpriceapi-fsc-calculator' + (t === "dark" ? ' theme="dark"' : "") + '></oilpriceapi-fsc-calculator>\\n' +
            '<script src="' + origin + '/embed/fsc-calculator.js" async><' + '/script>';
          const pre = document.getElementById("fsc-std-code");
          const copyBtn = document.getElementById("copy-fsc-std");
          if (pre) pre.textContent = snippet;
          if (copyBtn) copyBtn.setAttribute("data-copy", snippet);
        });
      });

      document.addEventListener("click", async (e) => {
        const target = e.target;
        if (!(target instanceof HTMLElement)) return;
        const text = target.getAttribute("data-copy");
        if (!text) return;
        const original = target.textContent;
        try {
          await navigator.clipboard.writeText(text);
          target.textContent = "Copied!";
        } catch {
          target.textContent = "Copy failed";
        }
        setTimeout(() => {
          target.textContent = original;
        }, 1600);
      });
    })();
  </script>
</body>
</html>`;
}
