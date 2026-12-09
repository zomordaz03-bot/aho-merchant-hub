import { z } from "zod";

export const categorySchema = z.object({
  id: z.string().min(1), name: z.string().trim().min(1),
  sortOrder: z.number().finite(), isActive: z.boolean(),
});
export type StoreCategory = z.infer<typeof categorySchema>;
export function parseStoreCategories(input: unknown): StoreCategory[] {
  const result = z.array(categorySchema).safeParse(input);
  if (!result.success) throw new Error("رد الأقسام غير صالح. حاول تاني.");
  return result.data.sort((a, b) => a.sortOrder - b.sortOrder);
}