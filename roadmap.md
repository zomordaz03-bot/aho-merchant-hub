# Roadmap
- [ ] Add authenticated AI sales analysis with date and order selection, trends, and practical recommendations.
- [ ] Enable Firebase new-order notifications and merchant notification controls; requires Firebase connection and native configuration for mobile builds.
- [x] Inspect the official deletion page: it currently accepts customer and driver accounts only.
- [x] Prepare an Arabic backend requirements handoff covering portal sessions, push notifications, and merchant account deletion.
- [x] Backend owner enabled merchant role on `/api/public/account-deletion` (or provide a merchant-only deletion endpoint), document email/phone verification and confirmation semantics, and enable merchant CORS. The current form and server flow support customer/rider only.
- [x] Connect settings to its verified merchant deletion flow with explicit consent and a visible server response.
- [ ] After integration, validate success, failure, and cancellation without submitting a real deletion request.
- [x] Native merchant sign-in, forgot password and store sign-up wired to the shared server.
- [ ] Backend: session handoff so the in-app store dashboard opens already signed in (see aho-merchant-auth-backend.md).
