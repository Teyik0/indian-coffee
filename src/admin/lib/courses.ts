import type { DraftSlot } from "./menu-draft";
import type { Office } from "./model";

/**
 * What the steps of a set menu are called. Rechop gives them no name: it comes
 * from the category of the dishes they hold.
 */

const COURSES = ["Entrée", "Plat", "Dessert", "Boisson"] as const;
type Course = (typeof COURSES)[number];

/** What the button that fills a step says. */
const CHOOSE: Record<Course, string> = {
  Boisson: "Choisir les boissons",
  Dessert: "Choisir les desserts",
  Entrée: "Choisir les entrées",
  Plat: "Choisir les plats",
};

export interface NamedStep {
  /** « Choisir les desserts ». */
  choose: string;
  /** « Dessert », or « Plat 2 » for the second one. */
  name: string;
}

/** The category of each dish, by its id. */
export type CategoryOf = ReadonlyMap<string, string>;

export function categoriesByDish({ categories, dishes }: Office): CategoryOf {
  const names = new Map(categories.map(({ id, name }) => [id, name]));
  return new Map(
    dishes.flatMap(({ categoryId, id }) => {
      const name = names.get(categoryId ?? "");
      return name ? [[id, name] as const] : [];
    })
  );
}

const STARTER = /^entr[ée]e/iu;
const DESSERT = /^dessert/iu;
const DRINK = /^(?:boisson|vin)/iu;

function courseIn(category: string): Course {
  if (STARTER.test(category)) {
    return "Entrée";
  }
  if (DESSERT.test(category)) {
    return "Dessert";
  }
  return DRINK.test(category) ? "Boisson" : "Plat";
}

/** The course most of its dishes belong to. Null when none has a category. */
function courseOf({ items }: DraftSlot, categoryOf: CategoryOf): Course | null {
  const found = items.flatMap(({ dishId }) => {
    const category = categoryOf.get(dishId ?? "");
    return category ? [courseIn(category)] : [];
  });
  const count = (course: Course) =>
    found.filter((one) => one === course).length;
  return found.toSorted((a, b) => count(b) - count(a))[0] ?? null;
}

/** An unknown course follows the last one, and a meal may have no starter. */
function courseAfter(previous: Course | undefined, isEmpty: boolean): Course {
  if (!previous) {
    return isEmpty ? "Entrée" : "Plat";
  }
  return COURSES[COURSES.indexOf(previous) + 1] ?? previous;
}

/** One name per step, in the same order. */
export function coursesOf(
  slots: DraftSlot[],
  categoryOf: CategoryOf
): NamedStep[] {
  const courses: Course[] = [];
  return slots.map((slot) => {
    const course =
      courseOf(slot, categoryOf) ??
      courseAfter(courses.at(-1), slot.items.length === 0);
    courses.push(course);
    const rank = courses.filter((one) => one === course).length;
    return {
      choose: CHOOSE[course],
      name: rank > 1 ? `${course} ${rank}` : course,
    };
  });
}
