import type { MenuCategoryView } from "@/api/modules/menu/model";

export function collectSignatures(categories: MenuCategoryView[]) {
  const signatures: MenuCategoryView["sections"][number]["items"] = [];
  for (const category of categories) {
    for (const section of category.sections) {
      for (const item of section.items) {
        if (item.featured) {
          signatures.push(item);
        }
        if (signatures.length === 3) {
          return signatures;
        }
      }
    }
  }
  return signatures;
}
