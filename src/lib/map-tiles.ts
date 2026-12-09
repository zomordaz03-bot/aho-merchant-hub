/** Smooth panning: keep extra surrounding tiles loaded and fetch while moving, not only after. */
const SMOOTH = { keepBuffer: 6, updateWhenIdle: false, updateWhenZooming: false, crossOrigin: true } as const;

/** Map tiles: Mapbox streets when the public connector token is bundled, otherwise OpenStreetMap so maps never go blank. */
export type TileSource = { url: string; options: { maxZoom: number; tileSize?: number; zoomOffset?: number; attribution: string; keepBuffer: number; updateWhenIdle: boolean; updateWhenZooming: boolean; crossOrigin: boolean } };

export function mapTiles(token: string | undefined = import.meta.env["VITE_LOVABLE_CONNECTOR_MAPBOX_PUBLIC_TOKEN"] as string | undefined): TileSource {
  if (token && token.startsWith("pk.")) {
    return {
      url: `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/512/{z}/{x}/{y}@2x?access_token=${encodeURIComponent(token)}`,
      options: { maxZoom: 20, tileSize: 512, zoomOffset: -1, attribution: "© Mapbox © OpenStreetMap", ...SMOOTH },
    };
  }
  return { url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", options: { maxZoom: 19, attribution: "© OpenStreetMap contributors", ...SMOOTH } };
}
