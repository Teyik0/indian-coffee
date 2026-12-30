import type { DishRow } from "./model";

/** Set menus have no category in Rechop: the address of the page names them so. */
export const MENUS = "menus";

/** Without a group, the whole menu: every dish, and no set menu. */
export const isIn = (dish: DishRow, group: string | null) =>
  dish.isMenu ? group === MENUS : group === null || dish.categoryId === group;

export type Filter = "ARCHIVED" | "DRAFT" | "EVERY" | "PUBLISHED";

const ACCENTS = /\p{M}/gu;
const plain = (text: string) =>
  text.normalize("NFD").replaceAll(ACCENTS, "").toLowerCase();

/** What the table shows. A dish taken off the menu only shows when asked for. */
export function dishesIn(
  dishes: DishRow[],
  {
    filter,
    group,
    search,
  }: { filter: Filter; group: string | null; search: string }
): DishRow[] {
  const wanted = plain(search.trim());
  return dishes.filter(
    (dish) =>
      isIn(dish, group) &&
      (filter === "EVERY"
        ? dish.status !== "ARCHIVED"
        : dish.status === filter) &&
      plain(dish.name).includes(wanted)
  );
}
