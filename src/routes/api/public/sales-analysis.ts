import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/sales-analysis")({
  server: { handlers: { POST: async ({ request }) => {
    const { handleSalesAnalysis } = await import("@/lib/sales-analysis.server");
    return handleSalesAnalysis(request, process.env["LOVABLE_API_KEY"]);
  } } },
});