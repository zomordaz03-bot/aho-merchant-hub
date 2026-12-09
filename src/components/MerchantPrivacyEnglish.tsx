import { APP_CONFIG } from "@/config/app";
import { PageHeader } from "./PageHeader";

/** English text of the official merchant policy, last updated 11 November 2026. */
export function MerchantPrivacyEnglish() {
  return <div className="flex h-dvh flex-col" lang="en" dir="ltr">
    <PageHeader title="Privacy policy" back />
    <article className="safe-bottom mx-auto w-full max-w-2xl space-y-4 overflow-y-auto p-5 leading-8 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-bold">
      <p className="text-sm text-muted-foreground">Last updated: 11 November 2026</p>
      <p>AHO merchant app ("the App") is a merchant application operated by AHO ("we", "us"). It lets registered merchants manage their store, products and orders on our delivery platform. This policy explains what data we collect, why, and the choices you have.</p>
      <h2>Information we collect</h2>
      <ul className="list-disc space-y-2 ps-5">
        <li>Account information: name, phone number, store name and details you provide when your merchant account is created or updated.</li>
        <li>Store and order data: products, prices, images, orders and related customer details (such as name, delivery address and phone number) needed to fulfil orders.</li>
        <li>Device information: device type, operating system version, app version and a push-notification token so we can send you order alerts.</li>
        <li>Camera and photos: used only when you choose to scan a barcode or add a product photo. We do not access your camera or photo library otherwise.</li>
        <li>Diagnostics: crash logs and basic usage data to keep the App stable.</li>
      </ul>
      <h2>How we use information</h2>
      <ul className="list-disc space-y-2 ps-5"><li>To let you sign in and manage your store, products and orders.</li><li>To send you notifications about new orders and important account updates.</li><li>To provide support, prevent fraud and keep the App secure.</li><li>To comply with legal and accounting obligations.</li></ul>
      <p>We do not sell your personal data and we do not use it for third-party advertising.</p>
      <h2>Sharing</h2>
      <p>We share data only with: (a) service providers that run the App for us, such as hosting and push-notification services (Google Firebase Cloud Messaging, Apple Push Notification service); (b) customers and delivery partners, only the information needed to complete an order; and (c) authorities, when required by law.</p>
      <h2>Storage and security</h2>
      <p>Data is transmitted over encrypted connections. The portal uses secure HttpOnly session cookies and checks session validity on the server. Notification tokens are linked to a merchant session and removed on logout or account deletion.</p>
      <h2>Your rights and account deletion</h2>
      <p>Request deletion at <a className="break-all text-primary underline" href={`${APP_CONFIG.website}/delete-account`}>www.aho-eg.com/delete-account</a> by selecting Merchant and verifying a code sent to your registered email, or contact support for ownership verification. You may cancel before confirming the code. Deletion is processed within 30 days after verification and resolution of active orders and obligations. Owner details, store details, products and their images, sessions and push tokens are deleted. Orders and invoices retain an anonymous store reference for up to two years from the record date. Contact {APP_CONFIG.supportEmail}.</p>
      <h2>Children</h2><p>The App is for business users aged 18 or older. We do not knowingly collect data from children.</p>
      <h2>Changes</h2><p>We may update this policy and will post the new date above. Continued use means you accept the update.</p>
      <h2>Contact</h2><p>AHO · <a className="text-primary underline" href={`mailto:${APP_CONFIG.supportEmail}`}>{APP_CONFIG.supportEmail}</a></p>
    </article>
  </div>;
}