<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Mobile app: Capacitor loads bundled dist/client screens without a remote server URL; merchant API calls reuse the shared persisted bearer session, so portal login is never a second session.
- Developer repository handoffs export a standalone Capacitor portal shell with pinned native dependencies and a fallback-page preparation script; exclude legacy web/server features, secrets and build output so mobile developers do not need the unrelated web runtime.
- Android uses the default Capacitor activity and the App plugin for hardware back and app links; map only official HTTPS dashboard paths to local routes to prevent a return to the portal.
- Prerender only the public startup screen to produce the bundled index.html; authenticated data is loaded after client session checks, never captured in static HTML.
- Native plugins are dynamically imported inside handlers/effects so SSR and the browser preview never crash.
- The web entry restores a structurally valid merchant session to the local dashboard or opens the single login; mount protected screens and order watching only after that check.
- Sales analysis verifies the existing merchant bearer via the shared store-orders endpoint server-side, aggregates only selected non-personal data, and streams Lovable AI Responses; this avoids a second login and prevents client-supplied order data from becoming authoritative.
- Gateway provider-access blocks are persisted server-side and must be cleared only after access is restored; this prevents replay across process restarts.
- New-order push registration requires explicit merchant opt-in and native Firebase readiness; keep the readiness flag off until the mobile shell contains Firebase configuration to prevent native crashes.
- Firebase client configuration lives in android/app/google-services.json and native-config/ios/GoogleService-Info.plist; keep pushEnabled off until device delivery and iOS token compatibility are verified, because client configuration alone does not establish delivery.
- New-order alerts are hybrid: in-app polling of /store/orders (src/lib/order-watch.ts) works without Firebase; native FCM push is layered on only when pushEnabled — so merchants get alerts before Firebase is ready.
- Sensitive merchant session, deletion receipts, device tokens and inbox use native encrypted secure storage with one-way Preferences migration; browser sessions are tab-scoped, never durable plaintext, and storage failures must propagate to avoid false sign-in success.
- Merchant deletion uses only bearer-authenticated /store/account-deletion with server-verified reauthentication and protected cancellation; never fall back to the unauthenticated phone-based endpoint because client checks cannot authorize deletion.
- Screens and alerts share one in-memory resource scheduler per endpoint with foreground/lock pauses, deduplication, backoff and logout purge; this preserves last-read data without persisting customer PII or repeating archive reads for order detail.
- Optional feature entry points require their own authenticated read to succeed, and failed reads never create editable fake merchant data; this avoids advertising unavailable operations as ready.
- Interface strings use the shared Arabic/English dictionaries and user-generated text remains unchanged; this prevents translated status labels from changing workflow semantics.
- Bun with bun.lock is the package-manager authority; native dependency versions are exact and native generated integration files are updated by Capacitor rather than edited manually, for reproducible developer setup.

- Shared API response validation rejects invalid JSON, failure envelopes and malformed collection/wallet reads; HTTP status alone must not fabricate successful actions or merchant data.
- Session invalidation purges account-owned secure items without altering preferences, and stale requests must not erase a newer session or publish its predecessor's data.
- Exported CSV cells neutralize formulas, resource IDs are URL-encoded, and update links accept only official HTTPS hosts; protect derived output without changing merchant records.
- Android release signing may load external properties and keystore paths through AHO_MERCHANT_SIGNING_PROPERTIES and AHO_MERCHANT_KEYSTORE_FILE; keep signing material outside source exports.
- Every server response sets frame-ancestors 'none', X-Frame-Options DENY and a Permissions-Policy (no microphone; camera/geolocation self only); no local demo data path exists, so all merchant data comes from the server.
- Merchant contract drafting is a public, memory-only tool with explicit unsigned status; never turn edited draft terms or a client-side acknowledgment into an executed contract, because authoritative terms and signature evidence require verified server/provider records.
- Merchant files read validated contract records through the shared bearer resource scheduler; signature drawing is ephemeral preview only until an approved server/provider signing flow exists, preventing fabricated completed contracts.
- Printed-contract uploads and paginated records use the official Aho /store/contracts bearer endpoints, with multipart file uploads and client byte/10 MiB checks; never supply signing evidence or fabricate approval, and retain legacy Cloud storage only for authorized migration of old files.
- Catalog categories use /store/categories with stable IDs and product categoryId; do not write profile category-name arrays, because that bypasses the server category ownership model.
- The printable contract lives at public/contracts/aho-merchant-contract.pdf so the bundled app and the hosted site serve the same file; native opens it from the hosted origin.
- Merchant API calls use credentials "omit" and authenticate only with the Bearer header; the Aho API does not send Allow-Credentials, so cookie mode makes WebView block responses.

- Android FileProvider exposes only cache/shared/ and release builds set debuggable false explicitly; this keeps production packages from exposing storage roots or debug access.
- Isolation probes use GET only to avoid changing merchant data.
