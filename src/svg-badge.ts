export type BadgeStyle = "flat" | "minimal";
export type BadgeTheme = "dark" | "light";

export interface BadgeRenderOptions {
  label: string;
  value: string;
  changeText?: string | null;
  changeDirection?: "up" | "down" | "flat";
  verified?: boolean;
  stale?: boolean;
  unavailable?: boolean;
  style?: BadgeStyle;
  theme?: BadgeTheme;
  ariaLabel?: string;
}

export function escapeXml(raw: string): string {
  // Strip ASCII control chars except tab/LF/CR, then escape XML entities
  const cleaned = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  return cleaned
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function clampLabel(raw: string, maxLength = 40): string {
  const trimmed = raw.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength - 1)}…`;
}

/**
 * Proportional text width estimator for 11px Verdana / DejaVu Sans / system-ui.
 * Prevents clipping and eliminates awkward empty gutters without font-file deps.
 */
export function estimateTextWidth(text: string, fontSizePx = 11): number {
  let units = 0;
  for (const ch of text) {
    if ("ilI1.,:;!'|· ".includes(ch)) {
      units += 0.36;
    } else if ("fjrt()[]/-".includes(ch)) {
      units += 0.44;
    } else if ("WM@#%&".includes(ch)) {
      units += 0.86;
    } else if (ch >= "A" && ch <= "Z") {
      units += 0.68;
    } else if (ch >= "0" && ch <= "9") {
      units += 0.6;
    } else {
      units += 0.58;
    }
  }
  return Math.ceil(units * fontSizePx);
}

export function parseBadgeStyle(raw: string | null): BadgeStyle {
  return raw?.toLowerCase() === "minimal" ? "minimal" : "flat";
}

export function parseBadgeTheme(raw: string | null): BadgeTheme {
  return raw?.toLowerCase() === "light" ? "light" : "dark";
}

interface Palette {
  leftBg: string;
  leftText: string;
  rightBg: string;
  rightText: string;
  border: string;
  accentDot: string;
  mutedText: string;
  upText: string;
  downText: string;
}

function resolvePalette(
  style: BadgeStyle,
  theme: BadgeTheme,
  unavailable: boolean,
  stale: boolean
): Palette {
  if (style === "minimal") {
    if (theme === "dark") {
      return {
        leftBg: "#0f172a",
        leftText: "#cbd5e1",
        rightBg: "#0f172a",
        rightText: "#f8fafc",
        border: "#334155",
        accentDot: unavailable ? "#94a3b8" : stale ? "#f59e0b" : "#10b981",
        mutedText: "#94a3b8",
        upText: "#34d399",
        downText: "#f87171",
      };
    }
    return {
      leftBg: "#ffffff",
      leftText: "#475569",
      rightBg: "#ffffff",
      rightText: "#0f172a",
      border: "#cbd5e1",
      accentDot: unavailable ? "#64748b" : stale ? "#d97706" : "#059669",
      mutedText: "#64748b",
      upText: "#047857",
      downText: "#b91c1c",
    };
  }

  // flat (Shields.io-inspired, Tufte-crisp high-contrast split pill)
  if (theme === "light") {
    return {
      leftBg: "#f1f5f9",
      leftText: "#0f172a",
      rightBg: unavailable ? "#e2e8f0" : stale ? "#fef3c7" : "#ecfdf5",
      rightText: unavailable ? "#334155" : stale ? "#92400e" : "#065f46",
      border: "#cbd5e1",
      accentDot: unavailable ? "#64748b" : stale ? "#d97706" : "#059669",
      mutedText: "#475569",
      upText: "#047857",
      downText: "#b91c1c",
    };
  }

  return {
    leftBg: "#111827",
    leftText: "#f8fafc",
    rightBg: unavailable ? "#334155" : stale ? "#92400e" : "#065f46",
    rightText: "#ffffff",
    border: "#1f2937",
    accentDot: unavailable ? "#cbd5e1" : stale ? "#fcd34d" : "#34d399",
    mutedText: "#d1fae5",
    upText: "#6ee7b7",
    downText: "#fca5a5",
  };
}

export function renderPriceBadgeSvg(options: BadgeRenderOptions): string {
  const style: BadgeStyle = options.style ?? "flat";
  const theme: BadgeTheme = options.theme ?? "dark";
  const verified = options.verified ?? true;
  const unavailable = Boolean(options.unavailable);
  const stale = Boolean(options.stale);

  const label = clampLabel(options.label, 40);
  const value = clampLabel(options.value, 32);
  const changeText = options.changeText ? clampLabel(options.changeText, 12) : null;
  const suffix = unavailable
    ? " · OilPriceAPI"
    : verified
      ? stale
        ? " · Cached"
        : " · Verified"
      : "";

  const palette = resolvePalette(style, theme, unavailable, stale);
  const height = style === "minimal" ? 24 : 22;
  const fontSize = 11;
  const padX = 9;

  const leftTextWidth = estimateTextWidth(label, fontSize);
  const leftWidth = leftTextWidth + padX * 2;

  const valueTextWidth = estimateTextWidth(value, fontSize);
  const changeWidth = changeText ? estimateTextWidth(` ${changeText}`, 10) : 0;
  const suffixWidth = suffix ? estimateTextWidth(suffix, 10) : 0;
  const checkIconSpace = !unavailable && verified ? 13 : 0;
  const rightWidth = padX + checkIconSpace + valueTextWidth + changeWidth + suffixWidth + padX;
  const totalWidth = leftWidth + rightWidth;

  const safeLabel = escapeXml(label);
  const safeValue = escapeXml(value);
  const safeChange = changeText ? escapeXml(changeText) : "";
  const safeSuffix = escapeXml(suffix);
  const fullAria = escapeXml(
    options.ariaLabel ??
      `${label}: ${value}${changeText ? ` (${changeText})` : ""}${suffix}`
  );

  const textY = style === "minimal" ? 15.5 : 14.5;
  const rightStartX = leftWidth + padX;
  const valueX = rightStartX + checkIconSpace;
  const changeColor =
    options.changeDirection === "up"
      ? palette.upText
      : options.changeDirection === "down"
        ? palette.downText
        : palette.mutedText;

  const checkGlyph =
    !unavailable && verified
      ? `<circle cx="${rightStartX + 4.5}" cy="${height / 2}" r="4.5" fill="${palette.accentDot}" fill-opacity="0.22"/><path d="M${rightStartX + 2.4} ${height / 2 + 0.1}l1.5 1.5 2.8-3.0" fill="none" stroke="${palette.accentDot}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>`
      : "";

  const divider =
    style === "minimal"
      ? `<line x1="${leftWidth}" y1="5" x2="${leftWidth}" y2="${height - 5}" stroke="${palette.border}" stroke-width="1"/>`
      : "";

  const borderRect =
    style === "minimal" || theme === "light"
      ? `<rect x="0.5" y="0.5" width="${totalWidth - 1}" height="${height - 1}" rx="4" fill="none" stroke="${palette.border}" stroke-width="1"/>`
      : "";

  const changeTspan = safeChange
    ? `<tspan fill="${changeColor}" font-size="10" font-weight="600"> ${safeChange}</tspan>`
    : "";

  const suffixTspan = safeSuffix
    ? `<tspan fill="${palette.mutedText}" font-size="10" font-weight="400">${safeSuffix}</tspan>`
    : "";

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="${height}" viewBox="0 0 ${totalWidth} ${height}" role="img" aria-label="${fullAria}">`,
    `<title>${fullAria}</title>`,
    `<clipPath id="r"><rect width="${totalWidth}" height="${height}" rx="4" fill="#fff"/></clipPath>`,
    `<g clip-path="url(#r)">`,
    `<rect width="${leftWidth}" height="${height}" fill="${palette.leftBg}"/>`,
    `<rect x="${leftWidth}" width="${rightWidth}" height="${height}" fill="${palette.rightBg}"/>`,
    divider,
    `</g>`,
    borderRect,
    `<g font-family="ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="${fontSize}" text-rendering="geometricPrecision">`,
    `<text x="${padX}" y="${textY}" fill="${palette.leftText}" font-weight="500">${safeLabel}</text>`,
    checkGlyph,
    `<text x="${valueX}" y="${textY}" fill="${palette.rightText}" font-weight="600" style="font-variant-numeric:tabular-nums">${safeValue}${changeTspan}${suffixTspan}</text>`,
    `</g>`,
    `</svg>`,
  ].join("");
}

export function renderErrorBadgeSvg(code: string, message: string): string {
  const safeCode = clampLabel(code || "badge", 24);
  return renderPriceBadgeSvg({
    label: safeCode,
    value: message,
    verified: false,
    unavailable: true,
    style: "flat",
    theme: "dark",
    ariaLabel: `${safeCode}: ${message}`,
  });
}
