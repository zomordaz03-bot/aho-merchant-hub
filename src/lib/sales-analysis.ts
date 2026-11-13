import { z } from "zod";
import type { Order } from "./api";

export const analysisSchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["all", "delivered", "cancelled"]),
  orderIds: z.array(z.string().max(100)).max(10000),
  fields: z.array(z.enum(["sales", "products", "timing", "statuses"])).min(1),
}).refine((v) => Number.isFinite(Date.parse(v.from)) && Number.isFinite(Date.parse(v.to)) && v.from <= v.to, "اختار فترة صحيحة.");
export type AnalysisSelection = z.infer<typeof analysisSchema>;
export const cairoDate = (date: string) => {
  const parts = new Intl.DateTimeFormat("en", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(date));
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
};
export function eligibleOrders(orders: Order[], selection: Pick<AnalysisSelection, "from" | "to" | "status">) {
  return orders.filter((o) => Number.isFinite(Date.parse(o.createdAt)) && cairoDate(o.createdAt) >= selection.from && cairoDate(o.createdAt) <= selection.to && (selection.status === "all" || o.status === selection.status));
}
export function summarizeOrders(orders: Order[], selection: AnalysisSelection) {
  const selected = new Set(selection.orderIds);
  const rows = eligibleOrders(orders, selection).filter((o) => selected.has(o._id));
  const delivered = rows.filter((o) => o.status === "delivered");
  const revenue = delivered.reduce((sum, o) => sum + o.total, 0) / 100;
  const daily: Record<string, { orders: number; revenueEgp: number }> = {};
  const products: Record<string, number> = {};
  const statuses: Record<string, number> = {};
  const hours: Record<string, number> = {};
  for (const o of rows) {
    const day = cairoDate(o.createdAt);
    daily[day] ??= { orders: 0, revenueEgp: 0 };
    daily[day].orders++;
    if (o.status === "delivered") daily[day].revenueEgp += o.total / 100;
    statuses[o.status] = (statuses[o.status] ?? 0) + 1;
    const hour = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", hourCycle: "h23" }).format(new Date(o.createdAt));
    hours[hour] = (hours[hour] ?? 0) + 1;
    if (o.status === "delivered") for (const item of o.items ?? []) products[item.name] = (products[item.name] ?? 0) + item.quantity;
  }
  return {
    period: { from: selection.from, to: selection.to, timezone: "Africa/Cairo" },
    selectedOrderCount: rows.length,
    ...(selection.fields.includes("sales") ? { deliveredOrders: delivered.length, revenueEgp: revenue, averageDeliveredOrderEgp: delivered.length ? revenue / delivered.length : 0, daily } : {}),
    ...(selection.fields.includes("products") ? { topDeliveredProducts: Object.entries(products).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([name, quantity]) => ({ name, quantity })) } : {}),
    ...(selection.fields.includes("statuses") ? { statuses } : {}),
    ...(selection.fields.includes("timing") ? { ordersByCairoHour: hours } : {}),
  };
}