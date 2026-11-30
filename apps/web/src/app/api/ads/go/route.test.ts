import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/api/client", () => ({ apiBase: () => "http://api.test:4000" }));
vi.mock("@/lib/client-address", () => ({
  siteClientAddress: () => "203.0.113.9",
  clientAddressHeaders: (address: string | null) => (address ? { "x-forwarded-for": address } : {}),
}));

import { GET } from "./route";

const go = (query = "?t=abc.def") => new NextRequest(`https://www.example.test/api/ads/go${query}`);

describe("GET /api/ads/go", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("relays the API's redirect to the ad's target, with the reader's address and no caching", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { location: "https://shop.example/offer" } }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await GET(go());
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://shop.example/offer");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("http://api.test:4000/ads/go?t=abc.def");
    expect(init.redirect).toBe("manual");
    expect(init.headers["x-forwarded-for"]).toBe("203.0.113.9");
  });

  it("answers 404 when the link is missing or refused, and relays 429", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    expect((await GET(go(""))).status).toBe(404);
    expect((await GET(go())).status).toBe(404);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
    expect((await GET(go())).status).toBe(429);
  });

  it("answers 503 when the API cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect((await GET(go())).status).toBe(503);
  });
});
