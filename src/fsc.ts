export interface FscInput {
  dieselPrice: number;
  baseFuelPrice: number;
  mpg: number;
  linehaulRate: number;
  miles: number;
}

export interface FscResult {
  dieselPrice: number;
  baseFuelPrice: number;
  mpg: number;
  linehaulRate: number;
  miles: number;
  fuelSpread: number;
  fscPerMile: number;
  fscPercent: number;
  linehaulTotal: number;
  totalSurcharge: number;
  allInPerMile: number;
  allInTotal: number;
}

export interface FscBracketRow {
  delta: number;
  dieselPrice: number;
  fscPerMile: number;
  fscPercent: number;
  totalSurcharge: number;
  isCurrent: boolean;
}

export const DEFAULT_FSC_INPUT: Readonly<FscInput> = {
  dieselPrice: 4.0,
  baseFuelPrice: 1.25,
  mpg: 6.0,
  linehaulRate: 2.5,
  miles: 500,
};

function sanitizeNonNegative(value: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return fallback;
  }
  return value;
}

function sanitizePositive(value: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return fallback;
  }
  return value;
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function calculateFsc(raw: Partial<FscInput>): FscResult {
  const dieselPrice = sanitizeNonNegative(raw.dieselPrice ?? DEFAULT_FSC_INPUT.dieselPrice, 0);
  const baseFuelPrice = sanitizeNonNegative(
    raw.baseFuelPrice ?? DEFAULT_FSC_INPUT.baseFuelPrice,
    DEFAULT_FSC_INPUT.baseFuelPrice
  );
  const mpg = sanitizePositive(raw.mpg ?? DEFAULT_FSC_INPUT.mpg, DEFAULT_FSC_INPUT.mpg);
  const linehaulRate = sanitizeNonNegative(
    raw.linehaulRate ?? DEFAULT_FSC_INPUT.linehaulRate,
    DEFAULT_FSC_INPUT.linehaulRate
  );
  const miles = sanitizeNonNegative(raw.miles ?? DEFAULT_FSC_INPUT.miles, DEFAULT_FSC_INPUT.miles);

  const fuelSpread = Math.max(0, dieselPrice - baseFuelPrice);
  const fscPerMile = fuelSpread / mpg;
  const fscPercent = linehaulRate > 0 ? (fscPerMile / linehaulRate) * 100 : 0;
  const linehaulTotal = linehaulRate * miles;
  const totalSurcharge = fscPerMile * miles;
  const allInPerMile = linehaulRate + fscPerMile;
  const allInTotal = linehaulTotal + totalSurcharge;

  return {
    dieselPrice: roundTo(dieselPrice, 3),
    baseFuelPrice: roundTo(baseFuelPrice, 3),
    mpg: roundTo(mpg, 2),
    linehaulRate: roundTo(linehaulRate, 2),
    miles: roundTo(miles, 1),
    fuelSpread: roundTo(fuelSpread, 3),
    fscPerMile: roundTo(fscPerMile, 4),
    fscPercent: roundTo(fscPercent, 2),
    linehaulTotal: roundTo(linehaulTotal, 2),
    totalSurcharge: roundTo(totalSurcharge, 2),
    allInPerMile: roundTo(allInPerMile, 4),
    allInTotal: roundTo(allInTotal, 2),
  };
}

export function buildFscSchedule(
  raw: Partial<FscInput>,
  deltas: readonly number[] = [-0.2, -0.1, 0, 0.1, 0.2]
): FscBracketRow[] {
  const base = calculateFsc(raw);
  const rows: FscBracketRow[] = [];

  for (const delta of deltas) {
    const scenarioDiesel = roundTo(Math.max(0, base.dieselPrice + delta), 3);
    const calc = calculateFsc({
      ...base,
      dieselPrice: scenarioDiesel,
    });
    rows.push({
      delta,
      dieselPrice: scenarioDiesel,
      fscPerMile: calc.fscPerMile,
      fscPercent: calc.fscPercent,
      totalSurcharge: calc.totalSurcharge,
      isCurrent: delta === 0,
    });
  }

  return rows;
}

export function formatFscAuditSummary(
  result: FscResult,
  meta: {
    benchmarkName: string;
    updatedAt: string;
    verifyUrl: string;
  }
): string {
  const lines = [
    "Freight Fuel Surcharge (FSC) Audit Summary",
    `Benchmark: ${meta.benchmarkName} — $${result.dieselPrice.toFixed(3)}/gal (as of ${meta.updatedAt})`,
    `Parameters: Base Peg $${result.baseFuelPrice.toFixed(2)}/gal | Fleet MPG ${result.mpg.toFixed(1)} | Linehaul $${result.linehaulRate.toFixed(2)}/mi | Distance ${result.miles.toFixed(0)} mi`,
    `Formula: ($${result.dieselPrice.toFixed(3)} - $${result.baseFuelPrice.toFixed(2)}) / ${result.mpg.toFixed(1)} MPG = $${result.fscPerMile.toFixed(3)}/mi`,
    `FSC Rate: $${result.fscPerMile.toFixed(2)}/mi (${result.fscPercent.toFixed(1)}% of linehaul)`,
    `Trip Fuel Surcharge: $${result.totalSurcharge.toFixed(2)} | All-In Total: $${result.allInTotal.toFixed(2)} ($${result.allInPerMile.toFixed(2)}/mi)`,
    `Data verified by OilPriceAPI: ${meta.verifyUrl}`,
  ];
  return lines.join("\n");
}
