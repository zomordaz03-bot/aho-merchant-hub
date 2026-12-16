import { describe, expect, it } from "vitest";
import { decodePolyline, googleMapsScriptUrl, mapTiles } from "@/lib/map-tiles";
import { parseDurationSeconds } from "@/lib/maps-routes.server";

describe("mapTiles & Google Maps config", () => {
  it("uses OpenStreetMap directly as automatic fallback with smooth panning", () => {
    const t = mapTiles();
    expect(t.url).toContain("tile.openstreetmap.org");
    expect(t.url).not.toContain("mapbox");
    expect(t.options.keepBuffer).toBeGreaterThan(2);
    expect(t.options.updateWhenIdle).toBe(false);
  });
  it("builds async Google Maps JS loader URL with callback, channel and Egypt region", () => {
    const url = googleMapsScriptUrl("ar", "AIzaTestKey", "track-123");
    expect(url).toContain("maps.googleapis.com/maps/api/js");
    expect(url).toContain("loading=async");
    expect(url).toContain("callback=__ahoGmapsReady");
    expect(url).toContain("channel=track-123");
    expect(url).toContain("region=EG");
    expect(googleMapsScriptUrl("ar", "")).toBeNull();
  });
  it("decodes Google encoded polylines accurately", () => {
    const pts = decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@");
    expect(pts).toHaveLength(3);
    expect(pts[0]?.lat).toBeCloseTo(38.5, 4);
    expect(pts[0]?.lng).toBeCloseTo(-120.2, 4);
    expect(pts[2]?.lat).toBeCloseTo(43.252, 3);
    expect(pts[2]?.lng).toBeCloseTo(-126.453, 3);
  });
  it("parses Google Routes duration strings without rounding", () => {
    expect(parseDurationSeconds("12.5s")).toBe(12.5);
    expect(parseDurationSeconds("360s")).toBe(360);
    expect(parseDurationSeconds("bad")).toBeNull();
  });
});
