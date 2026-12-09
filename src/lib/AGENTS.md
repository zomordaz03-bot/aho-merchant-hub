- Server functions validate input with `.validator()`; TanStack Start 1.170 removed `.inputValidator()`.

- Pass selected locale explicitly to interface/output formatters; separate error fallbacks from user data and use the latest locale in persistent listeners to preserve endpoint semantics.
- Check native barcode support and Android scanner-module readiness before scanning; request camera permission only where required and propagate failures to localized UI instead of silently returning no result.
- App lifecycle events pause/resume shared reads according to foreground state; keep ordinary session validation and encrypted storage independent of optional native device prompts to prevent resume deadlocks.
- Map tiles: map-tiles.ts uses Mapbox with the public pk. token only, else OpenStreetMap, so maps never go blank.
