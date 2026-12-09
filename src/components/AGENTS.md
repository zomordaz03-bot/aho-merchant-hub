- Store location: GPS or center-pin Leaflet/OSM picker, saved as GeoJSON [lng, lat] via PATCH /store/profile.

- Use text-free high-resolution onboarding photos with live localized text rather than rasterized posters so both languages remain crisp.
- Keep validated contract records in ContractRecords on the cooperation agreement screen; redirect legacy files links there so uploads and review status have one destination.
- Return refresh promises to StoreScreen so it can show progress and block duplicate clicks until every displayed resource has been read.
- Contract PDF downloads natively from the bundled copy via @capacitor/filesystem (Documents on Android, share sheet fallback/iOS) so no external link opens.
- Contract photos are compressed and merged into one PDF upload (pdf-lib); list refresh never fails an upload.
