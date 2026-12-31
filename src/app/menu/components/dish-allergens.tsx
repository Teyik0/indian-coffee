import { ALLERGEN_ICONS } from "../../../components/tag-icons";
import type { Dish } from "../../../lib/api";
import { ALLERGENS } from "../../../lib/tags";

/** Nothing for a dish nobody checked yet: the note under the menu says to ask. */
export function DishAllergens({
  dish: { allergens, choices },
}: {
  dish: Dish;
}) {
  if (allergens === null) {
    return null;
  }
  if (allergens.length === 0) {
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        Aucun allergène déclaré
      </p>
    );
  }
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <p className="text-muted-foreground">
        {choices.length > 1 ? "Peut contenir, selon le choix :" : "Contient :"}
      </p>
      <ul className="contents">
        {allergens.map((allergen) => {
          const Icon = ALLERGEN_ICONS[allergen];
          return (
            <li className="inline-flex items-center gap-1" key={allergen}>
              <Icon aria-hidden className="size-4 shrink-0 text-primary" />
              {ALLERGENS[allergen]}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
