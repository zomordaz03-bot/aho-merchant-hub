import { createFileRoute, redirect } from "@tanstack/react-router";

// Legacy screen: the website login can't keep a session inside the app frame,
// so always use the app's own login screen.
export const Route = createFileRoute("/app/login-portal")({
  beforeLoad: () => { throw redirect({ to: "/login" }); },
});
