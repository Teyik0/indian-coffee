import { useId } from "react";
import { ALLERGEN_ICONS, ChiliIcon } from "../../../components/tag-icons";
import type { Tag } from "../../../lib/tags";
import { ALLERGENS, allergens, CHECKED, SPICY } from "../../../lib/tags";
import { Checkbox } from "../../components/ui/checkbox";
import { Label } from "../../components/ui/label";
import { Switch } from "../../components/ui/switch";
import type { TagIds } from "../../lib/model";

/** How spicy a dish is and what it holds, for the customers who cannot eat it. */
export function TagFields({
  known,
  onChange,
  tags,
}: {
  /** What Rechop has a collection for: the rest cannot be saved. */
  known: TagIds;
  onChange: (tags: Tag[]) => void;
  tags: Tag[];
}) {
  const id = useId();
  const toggle = (tag: Tag, on: boolean) =>
    onChange(on ? [...tags, tag] : tags.filter((one) => one !== tag));
  const checked = tags.includes(CHECKED);

  return (
    <fieldset className="flex flex-col gap-4 rounded-lg border p-4">
      <legend className="px-1 font-medium">Piment et allergènes</legend>
      <div className="flex items-center justify-between gap-4">
        <Label className="flex items-center gap-2" htmlFor={`${id}-spicy`}>
          <ChiliIcon className="size-4 text-primary" />
          Plat pimenté
        </Label>
        <Switch
          checked={tags.includes(SPICY)}
          disabled={!known[SPICY]}
          id={`${id}-spicy`}
          onCheckedChange={(on) => toggle(SPICY, on)}
        />
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="grid gap-1">
          <Label htmlFor={`${id}-checked`}>Allergènes vérifiés</Label>
          <p className="text-sm text-muted-foreground" id={`${id}-hint`}>
            {checked
              ? "Cochez tout ce que le plat peut contenir, quel que soit le choix du client."
              : "Tant que ce n’est pas vérifié, le site n’affiche aucun allergène pour ce plat."}
          </p>
        </div>
        <Switch
          aria-describedby={`${id}-hint`}
          checked={checked}
          disabled={!known[CHECKED]}
          id={`${id}-checked`}
          onCheckedChange={(on) => toggle(CHECKED, on)}
        />
      </div>
      {checked ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-1 border-t pt-3">
          {allergens.map((allergen) => {
            const Icon = ALLERGEN_ICONS[allergen];
            return (
              <li key={allergen}>
                <Label
                  className="flex min-h-9 cursor-pointer items-center gap-2 font-normal has-data-disabled:opacity-50"
                  htmlFor={`${id}-${allergen}`}
                >
                  <Checkbox
                    checked={tags.includes(allergen)}
                    disabled={!known[allergen]}
                    id={`${id}-${allergen}`}
                    onCheckedChange={(on) => toggle(allergen, on)}
                  />
                  <Icon aria-hidden className="size-4 text-muted-foreground" />
                  <span className="first-letter:uppercase">
                    {ALLERGENS[allergen]}
                  </span>
                </Label>
              </li>
            );
          })}
        </ul>
      ) : null}
    </fieldset>
  );
}
