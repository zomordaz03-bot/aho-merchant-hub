import { createFileRoute, redirect } from "@tanstack/react-router";

// Onboarding was removed: the app opens directly at sign-in. Keep the old path as a redirect.
export const Route = createFileRoute("/onboarding")({
  beforeLoad: () => { throw redirect({ to: "/login", replace: true }); },
});
