import type { EmbedScriptOptions } from "./embed-fsc.ts";

function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function renderTickerScript(options: EmbedScriptOptions): string {
  const apiBase = safeJson(options.apiBaseUrl.replace(/\/+$/, ""));
  const verifyHref = safeJson(`${options.verifyUrl.replace(/\/+$/, "")}?utm_source=embed-widget`);

  return `(() => {
  "use strict";
  const DEFAULT_API_BASE = ${apiBase};
  const VERIFY_URL = ${verifyHref};
  const TAG_NAME = "oilpriceapi-ticker";

  const ALIAS_MAP = {
    wti: "WTI_USD",
    wti_usd: "WTI_USD",
    brent: "BRENT_CRUDE_USD",
    brent_crude_usd: "BRENT_CRUDE_USD",
    diesel: "US_DIESEL",
    us_diesel: "US_DIESEL",
    diesel_retail_usd: "US_DIESEL",
    natgas: "NATURAL_GAS_USD",
    natural_gas: "NATURAL_GAS_USD",
    natural_gas_usd: "NATURAL_GAS_USD",
    heating_oil: "HEATING_OIL_USD",
    heating_oil_usd: "HEATING_OIL_USD",
    gasoline: "GASOLINE_USD",
    gasoline_usd: "GASOLINE_USD",
    vlsfo: "VLSFO",
    diesel_spot: "DIESEL_USD",
    diesel_usd: "DIESEL_USD",
  };

  function formatUtcShort(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().slice(11, 16) + " UTC";
  }

  const STYLES = \`
    :host {
      display: block;
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .strip {
      --t-bg: #ffffff;
      --t-ink: #0f172a;
      --t-muted: #475569;
      --t-border: #e2e8f0;
      --t-accent: #047857;
      --t-up: #047857;
      --t-down: #b91c1c;
      background: var(--t-bg);
      color: var(--t-ink);
      border: 1px solid var(--t-border);
      border-radius: 8px;
      padding: 10px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-wrap: wrap;
      font-variant-numeric: tabular-nums;
    }
    .strip.dark {
      --t-bg: #0b1120;
      --t-ink: #f8fafc;
      --t-muted: #94a3b8;
      --t-border: #1e293b;
      --t-accent: #34d399;
      --t-up: #34d399;
      --t-down: #f87171;
    }
    .items {
      display: flex;
      align-items: center;
      gap: 18px;
      flex-wrap: wrap;
    }
    .item {
      display: inline-flex;
      align-items: baseline;
      gap: 6px;
      font-size: 13px;
    }
    .label {
      color: var(--t-muted);
      font-weight: 500;
      font-size: 12px;
    }
    .price {
      font-weight: 700;
      color: var(--t-ink);
    }
    .chg {
      font-size: 11.5px;
      font-weight: 600;
    }
    .chg.up { color: var(--t-up); }
    .chg.down { color: var(--t-down); }
    .chg.flat { color: var(--t-muted); }
    .meta {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 11.5px;
      color: var(--t-muted);
      margin-left: auto;
    }
    .meta a {
      color: var(--t-accent);
      font-weight: 600;
      text-decoration: none;
    }
    .meta a:hover {
      text-decoration: underline;
    }
  \`;

  class OilPriceApiTicker extends HTMLElement {
    static get observedAttributes() {
      return ["theme", "codes", "refresh", "api-base"];
    }

    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.timerId = null;
    }

    connectedCallback() {
      this.renderShell();
      this.fetchAndRender();
      this.scheduleRefresh();
    }

    disconnectedCallback() {
      if (this.timerId !== null) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    }

    attributeChangedCallback() {
      if (!this.shadowRoot || !this.shadowRoot.firstChild) return;
      this.applyTheme();
      this.fetchAndRender();
      this.scheduleRefresh();
    }

    getApiBase() {
      const attr = this.getAttribute("api-base");
      return (attr && attr.trim() ? attr.trim() : DEFAULT_API_BASE).replace(/\\/+$/, "");
    }

    getRequestedCodes() {
      const raw = this.getAttribute("codes") || "wti,brent,diesel,natgas,heating_oil,gasoline";
      return raw
        .split(",")
        .map((c) => c.trim().toLowerCase().replace(/-/g, "_"))
        .filter(Boolean)
        .map((c) => ALIAS_MAP[c] || c.toUpperCase());
    }

    applyTheme() {
      const strip = this.shadowRoot.querySelector(".strip");
      if (!strip) return;
      const isDark = (this.getAttribute("theme") || "").toLowerCase() === "dark";
      strip.classList.toggle("dark", isDark);
    }

    renderShell() {
      const root = this.shadowRoot;
      root.innerHTML = "";
      const style = document.createElement("style");
      style.textContent = STYLES;
      root.appendChild(style);

      const strip = document.createElement("div");
      strip.className = "strip";
      strip.setAttribute("role", "region");
      strip.setAttribute("aria-label", "Live Energy Benchmark Ticker");

      const items = document.createElement("div");
      items.className = "items";
      items.setAttribute("data-el", "items");
      items.textContent = "Loading live benchmarks…";

      const meta = document.createElement("div");
      meta.className = "meta";

      const ts = document.createElement("span");
      ts.setAttribute("data-el", "ts");

      const link = document.createElement("a");
      link.href = VERIFY_URL;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = "Data verified by OilPriceAPI";

      meta.append(ts, link);
      strip.append(items, meta);
      root.appendChild(strip);
      this.applyTheme();
    }

    scheduleRefresh() {
      if (this.timerId !== null) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
      const sec = Math.max(30, Number(this.getAttribute("refresh")) || 60);
      this.timerId = setInterval(() => {
        if (typeof document === "undefined" || document.visibilityState !== "hidden") {
          this.fetchAndRender();
        }
      }, sec * 1000);
    }

    async fetchAndRender() {
      const root = this.shadowRoot;
      const itemsEl = root.querySelector('[data-el="items"]');
      const tsEl = root.querySelector('[data-el="ts"]');
      if (!itemsEl) return;

      try {
        const res = await fetch(this.getApiBase() + "/api/live", {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        const byCode = data && data.benchmarks ? data.benchmarks : {};
        const codes = this.getRequestedCodes();

        itemsEl.textContent = "";
        let rendered = 0;

        for (const code of codes) {
          const item = byCode[code];
          if (!item || !Number.isFinite(item.price)) continue;

          const wrap = document.createElement("span");
          wrap.className = "item";

          const lbl = document.createElement("span");
          lbl.className = "label";
          lbl.textContent = item.label || code;

          const pr = document.createElement("span");
          pr.className = "price";
          pr.textContent = item.formatted || "$" + Number(item.price).toFixed(2);

          wrap.append(lbl, pr);

          if (typeof item.change_24h === "number" && Number.isFinite(item.change_24h)) {
            const chg = document.createElement("span");
            chg.className =
              "chg " + (item.change_24h > 0 ? "up" : item.change_24h < 0 ? "down" : "flat");
            const sign = item.change_24h > 0 ? "+" : "";
            chg.textContent = sign + item.change_24h.toFixed(1) + "%";
            wrap.appendChild(chg);
          }

          itemsEl.appendChild(wrap);
          rendered += 1;
        }

        if (rendered === 0) {
          itemsEl.textContent = "Benchmarks temporarily unavailable";
        }
        if (tsEl && data.updated_at) {
          tsEl.textContent = formatUtcShort(data.updated_at);
        }
      } catch {
        if (!itemsEl.childElementCount) {
          itemsEl.textContent = "Unable to load live benchmarks";
        }
      }
    }
  }

  if (typeof customElements !== "undefined" && !customElements.get(TAG_NAME)) {
    customElements.define(TAG_NAME, OilPriceApiTicker);
  }

  const current = typeof document !== "undefined" ? document.currentScript : null;
  if (current && current.hasAttribute("data-auto-mount") && current.parentNode) {
    const el = document.createElement(TAG_NAME);
    ["theme", "codes", "refresh", "api-base"].forEach((attr) => {
      const val = current.getAttribute("data-" + attr);
      if (val !== null) el.setAttribute(attr, val);
    });
    current.parentNode.insertBefore(el, current);
  }
})();
`;
}
