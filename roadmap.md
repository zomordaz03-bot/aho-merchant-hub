# Roadmap
- [x] Inspect the official deletion page: it currently accepts customer and driver accounts only.
- [x] Prepare an Arabic backend requirements handoff covering portal sessions, push notifications, and merchant account deletion.
- [ ] Backend owner must enable merchant role on `/api/public/account-deletion` (or provide a merchant-only deletion endpoint), document email/phone verification and confirmation semantics, and enable merchant CORS. The current form and server flow support customer/rider only.
- [ ] Once backend support exists, connect settings to its verified merchant deletion flow with explicit consent and a visible server response.
- [ ] After integration, validate success, failure, and cancellation without submitting a real deletion request.
- [x] Native merchant sign-in, forgot password and store sign-up wired to the shared server.
- [ ] Backend: session handoff so the in-app store dashboard opens already signed in (see aho-merchant-auth-backend.md).
