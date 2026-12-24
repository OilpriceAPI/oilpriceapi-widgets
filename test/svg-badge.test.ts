import { describe, expect, it } from "vitest";
import {
  escapeXml,
  parseBadgeStyle,
  parseBadgeTheme,
  renderErrorBadgeSvg,
  renderPriceBadgeSvg,
} from "../src/svg-badge.ts";

describe("SVG price badge renderer", () => {
  it("escapes XML and XSS payloads strictly", () => {
    const xss = `"><script>alert('xss')</script>&<img src=x onerror=alert(1)>`;
    const escaped = escapeXml(xss);
    expect(escaped).not.toContain("<script>");
    expect(escaped).not.toContain("<img");
    expect(escaped).toContain("&lt;script&gt;");
    expect(escaped).toContain("&quot;");
    expect(escaped).toContain("&#39;");
    expect(escaped).toContain("&amp;");

    const svg = renderPriceBadgeSvg({
      label: xss,
      value: "$81.31/bbl",
      ariaLabel: xss,
    });
    expect(svg.startsWith("<svg ")).toBe(true);
    expect(svg.endsWith("</svg>")).toBe(true);
    expect(svg).not.toContain("<script>");
    expect(svg).not.toContain("<img");
    expect(svg).toContain("&lt;img src=x onerror=alert(1)&gt;");
  });

  it("renders crisp flat dark verified badge by default", () => {
    const svg = renderPriceBadgeSvg({
      label: "WTI Crude",
      value: "$81.31/bbl",
    });

    expect(svg).toContain('role="img"');
    expect(svg).toContain("WTI Crude");
    expect(svg).toContain("$81.31/bbl");
    expect(svg).toContain("· Verified");
    expect(svg).toContain('fill="#111827"');
    expect(svg).toContain('fill="#065f46"');
  });

  it("supports minimal style and light theme with optional 24h delta", () => {
    const svg = renderPriceBadgeSvg({
      label: "Brent Crude",
      value: "$90.48/bbl",
      changeText: "-3.0%",
      changeDirection: "down",
      style: "minimal",
      theme: "light",
    });

    expect(svg).toContain("Brent Crude");
    expect(svg).toContain("$90.48/bbl");
    expect(svg).toContain("-3.0%");
    expect(svg).toContain('fill="#ffffff"');
    expect(svg).toContain('height="24"');
  });

  it("renders honest unavailable and error badges without fabricating prices", () => {
    const unavailable = renderPriceBadgeSvg({
      label: "VLSFO Bunker",
      value: "Live via API",
      verified: false,
      unavailable: true,
    });
    expect(unavailable).toContain("VLSFO Bunker");
    expect(unavailable).toContain("Live via API");
    expect(unavailable).toContain("OilPriceAPI");
    expect(unavailable).not.toContain("· Verified");

    const errSvg = renderErrorBadgeSvg("<bad>", "unknown code");
    expect(errSvg).not.toContain("<bad>");
    expect(errSvg).toContain("&lt;bad&gt;");
    expect(errSvg).toContain("unknown code");
  });

  it("parses style and theme query params with safe defaults", () => {
    expect(parseBadgeStyle("minimal")).toBe("minimal");
    expect(parseBadgeStyle("MINIMAL")).toBe("minimal");
    expect(parseBadgeStyle("invalid")).toBe("flat");
    expect(parseBadgeStyle(null)).toBe("flat");

    expect(parseBadgeTheme("light")).toBe("light");
    expect(parseBadgeTheme("LIGHT")).toBe("light");
    expect(parseBadgeTheme("neon")).toBe("dark");
    expect(parseBadgeTheme(null)).toBe("dark");
  });
});
