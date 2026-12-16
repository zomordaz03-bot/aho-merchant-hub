import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { verifyMerchant } from "./contract-upload.server";
import { computeGoogleRoute, type ComputedRoute } from "./maps-routes.server";

const coord = z.object({
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
}).refine((p) => !(p.lat === 0 && p.lng === 0), "Invalid coordinate");

const inputSchema = z.object({
  token: z.string().min(20).max(4096),
  origin: coord,
  destination: coord,
});

/** Authenticated server function: verifies merchant session, then computes driving route via Google Routes API v2. */
export const computeMerchantRoute = createServerFn({ method: "POST" })
  .validator((d: unknown) => inputSchema.parse(d))
  .handler(async ({ data }): Promise<({ ok: true } & ComputedRoute) | { ok: false; message: string }> => {
    try {
      await verifyMerchant(data.token);
      const route = await computeGoogleRoute(data.origin, data.destination);
      return { ok: true, ...route };
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : "تعذر حساب المسار الآن." };
    }
  });