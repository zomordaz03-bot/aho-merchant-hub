/** Store categories: saved list from the profile plus any category already used by a product. */
export function normalizeCategory(name: string): string { return name.trim().replace(/\s+/g, " "); }
export function mergeCategories(saved: readonly string[] | undefined, products: readonly { category?: string | undefined }[]): string[] {
  const out: string[] = [];
  for (const raw of [...(saved ?? []), ...products.map((p) => p.category ?? "")]) {
    const name = normalizeCategory(raw);
    if (name && !out.some((c) => c.toLowerCase() === name.toLowerCase())) out.push(name);
  }
  return out;
}
export function addCategory(list: readonly string[], name: string): string[] {
  const clean = normalizeCategory(name);
  if (clean.length < 2 || clean.length > 40) throw new Error("اسم القسم لازم يكون من ٢ لـ ٤٠ حرف.");
  if (list.some((c) => c.toLowerCase() === clean.toLowerCase())) throw new Error("القسم ده موجود بالفعل.");
  return [...list, clean];
}
export function groupByCategory<T extends { category?: string | undefined }>(categories: readonly string[], products: readonly T[]): { name: string; items: T[] }[] {
  const groups = categories.map((name) => ({ name, items: products.filter((p) => normalizeCategory(p.category ?? "").toLowerCase() === name.toLowerCase()) }));
  const rest = products.filter((p) => !normalizeCategory(p.category ?? ""));
  return rest.length ? [...groups, { name: "", items: rest }] : groups;
}
