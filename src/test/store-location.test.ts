import { describe, expect, it } from "vitest";
import { fromGeo, toGeo } from "@/lib/store-location";

describe("store location", () => {
  it("reads server GeoJSON [lng, lat] into lat/lng", () => {
    expect(fromGeo({ type: "Point", coordinates: [31.379284, 31.044947] })).toEqual({ lat: 31.044947, lng: 31.379284 });
  });
  it("writes lat/lng back as GeoJSON [lng, lat]", () => {
    expect(toGeo({ lat: 31.044947, lng: 31.379284 })).toEqual({ type: "Point", coordinates: [31.379284, 31.044947] });
  });
  it("treats missing or 0,0 locations as unset", () => {
    expect(fromGeo(undefined)).toBeNull();
    expect(fromGeo({ type: "Point", coordinates: [0, 0] })).toBeNull();
  });
  it("refuses to save an invalid location", () => {
    expect(() => toGeo({ lat: 200, lng: 31 })).toThrow();
  });
});
