import { describe, expect, it } from "vitest";
import { renderFscCalculatorScript } from "../src/embed-fsc.ts";
import { renderTickerScript } from "../src/embed-ticker.ts";

describe("Embeddable Shadow DOM widget scripts", () => {
  it("renders syntactically valid FSC calculator script with Shadow DOM and attribution", () => {
    const js = renderFscCalculatorScript({
      apiBaseUrl: "https://oilpriceapi-widgets.example.workers.dev",
      verifyUrl: "https://www.oilpriceapi.com/verify",
    });

    // Verify JavaScript parses cleanly without syntax errors
    expect(() => new Function(js)).not.toThrow();

    expect(js).toContain("oilpriceapi-fsc-calculator");
    expect(js).toContain("attachShadow");
    expect(js).toContain("Data verified by OilPriceAPI");
    expect(js).toContain("https://www.oilpriceapi.com/verify?utm_source=embed-widget");
    expect(js).toContain("data-auto-mount");
    expect(js).toContain("Copy Audit Summary");
  });

  it("renders syntactically valid ticker script with Shadow DOM and attribution", () => {
    const js = renderTickerScript({
      apiBaseUrl: "https://oilpriceapi-widgets.example.workers.dev",
      verifyUrl: "https://www.oilpriceapi.com/verify",
    });

    expect(() => new Function(js)).not.toThrow();

    expect(js).toContain("oilpriceapi-ticker");
    expect(js).toContain("attachShadow");
    expect(js).toContain("Data verified by OilPriceAPI");
    expect(js).toContain("https://www.oilpriceapi.com/verify?utm_source=embed-widget");
    expect(js).toContain("data-auto-mount");
  });

  it("escapes angle brackets in injected URLs to prevent script breakout", () => {
    const hostile = "https://evil.test/</script><script>alert(1)</script>";
    const fscJs = renderFscCalculatorScript({
      apiBaseUrl: hostile,
      verifyUrl: hostile,
    });
    const tickerJs = renderTickerScript({
      apiBaseUrl: hostile,
      verifyUrl: hostile,
    });

    expect(fscJs).not.toContain("</script>");
    expect(tickerJs).not.toContain("</script>");
    expect(fscJs).toContain("\\u003c/script\\u003e");
    expect(tickerJs).toContain("\\u003c/script\\u003e");
  });
});
