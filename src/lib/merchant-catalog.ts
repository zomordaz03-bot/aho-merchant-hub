import { storeApi } from "./api";
import { addCategory } from "./categories";
import { categorySchema, type StoreCategory } from "./category-records";

export async function createStoreCategory(categories: readonly StoreCategory[], name: string) {
  const clean = addCategory(categories.map((c) => c.name), name).at(-1);
  if (!clean) throw new Error("اكتب اسم القسم.");
  const result = await storeApi<unknown>("/store/categories", { method: "POST", body: JSON.stringify({ name: clean }) });
  return categorySchema.parse(result);
}
export function productCategory(categories: readonly StoreCategory[], id: string) {
  if (!id) return { categoryId: null, category: "" };
  const selected = categories.find((category) => category.id === id && category.isActive);
  if (!selected) throw new Error("اختار قسم متاح من قائمة الأقسام.");
  return { categoryId: selected.id, category: selected.name };
}