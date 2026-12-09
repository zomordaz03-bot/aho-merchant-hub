import { describe, expect, it } from "vitest";
import { mapTiles } from "@/lib/map-tiles";

describe("mapTiles", () => {
  it("uses Mapbox streets with a public token", () => {
    const t = mapTiles("pk.abc");
    expect(t.url).toContain("api.mapbox.com/styles/v1/mapbox/streets-v12");
    expect(t.url).toContain("access_token=pk.abc");
  });
  it("never puts a secret token in the browser and falls back to OpenStreetMap", () => {
    expect(mapTiles("sk.secret").url).toContain("tile.openstreetmap.org");
    expect(mapTiles("").url).toContain("tile.openstreetmap.org");
  });
  it("keeps surrounding tiles loaded for smooth movement", () => {
    for (const t of [mapTiles("pk.abc"), mapTiles("")]) { expect(t.options.keepBuffer).toBeGreaterThan(2); expect(t.options.updateWhenIdle).toBe(false); }
  });
});
