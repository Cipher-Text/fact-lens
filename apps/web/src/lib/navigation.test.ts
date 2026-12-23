import { afterEach, describe, expect, it, vi } from "vitest";

import { getApiNavItems } from "@/components/header/navItems";
import { en } from "@/i18n/en";

import { fetchNavigation, parseNavigation } from "./navigation";

const menu = [
  { key: "world", name: "World", slug: "world", children: [{ key: "asia", name: "Asia", slug: "asia" }] },
  { key: "local", name: "Local", slug: "local", children: [] },
];
const reply = (body: unknown, ok = true) => vi.fn().mockResolvedValue({ ok, json: async () => body }) as unknown as typeof fetch;

afterEach(() => vi.unstubAllEnvs());

describe("fetchNavigation", () => {
  it("is off without FACTLENS_API_URL and does not call the network", async () => {
    vi.stubEnv("FACTLENS_API_URL", "");
    const f = reply(menu);
    expect(await fetchNavigation("en", f)).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });

  it("asks for the API language code of the site language", async () => {
    vi.stubEnv("FACTLENS_API_URL", "http://api.test/");
    const f = reply(menu);
    expect(await fetchNavigation("bn", f)).toEqual(menu);
    expect((f as unknown as ReturnType<typeof vi.fn>).mock.calls[0]![0]).toBe("http://api.test/public/navigation/bn-BD");
  });

  it("returns null on an error status, a network failure, bad data or an empty menu", async () => {
    vi.stubEnv("FACTLENS_API_URL", "http://api.test");
    expect(await fetchNavigation("en", reply(menu, false))).toBeNull();
    expect(await fetchNavigation("en", vi.fn().mockRejectedValue(new Error("down")) as unknown as typeof fetch)).toBeNull();
    expect(await fetchNavigation("en", reply({ nope: true }))).toBeNull();
    expect(await fetchNavigation("en", reply([]))).toBeNull();
  });
});

describe("parseNavigation", () => {
  it("drops malformed entries and defaults missing children", () => {
    expect(parseNavigation([{ key: "a", name: "A", slug: "a" }, { key: 1 }, "x"])).toEqual([{ key: "a", name: "A", slug: "a", children: [] }]);
  });
});

describe("getApiNavItems", () => {
  it("keeps the design order, with the sections between Regions and Analysis", () => {
    const items = getApiNavItems(menu, en, "en", "/");
    expect(items.map((i) => i.id)).toEqual(["home", "south-asia", "regions", "world", "local", "analysis"]);
    expect(items[0]!.current).toBe(true);
    expect(items[3]!.children?.map((c) => c.label)).toEqual(["Asia"]);
    expect(items[4]!.children).toBeUndefined();
  });

  it("links every menu to its category page, in the page's language", () => {
    const items = getApiNavItems(menu, en, "en", "/");
    expect(items[3]!.href).toBe("/en/category/world");
    expect(items[3]!.children?.[0]!.href).toBe("/en/category/asia");
    expect(getApiNavItems(menu, { ...en }, "bn", "/")[4]!.href).toBe("/category/local");
  });

  it("marks the open category page as current, on any page", () => {
    const items = getApiNavItems(menu, en, "en", "/category/asia");
    expect(items[0]!.current).toBe(false);
    expect(items[3]!.current).toBe(false);
    expect(items[3]!.children?.[0]!.current).toBe(true);
  });

  it("lists the API's regions, and South Asia only when the API has it", () => {
    const region = (key: string, name: string) => ({ key, name, slug: key, description: null });
    const items = getApiNavItems(menu, en, "en", "/regions/pacific", [region("pacific", "Pacific")]);
    expect(items.map((i) => i.id)).toEqual(["home", "regions", "world", "local", "analysis"]);
    expect(items[1]!.children).toEqual([{ id: "pacific", label: "Pacific", href: "/en/regions/pacific", current: true }]);
    const withSouthAsia = getApiNavItems(menu, en, "en", "/", [region("south-asia", "South Asia")]);
    expect(withSouthAsia[1]).toMatchObject({ id: "south-asia", href: "/en/regions/south-asia" });
  });
});
