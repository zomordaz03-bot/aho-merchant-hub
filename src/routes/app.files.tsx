import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/app/files")({
  component: () => <Navigate to="/app/contract" replace />,
});