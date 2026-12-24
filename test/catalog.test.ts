import { describe, expect, it } from "vitest";
import {
  formatBenchmarkPrice,
  formatChangePercent,
  getFeaturedBenchmarks,
  resolveBenchmarkSpec,
} from "../src/catalog.ts";

describe("catalog alias resolution and formatting", () => {
  it("resolves all required canonical codes and friendly aliases", () => {
    const cases: Array<[string, string]> = [
      ["WTI_USD", "WTI_USD"],
      ["wti", "WTI_USD"],
      ["wti.svg", "WTI_USD"],
      ["WTI-Crude.SVG", "WTI_USD"],
      ["BRENT_CRUDE_USD", "BRENT_CRUDE_USD"],
      ["brent", "BRENT_CRUDE_USD"],
      ["NATURAL_GAS_USD", "NATURAL_GAS_USD"],
      ["natgas", "NATURAL_GAS_USD"],
      ["US_DIESEL", "US_DIESEL"],
      ["diesel", "US_DIESEL"],
      ["diesel_retail_usd", "US_DIESEL"],
      ["VLSFO", "VLSFO"],
      ["vlsfo", "VLSFO"],
      ["VLSFO_SGSIN_USD", "VLSFO"],
      ["HEATING_OIL_USD", "HEATING_OIL_USD"],
      ["GASOLINE_USD", "GASOLINE_USD"],
    ];

    for (const [input, expectedCode] of cases) {
      const spec = resolveBenchmarkSpec(input);
      expect(spec, `Expected ${input} to resolve`).not.toBeNull();
      expect(spec?.canonicalCode).toBe(expectedCode);
    }
  });

  it("returns null for unknown or excessively long codes", () => {
    expect(resolveBenchmarkSpec("")).toBeNull();
    expect(resolveBenchmarkSpec("unknown_commodity")).toBeNull();
    expect(resolveBenchmarkSpec("x".repeat(80))).toBeNull();
  });

  it("formats benchmark prices with expected precision and units", () => {
    const wti = resolveBenchmarkSpec("wti")!;
    const diesel = resolveBenchmarkSpec("diesel")!;
    const natgas = resolveBenchmarkSpec("natgas")!;
    const eurusd = resolveBenchmarkSpec("eurusd")!;

    expect(formatBenchmarkPrice(81.31, wti)).toBe("$81.31/bbl");
    expect(formatBenchmarkPrice(4.786, diesel)).toBe("$4.786/gal");
    expect(formatBenchmarkPrice(3.5, natgas)).toBe("$3.50/MMBtu");
    expect(formatBenchmarkPrice(1.0687, eurusd)).toBe("1.0687");
    expect(formatBenchmarkPrice(Number.NaN, wti)).toBe("N/A");
  });

  it("formats 24h change percentages cleanly", () => {
    expect(formatChangePercent(1.95)).toBe("+2.0%");
    expect(formatChangePercent(-3.27)).toBe("-3.3%");
    expect(formatChangePercent(0)).toBe("0.0%");
    expect(formatChangePercent(null)).toBeNull();
    expect(formatChangePercent(undefined)).toBeNull();
  });

  it("includes all 7 core benchmarks in featured list", () => {
    const codes = getFeaturedBenchmarks().map((b) => b.canonicalCode);
    expect(codes).toEqual([
      "WTI_USD",
      "BRENT_CRUDE_USD",
      "US_DIESEL",
      "NATURAL_GAS_USD",
      "HEATING_OIL_USD",
      "GASOLINE_USD",
      "VLSFO",
    ]);
  });
});
