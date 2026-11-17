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

- Mobile shell: Capacitor loads the official merchant dashboard as the top-level WebView; derive its URL from src/config/app.ts and allow only the official portal hosts so portal login stays inside the app without a second app session.
- Developer repository handoffs export a standalone Capacitor portal shell with pinned native dependencies and a fallback-page preparation script; exclude legacy web/server features, secrets and build output so mobile developers do not need the unrelated web runtime.
- Android portal shell adds native back/home/reload controls and injects a host-scoped menu-fitting asset after navigation; this corrects clipped official RTL menus without replacing portal sessions or mutating merchant data.
- Handle main-document connection/HTTP failures with a native retry overlay and loading indicator; retry only official HTTPS portal URLs and never bypass certificate errors.
- Native plugins are dynamically imported inside handlers/effects so SSR and the browser preview never crash.
- The web entry redirects to the official portal; legacy native screens remain available by their existing URLs but are not part of the portal shell, so their AI and notification hooks do not run in that shell.
- Sales analysis verifies the existing merchant bearer via the shared store-orders endpoint server-side, aggregates only selected non-personal data, and streams Lovable AI Responses; this avoids a second login and prevents client-supplied order data from becoming authoritative.
- Gateway provider-access blocks are persisted server-side and must be cleared only after access is restored; this prevents replay across process restarts.
- New-order push registration requires explicit merchant opt-in and native Firebase readiness; keep the readiness flag off until the mobile shell contains Firebase configuration to prevent native crashes.
- Firebase client configuration lives in android/app/google-services.json and native-config/ios/GoogleService-Info.plist; keep legacy pushEnabled off until portal-session token registration and native opt-in are implemented, because client configuration alone does not wire the official portal to push.
- New-order alerts are hybrid: in-app polling of /store/orders (src/lib/order-watch.ts) works without Firebase; native FCM push is layered on only when pushEnabled — so merchants get alerts before Firebase is ready.
