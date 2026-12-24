function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export interface EmbedScriptOptions {
  apiBaseUrl: string;
  verifyUrl: string;
}

export function renderFscCalculatorScript(options: EmbedScriptOptions): string {
  const apiBase = safeJson(options.apiBaseUrl.replace(/\/+$/, ""));
  const verifyHref = safeJson(`${options.verifyUrl.replace(/\/+$/, "")}?utm_source=embed-widget`);

  return `(() => {
  "use strict";
  const DEFAULT_API_BASE = ${apiBase};
  const VERIFY_URL = ${verifyHref};
  const TAG_NAME = "oilpriceapi-fsc-calculator";

  function sanitizeNum(val, fallback, min) {
    const n = Number(val);
    if (!Number.isFinite(n) || n < min) return fallback;
    return n;
  }

  function calcFsc(diesel, baseFuel, mpg, linehaul, miles) {
    const spread = Math.max(0, diesel - baseFuel);
    const fscPerMile = mpg > 0 ? spread / mpg : 0;
    const fscPercent = linehaul > 0 ? (fscPerMile / linehaul) * 100 : 0;
    const linehaulTotal = linehaul * miles;
    const totalSurcharge = fscPerMile * miles;
    const allInPerMile = linehaul + fscPerMile;
    const allInTotal = linehaulTotal + totalSurcharge;
    return {
      spread,
      fscPerMile,
      fscPercent,
      linehaulTotal,
      totalSurcharge,
      allInPerMile,
      allInTotal,
    };
  }

  function formatUtc(iso) {
    if (!iso) return "live";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
  }

  const STYLES = \`
    :host {
      display: block;
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: var(--opa-ink);
      line-height: 1.45;
      -webkit-font-smoothing: antialiased;
      max-width: 680px;
    }
    .card {
      --opa-bg: #ffffff;
      --opa-surface: #f8fafc;
      --opa-ink: #0f172a;
      --opa-muted: #475569;
      --opa-subtle: #64748b;
      --opa-border: #e2e8f0;
      --opa-border-strong: #cbd5e1;
      --opa-accent: #047857;
      --opa-accent-soft: #ecfdf5;
      --opa-bar: #0f766e;
      --opa-input-bg: #ffffff;
      background: var(--opa-bg);
      color: var(--opa-ink);
      border: 1px solid var(--opa-border);
      border-radius: 10px;
      padding: 20px 22px 16px;
      box-sizing: border-box;
    }
    .card.dark {
      --opa-bg: #0b1120;
      --opa-surface: #111827;
      --opa-ink: #f8fafc;
      --opa-muted: #cbd5e1;
      --opa-subtle: #94a3b8;
      --opa-border: #1e293b;
      --opa-border-strong: #334155;
      --opa-accent: #34d399;
      --opa-accent-soft: rgba(16, 185, 129, 0.14);
      --opa-bar: #10b981;
      --opa-input-bg: #0f172a;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      flex-wrap: wrap;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--opa-border);
    }
    .title {
      font-size: 16px;
      font-weight: 650;
      letter-spacing: -0.01em;
      margin: 0;
    }
    .live-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11.5px;
      font-weight: 500;
      color: var(--opa-accent);
      background: var(--opa-accent-soft);
      padding: 3px 9px;
      border-radius: 999px;
      font-variant-numeric: tabular-nums;
    }
    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--opa-accent);
    }
    .bench-strip {
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
      padding: 10px 0;
      border-bottom: 1px solid var(--opa-border);
      font-size: 12px;
      color: var(--opa-muted);
      font-variant-numeric: tabular-nums;
    }
    .bench-item strong {
      color: var(--opa-ink);
      font-weight: 600;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(118px, 1fr));
      gap: 12px;
      margin-top: 14px;
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 11.5px;
      font-weight: 500;
      color: var(--opa-muted);
    }
    .label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 4px;
    }
    .reset-btn {
      background: none;
      border: none;
      padding: 0;
      color: var(--opa-accent);
      font-size: 11px;
      font-weight: 500;
      cursor: pointer;
      text-decoration: underline;
    }
    input[type="number"] {
      width: 100%;
      box-sizing: border-box;
      padding: 7px 9px;
      border: 1px solid var(--opa-border-strong);
      border-radius: 6px;
      background: var(--opa-input-bg);
      color: var(--opa-ink);
      font-size: 14px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      outline: none;
    }
    input[type="number"]:focus {
      border-color: var(--opa-accent);
    }
    .kpis {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
      gap: 10px;
      margin-top: 16px;
      padding: 14px;
      background: var(--opa-surface);
      border-radius: 8px;
      border: 1px solid var(--opa-border);
    }
    .kpi-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--opa-subtle);
    }
    .kpi-val {
      font-size: 20px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.02em;
      margin-top: 2px;
    }
    .kpi-val.primary {
      color: var(--opa-accent);
    }
    .kpi-sub {
      font-size: 11px;
      color: var(--opa-subtle);
      font-variant-numeric: tabular-nums;
    }
    .schedule {
      margin-top: 14px;
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      font-variant-numeric: tabular-nums;
    }
    .schedule th {
      text-align: left;
      font-weight: 500;
      color: var(--opa-subtle);
      padding: 6px 4px;
      border-bottom: 1px solid var(--opa-border-strong);
      font-size: 11px;
    }
    .schedule th.num, .schedule td.num {
      text-align: right;
    }
    .schedule td {
      padding: 5px 4px;
      border-bottom: 1px solid var(--opa-border);
      color: var(--opa-muted);
    }
    .schedule tr.current td {
      color: var(--opa-ink);
      font-weight: 600;
      background: var(--opa-accent-soft);
    }
    .bar-track {
      width: 72px;
      height: 6px;
      background: var(--opa-border);
      border-radius: 3px;
      overflow: hidden;
      display: inline-block;
      vertical-align: middle;
    }
    .bar-fill {
      height: 100%;
      background: var(--opa-bar);
      border-radius: 3px;
    }
    .actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px solid var(--opa-border);
    }
    .copy-btn {
      background: var(--opa-ink);
      color: var(--opa-bg);
      border: none;
      border-radius: 6px;
      padding: 7px 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .copy-btn:hover {
      opacity: 0.9;
    }
    .attribution {
      font-size: 11.5px;
      color: var(--opa-subtle);
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .attribution a {
      color: var(--opa-accent);
      font-weight: 600;
      text-decoration: none;
    }
    .attribution a:hover {
      text-decoration: underline;
    }
  \`;

  class OilPriceApiFscCalculator extends HTMLElement {
    static get observedAttributes() {
      return ["theme", "base-fuel", "mpg", "linehaul-rate", "miles", "api-base"];
    }

    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.liveDiesel = null;
      this.liveUpdatedAt = null;
      this.liveBenchmarkName = "US Retail Diesel (DOE National)";
      this.userEditedDiesel = false;
      this.state = {
        diesel: 4.0,
        baseFuel: 1.25,
        mpg: 6.0,
        linehaul: 2.5,
        miles: 500,
      };
      this.benchmarks = {};
    }

    connectedCallback() {
      this.readAttributes();
      this.renderShell();
      this.updateOutputs();
      this.loadLivePrices();
    }

    attributeChangedCallback() {
      if (!this.shadowRoot || !this.shadowRoot.firstChild) return;
      this.readAttributes();
      this.applyTheme();
      this.syncInputsFromState();
      this.updateOutputs();
    }

    readAttributes() {
      this.state.baseFuel = sanitizeNum(this.getAttribute("base-fuel"), 1.25, 0);
      this.state.mpg = sanitizeNum(this.getAttribute("mpg"), 6.0, 0.5);
      this.state.linehaul = sanitizeNum(this.getAttribute("linehaul-rate"), 2.5, 0);
      this.state.miles = sanitizeNum(this.getAttribute("miles"), 500, 0);
    }

    getApiBase() {
      const attr = this.getAttribute("api-base");
      return (attr && attr.trim() ? attr.trim() : DEFAULT_API_BASE).replace(/\\/+$/, "");
    }

    applyTheme() {
      const card = this.shadowRoot.querySelector(".card");
      if (!card) return;
      const isDark = (this.getAttribute("theme") || "").toLowerCase() === "dark";
      card.classList.toggle("dark", isDark);
    }

    renderShell() {
      const root = this.shadowRoot;
      root.innerHTML = "";
      const style = document.createElement("style");
      style.textContent = STYLES;
      root.appendChild(style);

      const card = document.createElement("section");
      card.className = "card";
      card.setAttribute("aria-label", "Freight Fuel Surcharge Calculator");
      card.innerHTML = \`
        <div class="header">
          <h3 class="title">Freight Fuel Surcharge (FSC) Calculator</h3>
          <span class="live-pill"><span class="dot"></span><span data-el="status">Loading live DOE diesel…</span></span>
        </div>
        <div class="bench-strip" data-el="bench-strip">
          <span class="bench-item">DOE Diesel: <strong data-el="b-diesel">—</strong></span>
          <span class="bench-item">WTI Crude: <strong data-el="b-wti">—</strong></span>
          <span class="bench-item">Brent Crude: <strong data-el="b-brent">—</strong></span>
        </div>
        <div class="grid">
          <label>
            <span class="label-row">
              <span>Diesel ($/gal)</span>
              <button type="button" class="reset-btn" data-el="reset-live" hidden>Live DOE</button>
            </span>
            <input type="number" step="0.001" min="0" data-field="diesel" />
          </label>
          <label>
            <span>Base Peg ($/gal)</span>
            <input type="number" step="0.05" min="0" data-field="baseFuel" />
          </label>
          <label>
            <span>Fleet MPG</span>
            <input type="number" step="0.1" min="0.5" data-field="mpg" />
          </label>
          <label>
            <span>Linehaul ($/mi)</span>
            <input type="number" step="0.05" min="0" data-field="linehaul" />
          </label>
          <label>
            <span>Trip Miles</span>
            <input type="number" step="10" min="0" data-field="miles" />
          </label>
        </div>
        <div class="kpis">
          <div>
            <div class="kpi-label">FSC / Mile</div>
            <div class="kpi-val primary" data-el="out-cpm">$0.00</div>
            <div class="kpi-sub" data-el="out-spread">Spread $0.000/gal</div>
          </div>
          <div>
            <div class="kpi-label">FSC % Linehaul</div>
            <div class="kpi-val" data-el="out-pct">0.0%</div>
            <div class="kpi-sub" data-el="out-linehaul">Base $0.00/mi</div>
          </div>
          <div>
            <div class="kpi-label">Trip Surcharge</div>
            <div class="kpi-val" data-el="out-trip">$0.00</div>
            <div class="kpi-sub" data-el="out-miles">500 miles</div>
          </div>
          <div>
            <div class="kpi-label">All-In Rate</div>
            <div class="kpi-val" data-el="out-allin">$0.00/mi</div>
            <div class="kpi-sub" data-el="out-allin-total">$0.00 total</div>
          </div>
        </div>
        <table class="schedule" aria-label="Diesel price sensitivity schedule">
          <thead>
            <tr>
              <th>Diesel Scenario</th>
              <th class="num">FSC / mi</th>
              <th class="num">FSC %</th>
              <th class="num">Trip FSC</th>
              <th class="num">Scale</th>
            </tr>
          </thead>
          <tbody data-el="schedule-body"></tbody>
        </table>
        <div class="actions">
          <button type="button" class="copy-btn" data-el="copy-audit">Copy Audit Summary</button>
          <div class="attribution">
            <span data-el="timestamp"></span>
            <a href="\${VERIFY_URL}" target="_blank" rel="noopener">Data verified by OilPriceAPI</a>
          </div>
        </div>
      \`;
      root.appendChild(card);

      this.applyTheme();
      this.syncInputsFromState();

      card.querySelectorAll("input[data-field]").forEach((input) => {
        input.addEventListener("input", () => {
          const field = input.getAttribute("data-field");
          if (field === "diesel") {
            this.userEditedDiesel = true;
            const resetBtn = root.querySelector('[data-el="reset-live"]');
            if (resetBtn && this.liveDiesel !== null) resetBtn.hidden = false;
          }
          const min = field === "mpg" ? 0.5 : 0;
          this.state[field] = sanitizeNum(input.value, this.state[field], min);
          this.updateOutputs();
        });
      });

      const resetBtn = root.querySelector('[data-el="reset-live"]');
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          if (this.liveDiesel !== null) {
            this.state.diesel = this.liveDiesel;
            this.userEditedDiesel = false;
            resetBtn.hidden = true;
            this.syncInputsFromState();
            this.updateOutputs();
          }
        });
      }

      const copyBtn = root.querySelector('[data-el="copy-audit"]');
      if (copyBtn) {
        copyBtn.addEventListener("click", () => this.copyAuditSummary(copyBtn));
      }
    }

    syncInputsFromState() {
      const root = this.shadowRoot;
      const setVal = (field, val) => {
        const el = root.querySelector('input[data-field="' + field + '"]');
        if (el) el.value = String(val);
      };
      setVal("diesel", this.state.diesel);
      setVal("baseFuel", this.state.baseFuel);
      setVal("mpg", this.state.mpg);
      setVal("linehaul", this.state.linehaul);
      setVal("miles", this.state.miles);
    }

    async loadLivePrices() {
      const root = this.shadowRoot;
      const statusEl = root.querySelector('[data-el="status"]');
      try {
        const res = await fetch(this.getApiBase() + "/api/live", {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        const byCode = data && data.benchmarks ? data.benchmarks : {};
        this.benchmarks = byCode;

        const diesel = byCode.US_DIESEL || byCode.DIESEL_USD;
        const wti = byCode.WTI_USD;
        const brent = byCode.BRENT_CRUDE_USD;

        const setText = (sel, text) => {
          const el = root.querySelector('[data-el="' + sel + '"]');
          if (el) el.textContent = text;
        };

        if (diesel && Number.isFinite(diesel.price)) {
          this.liveDiesel = diesel.price;
          this.liveUpdatedAt = diesel.updated_at || data.updated_at;
          this.liveBenchmarkName = diesel.name || "US Retail Diesel (DOE National)";
          setText("b-diesel", "$" + diesel.price.toFixed(3) + "/gal");
          if (!this.userEditedDiesel) {
            this.state.diesel = diesel.price;
            this.syncInputsFromState();
            this.updateOutputs();
          }
        }
        if (wti && Number.isFinite(wti.price)) {
          setText("b-wti", "$" + wti.price.toFixed(2) + "/bbl");
        }
        if (brent && Number.isFinite(brent.price)) {
          setText("b-brent", "$" + brent.price.toFixed(2) + "/bbl");
        }
        if (statusEl) {
          statusEl.textContent = data.stale ? "Cached benchmark" : "Live DOE benchmark";
        }
        setText("timestamp", "As of " + formatUtc(this.liveUpdatedAt || data.updated_at));
      } catch {
        if (statusEl) {
          statusEl.textContent = "Manual mode (offline)";
        }
      }
    }

    updateOutputs() {
      const root = this.shadowRoot;
      const r = calcFsc(
        this.state.diesel,
        this.state.baseFuel,
        this.state.mpg,
        this.state.linehaul,
        this.state.miles
      );

      const setText = (sel, text) => {
        const el = root.querySelector('[data-el="' + sel + '"]');
        if (el) el.textContent = text;
      };

      setText("out-cpm", "$" + r.fscPerMile.toFixed(2));
      setText("out-spread", "Spread $" + r.spread.toFixed(3) + "/gal");
      setText("out-pct", r.fscPercent.toFixed(1) + "%");
      setText("out-linehaul", "Base $" + this.state.linehaul.toFixed(2) + "/mi");
      setText("out-trip", "$" + r.totalSurcharge.toFixed(2));
      setText("out-miles", Math.round(this.state.miles) + " miles");
      setText("out-allin", "$" + r.allInPerMile.toFixed(2) + "/mi");
      setText("out-allin-total", "$" + r.allInTotal.toFixed(2) + " total");

      const tbody = root.querySelector('[data-el="schedule-body"]');
      if (!tbody) return;
      tbody.textContent = "";

      const deltas = [-0.2, -0.1, 0, 0.1, 0.2];
      const rows = deltas.map((delta) => {
        const d = Math.max(0, this.state.diesel + delta);
        return {
          delta,
          diesel: d,
          calc: calcFsc(d, this.state.baseFuel, this.state.mpg, this.state.linehaul, this.state.miles),
        };
      });
      const maxCpm = Math.max(0.01, ...rows.map((row) => row.calc.fscPerMile));

      for (const row of rows) {
        const tr = document.createElement("tr");
        if (row.delta === 0) tr.className = "current";

        const tdLabel = document.createElement("td");
        const tag =
          row.delta === 0
            ? " (current)"
            : row.delta > 0
              ? " (+" + row.delta.toFixed(2) + ")"
              : " (" + row.delta.toFixed(2) + ")";
        tdLabel.textContent = "$" + row.diesel.toFixed(3) + "/gal" + tag;

        const tdCpm = document.createElement("td");
        tdCpm.className = "num";
        tdCpm.textContent = "$" + row.calc.fscPerMile.toFixed(3);

        const tdPct = document.createElement("td");
        tdPct.className = "num";
        tdPct.textContent = row.calc.fscPercent.toFixed(1) + "%";

        const tdTrip = document.createElement("td");
        tdTrip.className = "num";
        tdTrip.textContent = "$" + row.calc.totalSurcharge.toFixed(2);

        const tdBar = document.createElement("td");
        tdBar.className = "num";
        const track = document.createElement("span");
        track.className = "bar-track";
        const fill = document.createElement("span");
        fill.className = "bar-fill";
        fill.style.width = Math.max(2, Math.round((row.calc.fscPerMile / maxCpm) * 100)) + "%";
        track.appendChild(fill);
        tdBar.appendChild(track);

        tr.append(tdLabel, tdCpm, tdPct, tdTrip, tdBar);
        tbody.appendChild(tr);
      }
    }

    async copyAuditSummary(btn) {
      const r = calcFsc(
        this.state.diesel,
        this.state.baseFuel,
        this.state.mpg,
        this.state.linehaul,
        this.state.miles
      );
      const summary = [
        "Freight Fuel Surcharge (FSC) Audit Summary",
        "Benchmark: " + this.liveBenchmarkName + " — $" + this.state.diesel.toFixed(3) + "/gal (as of " + formatUtc(this.liveUpdatedAt) + ")",
        "Parameters: Base Peg $" + this.state.baseFuel.toFixed(2) + "/gal | Fleet MPG " + this.state.mpg.toFixed(1) + " | Linehaul $" + this.state.linehaul.toFixed(2) + "/mi | Distance " + Math.round(this.state.miles) + " mi",
        "Formula: ($" + this.state.diesel.toFixed(3) + " - $" + this.state.baseFuel.toFixed(2) + ") / " + this.state.mpg.toFixed(1) + " MPG = $" + r.fscPerMile.toFixed(3) + "/mi",
        "FSC Rate: $" + r.fscPerMile.toFixed(2) + "/mi (" + r.fscPercent.toFixed(1) + "% of linehaul)",
        "Trip Fuel Surcharge: $" + r.totalSurcharge.toFixed(2) + " | All-In Total: $" + r.allInTotal.toFixed(2) + " ($" + r.allInPerMile.toFixed(2) + "/mi)",
        "Data verified by OilPriceAPI: " + VERIFY_URL,
      ].join("\\n");

      const original = btn.textContent;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(summary);
          btn.textContent = "Copied audit summary";
        } else {
          btn.textContent = "Copy unavailable";
        }
      } catch {
        btn.textContent = "Copy failed";
      }
      setTimeout(() => {
        btn.textContent = original;
      }, 2200);
    }
  }

  if (typeof customElements !== "undefined" && !customElements.get(TAG_NAME)) {
    customElements.define(TAG_NAME, OilPriceApiFscCalculator);
  }

  // Optional single-tag auto-mount via data-auto-mount attribute on the script tag
  const current = typeof document !== "undefined" ? document.currentScript : null;
  if (current && current.hasAttribute("data-auto-mount") && current.parentNode) {
    const el = document.createElement(TAG_NAME);
    ["theme", "base-fuel", "mpg", "linehaul-rate", "miles", "api-base"].forEach((attr) => {
      const val = current.getAttribute("data-" + attr);
      if (val !== null) el.setAttribute(attr, val);
    });
    current.parentNode.insertBefore(el, current);
  }
})();
`;
}
