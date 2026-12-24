# OilPriceAPI Widgets

Zero-dependency Cloudflare Worker serving **Live Verified SVG Energy Price Badges** and **Drop-In Shadow DOM Freight Fuel Surcharge (FSC) Calculator & Ticker Widgets**, powered by [OilPriceAPI](https://www.oilpriceapi.com/verify?utm_source=github-widgets).

- **Sub-20ms Global Edge Delivery:** Served at [`https://widgets.oilpriceapi.com`](https://widgets.oilpriceapi.com) with 60-second Cloudflare Edge caching (and 24-hour stale resilience so widgets never break).
- **Zero External Dependencies:** Pure inline SVGs and encapsulated Shadow DOM Web Components (zero CSS leakage into WordPress, Webflow, Shopify, Ghost, or static sites).
- **No API Key Required:** Embed freely with clean attribution (`Data verified by OilPriceAPI`).

---

## 1. Live Verified SVG Price Badges

Endpoint: `GET /badge/:code.svg`

### Markdown (GitHub READMEs, Docs, Wikis)

```markdown
[![WTI Crude](https://widgets.oilpriceapi.com/badge/wti.svg)](https://www.oilpriceapi.com/verify?utm_source=embed-badge)
[![Brent Crude](https://widgets.oilpriceapi.com/badge/brent.svg)](https://www.oilpriceapi.com/verify?utm_source=embed-badge)
[![US Retail Diesel](https://widgets.oilpriceapi.com/badge/diesel.svg)](https://www.oilpriceapi.com/verify?utm_source=embed-badge)
[![Henry Hub Gas](https://widgets.oilpriceapi.com/badge/natgas.svg)](https://www.oilpriceapi.com/verify?utm_source=embed-badge)
[![VLSFO Bunker](https://widgets.oilpriceapi.com/badge/vlsfo.svg)](https://www.oilpriceapi.com/verify?utm_source=embed-badge)
```

### Query Parameters

| Parameter | Values | Default | Description |
| --- | --- | --- | --- |
| `style` | `flat`, `minimal` | `flat` | Split pill (`flat`) or crisp hairline (`minimal`) |
| `theme` | `dark`, `light` | `dark` | High-contrast dark or light surface |
| `change` | `0`, `1` | `0` | Append 24h percentage change |
| `label` | Any string (≤40 chars) | Benchmark name | Custom XML-escaped badge label |
| `verified` | `1`, `0` | `1` | Toggle `· Verified` checkmark indicator |

### Supported Codes & Aliases

| Canonical Code | Friendly Aliases | Unit |
| --- | --- | --- |
| `WTI_USD` | `wti`, `crude` | `$/bbl` |
| `BRENT_CRUDE_USD` | `brent` | `$/bbl` |
| `US_DIESEL` | `diesel`, `doe_diesel`, `diesel_retail_usd` | `$/gal` |
| `NATURAL_GAS_USD` | `natgas`, `henry_hub`, `ng` | `$/MMBtu` |
| `HEATING_OIL_USD` | `heating_oil`, `ho` | `$/gal` |
| `GASOLINE_USD` | `gasoline`, `rbob` | `$/gal` |
| `VLSFO` | `vlsfo`, `bunker` | `$/mt` |

---

## 2. Drop-In Freight Fuel Surcharge (FSC) Calculator Widget

Works anywhere HTML runs—drop two lines (or a single `<script data-auto-mount>` tag):

```html
<oilpriceapi-fsc-calculator base-fuel="1.25" mpg="6.0" linehaul-rate="2.50" miles="500"></oilpriceapi-fsc-calculator>
<script src="https://widgets.oilpriceapi.com/embed/fsc-calculator.js" async></script>
```

Single-tag auto-mount:

```html
<script src="https://widgets.oilpriceapi.com/embed/fsc-calculator.js" data-auto-mount data-theme="light" async></script>
```

Features:
- Auto-loads live **US Retail Diesel (DOE National)** plus WTI & Brent context.
- Computes **FSC $/mile**, **FSC % of linehaul**, **Trip Fuel Surcharge**, and **All-In Rate**.
- Renders a 5-point diesel sensitivity schedule (`-$0.20` to `+$0.20/gal`).
- 1-click **Copy Audit Summary** for rate confirmations and shipper invoices.

---

## 3. Drop-In Live Energy Ticker Strip

```html
<oilpriceapi-ticker codes="wti,brent,diesel,natgas,heating_oil,gasoline"></oilpriceapi-ticker>
<script src="https://widgets.oilpriceapi.com/embed/ticker.js" async></script>
```

---

## Local Development & Testing

```bash
npm install
npm run types
npm run check
npm run dev
```

## Deploy to Cloudflare Workers

```bash
npm run deploy
```

## License

MIT © 2026 Metiri Labs LLC (OilPriceAPI)
