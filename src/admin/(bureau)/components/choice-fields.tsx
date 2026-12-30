import { PlusIcon, XIcon } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Field } from "../../components/field";
import type { AddedChoice, DishDraft, Problems } from "../../lib/draft";
import type { DishSheet } from "../../lib/model";
import { MAX_NAME } from "../../lib/model";

const PRICE_CLASS = "w-24 shrink-0 text-right tabular-nums";

const Problem = ({ children }: { children: string | undefined }) =>
  children ? <p className="text-sm text-destructive">{children}</p> : null;

const RemoveButton = ({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) => (
  <Button aria-label={label} onClick={onClick} size="icon" variant="ghost">
    <XIcon />
  </Button>
);

/** A new choice: one name per attribute, such as « Rouge » and « 25 cl ». */
const AddedFields = ({
  attributes,
  choice,
  onChange,
  onRemove,
  problems,
}: {
  attributes: string[];
  choice: AddedChoice;
  onChange: (choice: AddedChoice) => void;
  onRemove: () => void;
  problems: Problems;
}) => (
  <li className="flex flex-col gap-1 border-t py-2">
    <div className="flex items-center gap-2">
      <div className="flex flex-1 gap-2">
        {attributes.map((attribute, index) => (
          <Input
            aria-invalid={Boolean(problems[`values:${choice.key}`])}
            aria-label={`${attribute || "Nom"} du nouveau choix`}
            key={attribute}
            maxLength={MAX_NAME}
            onChange={({ target }) =>
              onChange({
                ...choice,
                values: choice.values.with(index, target.value),
              })
            }
            placeholder={attribute || "Nom"}
            value={choice.values[index]}
          />
        ))}
      </div>
      <Input
        aria-invalid={Boolean(problems[`price:${choice.key}`])}
        aria-label="Prix du nouveau choix"
        className={PRICE_CLASS}
        inputMode="decimal"
        onChange={({ target }) => onChange({ ...choice, price: target.value })}
        placeholder="12,90"
        value={choice.price}
      />
      <RemoveButton label="Enlever ce nouveau choix" onClick={onRemove} />
    </div>
    <Problem>{problems[`values:${choice.key}`]}</Problem>
    <Problem>{problems[`price:${choice.key}`]}</Problem>
  </li>
);

export function ChoiceFields({
  dish,
  draft,
  onChange,
  problems,
}: {
  dish: DishSheet;
  draft: DishDraft;
  onChange: (edit: Partial<DishDraft>) => void;
  problems: Problems;
}) {
  const kept = dish.choices.filter(({ id }) => !draft.removed.includes(id));
  const named = dish.attributes.length > 0;
  const becomesNamed = !named && draft.added.length > 0;
  const attributes = named ? dish.attributes : [draft.attribute];

  return (
    <fieldset className="flex flex-col">
      <legend className="mb-1.5 flex w-full justify-between font-medium">
        {kept.length + draft.added.length > 1 ? "Choix et prix" : "Prix"}
        <span className="font-normal text-muted-foreground">TTC, en euros</span>
      </legend>
      {becomesNamed ? (
        <div className="mb-3 rounded-lg bg-muted p-3">
          <Field
            hint="Par exemple : viande, taille ou type."
            label="Ce qui distingue les choix"
            problem={problems.attribute}
          >
            {(field) => (
              <Input
                {...field}
                className="bg-background"
                maxLength={MAX_NAME}
                onChange={({ target }) => onChange({ attribute: target.value })}
                value={draft.attribute}
              />
            )}
          </Field>
        </div>
      ) : null}
      <ul>
        {kept.map(({ id, label }) => (
          <li className="flex flex-col gap-1 border-t py-2" key={id}>
            <div className="flex items-center gap-2">
              {becomesNamed ? (
                <Input
                  aria-invalid={Boolean(problems.current)}
                  aria-label="Nom du choix actuel"
                  className="flex-1"
                  maxLength={MAX_NAME}
                  onChange={({ target }) => onChange({ current: target.value })}
                  placeholder="Nom du choix actuel"
                  value={draft.current}
                />
              ) : (
                <span className="min-w-0 flex-1 break-words">
                  {label || "Prix du plat"}
                </span>
              )}
              <Input
                aria-invalid={Boolean(problems[`price:${id}`])}
                aria-label={label ? `Prix de ${label}` : "Prix du plat"}
                className={PRICE_CLASS}
                inputMode="decimal"
                onChange={({ target }) =>
                  onChange({ prices: { ...draft.prices, [id]: target.value } })
                }
                value={draft.prices[id]}
              />
              {named && !dish.isMenu && kept.length > 1 ? (
                <RemoveButton
                  label={`Supprimer ${label}`}
                  onClick={() => onChange({ removed: [...draft.removed, id] })}
                />
              ) : null}
            </div>
            {becomesNamed ? <Problem>{problems.current}</Problem> : null}
            <Problem>{problems[`price:${id}`]}</Problem>
          </li>
        ))}
        {draft.added.map((choice) => (
          <AddedFields
            attributes={attributes}
            choice={choice}
            key={choice.key}
            onChange={(edited) =>
              onChange({
                added: draft.added.map((one) =>
                  one.key === edited.key ? edited : one
                ),
              })
            }
            onRemove={() =>
              onChange({
                added: draft.added.filter(({ key }) => key !== choice.key),
              })
            }
            problems={problems}
          />
        ))}
      </ul>
      {dish.isMenu ? (
        <p className="border-t pt-2 text-sm text-muted-foreground">
          Les plats d’un menu se composent dans Rechop.
        </p>
      ) : (
        <div className="border-t pt-2">
          <Button
            onClick={() =>
              onChange({
                added: [
                  ...draft.added,
                  {
                    key: crypto.randomUUID(),
                    price: "",
                    values: attributes.map(() => ""),
                  },
                ],
              })
            }
            variant="ghost"
          >
            <PlusIcon data-icon="inline-start" />
            Ajouter un choix
          </Button>
        </div>
      )}
      {draft.removed.length > 0 ? (
        <Button
          className="self-start"
          onClick={() => onChange({ removed: [] })}
          size="sm"
          variant="link"
        >
          Rétablir les choix supprimés
        </Button>
      ) : null}
    </fieldset>
  );
}
