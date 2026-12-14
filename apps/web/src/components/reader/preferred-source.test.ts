import { describe, expect, it } from "vitest";

import { preferredSourceHref } from "./ArticleParts";

describe("preferredSourceHref", () => {
  it("asks Google to prefer the site's own host", () => {
    expect(preferredSourceHref("https://factlens.example")).toBe("https://www.google.com/preferences/source?q=factlens.example");
    expect(preferredSourceHref("http://localhost:3000")).toBe("https://www.google.com/preferences/source?q=localhost%3A3000");
  });
  it("keeps the preview host as a stand-in when no address is set or it does not parse", () => {
    expect(preferredSourceHref("")).toContain("fact-lens-web-ashy.vercel.app");
    expect(preferredSourceHref("not a url")).toContain("fact-lens-web-ashy.vercel.app");
  });
});
