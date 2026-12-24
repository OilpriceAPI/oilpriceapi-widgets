import { describe, expect, it } from "vitest";
import {
  buildFscSchedule,
  calculateFsc,
  formatFscAuditSummary,
} from "../src/fsc.ts";

describe("Freight Fuel Surcharge (FSC) calculation math", () => {
  it("computes exact FSC $/mile, % of linehaul, and trip surcharge", () => {
    // ($4.786 - $1.25) / 6.0 = 3.536 / 6 = 0.589333...
    const res = calculateFsc({
      dieselPrice: 4.786,
      baseFuelPrice: 1.25,
      mpg: 6.0,
      linehaulRate: 2.5,
      miles: 500,
    });

    expect(res.fuelSpread).toBe(3.536);
    expect(res.fscPerMile).toBe(0.5893);
    expect(res.fscPercent).toBe(23.57);
    expect(res.linehaulTotal).toBe(1250);
    expect(res.totalSurcharge).toBe(294.67);
    expect(res.allInPerMile).toBe(3.0893);
    expect(res.allInTotal).toBe(1544.67);
  });

  it("clamps fuel surcharge to $0 when diesel is at or below base peg", () => {
    const res = calculateFsc({
      dieselPrice: 1.1,
      baseFuelPrice: 1.25,
      mpg: 6.0,
      linehaulRate: 2.5,
      miles: 400,
    });

    expect(res.fuelSpread).toBe(0);
    expect(res.fscPerMile).toBe(0);
    expect(res.fscPercent).toBe(0);
    expect(res.totalSurcharge).toBe(0);
    expect(res.allInTotal).toBe(1000);
  });

  it("safely handles invalid, negative, or zero inputs without NaN/Infinity", () => {
    const res = calculateFsc({
      dieselPrice: Number.NaN,
      baseFuelPrice: -5,
      mpg: 0,
      linehaulRate: 0,
      miles: -100,
    });

    expect(Number.isFinite(res.fscPerMile)).toBe(true);
    expect(Number.isFinite(res.fscPercent)).toBe(true);
    expect(res.mpg).toBe(6);
    expect(res.fscPercent).toBe(0);
  });

  it("builds a 5-step diesel sensitivity schedule centered on current price", () => {
    const rows = buildFscSchedule({
      dieselPrice: 4.25,
      baseFuelPrice: 1.25,
      mpg: 6.0,
      linehaulRate: 2.5,
      miles: 600,
    });

    expect(rows).toHaveLength(5);
    expect(rows[2]?.isCurrent).toBe(true);
    expect(rows[2]?.dieselPrice).toBe(4.25);
    expect(rows[2]?.fscPerMile).toBe(0.5);
    expect(rows[2]?.fscPercent).toBe(20);
    expect(rows[2]?.totalSurcharge).toBe(300);
    // Monotonically increasing surcharge across scenarios
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i]!.fscPerMile).toBeGreaterThanOrEqual(rows[i - 1]!.fscPerMile);
    }
  });

  it("formats a transparent plaintext audit summary with verification link", () => {
    const res = calculateFsc({
      dieselPrice: 4.25,
      baseFuelPrice: 1.25,
      mpg: 6.0,
      linehaulRate: 2.5,
      miles: 500,
    });
    const text = formatFscAuditSummary(res, {
      benchmarkName: "US Retail Diesel (DOE National)",
      updatedAt: "2026-12-24 02:30 UTC",
      verifyUrl: "https://www.oilpriceapi.com/verify?utm_source=embed-widget",
    });

    expect(text).toContain("US Retail Diesel (DOE National)");
    expect(text).toContain("$4.250/gal");
    expect(text).toContain("$0.50/mi (20.0% of linehaul)");
    expect(text).toContain("Trip Fuel Surcharge: $250.00");
    expect(text).toContain("https://www.oilpriceapi.com/verify?utm_source=embed-widget");
  });
});
