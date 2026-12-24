export interface BenchmarkSpec {
  canonicalCode: string;
  upstreamCodes: readonly string[];
  slug: string;
  label: string;
  unit: string;
  currencySymbol: string;
  decimals: number;
  aliases: readonly string[];
  featured: boolean;
}

export const BENCHMARKS: readonly BenchmarkSpec[] = [
  {
    canonicalCode: "WTI_USD",
    upstreamCodes: ["WTI_USD"],
    slug: "wti",
    label: "WTI Crude",
    unit: "/bbl",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["wti", "wti_usd", "wti_crude", "wti_crude_usd", "crude"],
    featured: true,
  },
  {
    canonicalCode: "BRENT_CRUDE_USD",
    upstreamCodes: ["BRENT_CRUDE_USD"],
    slug: "brent",
    label: "Brent Crude",
    unit: "/bbl",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["brent", "brent_usd", "brent_crude", "brent_crude_usd"],
    featured: true,
  },
  {
    canonicalCode: "US_DIESEL",
    upstreamCodes: ["US_DIESEL", "DIESEL_RETAIL_USD", "DIESEL_USD", "ULSD_DIESEL_USD"],
    slug: "diesel",
    label: "US Retail Diesel",
    unit: "/gal",
    currencySymbol: "$",
    decimals: 3,
    aliases: [
      "diesel",
      "us_diesel",
      "doe_diesel",
      "diesel_retail",
      "diesel_retail_usd",
      "retail_diesel",
    ],
    featured: true,
  },
  {
    canonicalCode: "NATURAL_GAS_USD",
    upstreamCodes: ["NATURAL_GAS_USD"],
    slug: "natgas",
    label: "Henry Hub Gas",
    unit: "/MMBtu",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["natgas", "natural_gas", "natural_gas_usd", "henry_hub", "ng"],
    featured: true,
  },
  {
    canonicalCode: "HEATING_OIL_USD",
    upstreamCodes: ["HEATING_OIL_USD"],
    slug: "heating_oil",
    label: "Heating Oil",
    unit: "/gal",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["heating_oil", "heating_oil_usd", "heatingoil", "ho"],
    featured: true,
  },
  {
    canonicalCode: "GASOLINE_USD",
    upstreamCodes: ["GASOLINE_USD", "GASOLINE_RBOB_USD"],
    slug: "gasoline",
    label: "US Gasoline",
    unit: "/gal",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["gasoline", "gasoline_usd", "rbob", "gasoline_rbob_usd", "gas"],
    featured: true,
  },
  {
    canonicalCode: "VLSFO",
    upstreamCodes: ["VLSFO", "VLSFO_SGSIN_USD", "VLSFO_USD", "VLSFO_GLOBAL"],
    slug: "vlsfo",
    label: "VLSFO Bunker",
    unit: "/mt",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["vlsfo", "vlsfo_sgsin_usd", "vlsfo_usd", "vlsfo_global", "bunker"],
    featured: true,
  },
  {
    canonicalCode: "DIESEL_USD",
    upstreamCodes: ["DIESEL_USD", "ULSD_DIESEL_USD"],
    slug: "diesel_spot",
    label: "US Diesel Spot",
    unit: "/gal",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["diesel_usd", "diesel_spot", "ulsd", "ulsd_diesel_usd"],
    featured: false,
  },
  {
    canonicalCode: "DUBAI_CRUDE_USD",
    upstreamCodes: ["DUBAI_CRUDE_USD"],
    slug: "dubai",
    label: "Dubai Crude",
    unit: "/bbl",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["dubai", "dubai_crude", "dubai_crude_usd"],
    featured: false,
  },
  {
    canonicalCode: "WCS_CRUDE_USD",
    upstreamCodes: ["WCS_CRUDE_USD"],
    slug: "wcs",
    label: "WCS Crude",
    unit: "/bbl",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["wcs", "wcs_crude", "wcs_crude_usd"],
    featured: false,
  },
  {
    canonicalCode: "URALS_CRUDE_USD",
    upstreamCodes: ["URALS_CRUDE_USD"],
    slug: "urals",
    label: "Urals Crude",
    unit: "/bbl",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["urals", "urals_crude", "urals_crude_usd"],
    featured: false,
  },
  {
    canonicalCode: "OPEC_BASKET_USD",
    upstreamCodes: ["OPEC_BASKET_USD"],
    slug: "opec",
    label: "OPEC Basket",
    unit: "/bbl",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["opec", "opec_basket", "opec_basket_usd"],
    featured: false,
  },
  {
    canonicalCode: "AZERI_LIGHT_USD",
    upstreamCodes: ["AZERI_LIGHT_USD"],
    slug: "azeri",
    label: "Azeri Light",
    unit: "/bbl",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["azeri", "azeri_light", "azeri_light_usd"],
    featured: false,
  },
  {
    canonicalCode: "GOLD_USD",
    upstreamCodes: ["GOLD_USD"],
    slug: "gold",
    label: "Gold",
    unit: "/oz",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["gold", "gold_usd", "xau"],
    featured: false,
  },
  {
    canonicalCode: "SILVER_USD",
    upstreamCodes: ["SILVER_USD"],
    slug: "silver",
    label: "Silver",
    unit: "/oz",
    currencySymbol: "$",
    decimals: 2,
    aliases: ["silver", "silver_usd", "xag"],
    featured: false,
  },
  {
    canonicalCode: "EUR_USD",
    upstreamCodes: ["EUR_USD"],
    slug: "eurusd",
    label: "EUR/USD",
    unit: "",
    currencySymbol: "",
    decimals: 4,
    aliases: ["eurusd", "eur_usd"],
    featured: false,
  },
  {
    canonicalCode: "GBP_USD",
    upstreamCodes: ["GBP_USD"],
    slug: "gbpusd",
    label: "GBP/USD",
    unit: "",
    currencySymbol: "",
    decimals: 4,
    aliases: ["gbpusd", "gbp_usd"],
    featured: false,
  },
];

const ALIAS_INDEX = new Map<string, BenchmarkSpec>();
for (const spec of BENCHMARKS) {
  ALIAS_INDEX.set(normalizeKey(spec.canonicalCode), spec);
  ALIAS_INDEX.set(normalizeKey(spec.slug), spec);
  for (const alias of spec.aliases) {
    ALIAS_INDEX.set(normalizeKey(alias), spec);
  }
}

export function normalizeKey(raw: string): string {
  return raw
    .trim()
    .replace(/\.svg$/i, "")
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

export function resolveBenchmarkSpec(rawCode: string): BenchmarkSpec | null {
  if (!rawCode || rawCode.length > 64) {
    return null;
  }
  const key = normalizeKey(rawCode);
  return ALIAS_INDEX.get(key) ?? null;
}

export function formatBenchmarkPrice(price: number, spec: BenchmarkSpec): string {
  if (!Number.isFinite(price)) {
    return "N/A";
  }
  const formatted = price.toFixed(spec.decimals);
  return `${spec.currencySymbol}${formatted}${spec.unit}`;
}

export function formatChangePercent(change24h: number | null | undefined): string | null {
  if (typeof change24h !== "number" || !Number.isFinite(change24h)) {
    return null;
  }
  const rounded = Math.round((change24h + Math.sign(change24h) * 1e-9) * 10) / 10;
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  const sign = normalized > 0 ? "+" : "";
  return `${sign}${normalized.toFixed(1)}%`;
}

export function getFeaturedBenchmarks(): readonly BenchmarkSpec[] {
  return BENCHMARKS.filter((b) => b.featured);
}
