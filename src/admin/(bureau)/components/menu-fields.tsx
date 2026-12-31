import { ArrowUpIcon, PlusIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Thumbnail } from "../../components/thumbnail";
import type { CategoryOf } from "../../lib/courses";
import { coursesOf } from "../../lib/courses";
import type { Problems } from "../../lib/draft";
import type { DraftSlot } from "../../lib/menu-draft";
import {
  isChoice,
  newSlot,
  quantityOf,
  surchargeOf,
  withItems,
} from "../../lib/menu-draft";
import { MAX_SLOTS } from "../../lib/model";
import { ItemPicker } from "./item-picker";

const KINDS = {
  COLLECTION: "Au choix dans toute la collection",
  DISH: null,
  STOCK: "Seulement dans les menus",
};

function SlotFields({
  choose,
  name,
  onChange,
  onPick,
  onRemove,
  onUp,
  problem,
  slot,
}: {
  choose: string;
  /** « Entrée », « Plat »… */
  name: string;
  onChange: (slot: DraftSlot) => void;
  onPick: () => void;
  onRemove: () => void;
  /** Null for the first step. */
  onUp: (() => void) | null;
  problem: string | undefined;
  slot: DraftSlot;
}) {
  const choice = isChoice(slot);
  const { items } = slot;
  return (
    <li className="flex flex-col overflow-clip rounded-lg border">
      <div className="flex items-center gap-1 border-b bg-muted/60 py-1 pr-1 pl-3">
        <span className="flex-1 font-medium">{name}</span>
        {onUp ? (
          <Button
            aria-label={`Monter : ${name}`}
            onClick={onUp}
            size="icon"
            variant="ghost"
          >
            <ArrowUpIcon />
          </Button>
        ) : null}
        <Button
          aria-label={`Supprimer : ${name}`}
          onClick={onRemove}
          size="icon"
          variant="ghost"
        >
          <XIcon />
        </Button>
      </div>
      <div className="flex flex-col gap-2 p-3">
        {items.length > 0 ? (
          <div className="flex items-center gap-2 whitespace-nowrap text-muted-foreground">
            {choice ? "Au choix :" : "Toujours servi :"}
            <Input
              aria-invalid={
                Boolean(problem) && quantityOf(slot.quantity) === null
              }
              aria-label={`Quantité : ${name}`}
              className="w-12 px-1 text-center text-foreground tabular-nums"
              inputMode="numeric"
              maxLength={3}
              onChange={({ target }) =>
                onChange({ ...slot, quantity: target.value })
              }
              value={slot.quantity}
            />
            {items.length > 1 ? `parmi ${items.length}` : null}
            {choice ? (
              <span className="ml-auto pr-11 text-sm">Supplément</span>
            ) : null}
          </div>
        ) : null}
        <ul className="divide-y">
          {items.map((item) => (
            <li className="flex items-center gap-2 py-1" key={item.id}>
              <Thumbnail photo={item.photo} />
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="break-words">{item.name}</span>
                {KINDS[item.kind] ? (
                  <span className="text-sm text-muted-foreground">
                    {KINDS[item.kind]}
                  </span>
                ) : null}
                {item.online ? null : (
                  <Badge variant="outline">Brouillon</Badge>
                )}
              </span>
              {choice ? (
                <Input
                  aria-invalid={
                    Boolean(problem) && surchargeOf(item.surcharge) === null
                  }
                  aria-label={`Supplément pour ${item.name}, ${name}`}
                  className="w-24 shrink-0 text-right tabular-nums"
                  inputMode="decimal"
                  onChange={({ target }) =>
                    onChange({
                      ...slot,
                      items: items.map((one) =>
                        one.id === item.id
                          ? { ...one, surcharge: target.value }
                          : one
                      ),
                    })
                  }
                  placeholder="+ 0,00"
                  value={item.surcharge}
                />
              ) : null}
              <Button
                aria-label={`Enlever ${item.name}, ${name}`}
                onClick={() =>
                  onChange({
                    ...slot,
                    items: items.filter(({ id }) => id !== item.id),
                  })
                }
                size="icon"
                variant="ghost"
              >
                <XIcon />
              </Button>
            </li>
          ))}
        </ul>
        {problem ? <p className="text-sm text-destructive">{problem}</p> : null}
        <Button
          aria-label={`${choose} : ${name}`}
          className="self-start"
          onClick={onPick}
          variant="outline"
        >
          <PlusIcon data-icon="inline-start" />
          {choose}
        </Button>
      </div>
    </li>
  );
}

/** What a set menu is made of: one step for the starter, one for the dish… */
export function MenuFields({
  categoryOf,
  legend,
  name,
  onChange,
  problems,
  slots,
}: {
  categoryOf: CategoryOf;
  legend: string;
  /** What the problem of a menu without any step is filed under. */
  name: string;
  onChange: (slots: DraftSlot[]) => void;
  problems: Problems;
  slots: DraftSlot[];
}) {
  const [picking, setPicking] = useState(false);
  /** Kept while the dialog fades out, so that it does not empty itself first. */
  const [picked, setPicked] = useState<DraftSlot | null>(null);
  const courses = coursesOf(slots, categoryOf);
  const replace = (slot: DraftSlot) =>
    onChange(slots.map((one) => (one.key === slot.key ? slot : one)));

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 font-medium">{legend}</legend>
      <p className="text-sm text-muted-foreground">
        Un plat seul est toujours servi. S’il y en a plusieurs, le client
        choisit, et un supplément s’ajoute au prix du menu.
      </p>
      <ol className="flex flex-col gap-3">
        {slots.map((slot, index) => (
          <SlotFields
            choose={courses[index]?.choose ?? ""}
            key={slot.key}
            name={courses[index]?.name ?? ""}
            onChange={replace}
            onPick={() => {
              setPicked(slot);
              setPicking(true);
            }}
            onRemove={() => onChange(slots.filter((one) => one !== slot))}
            onUp={
              index > 0
                ? () => {
                    const others = slots.filter((one) => one !== slot);
                    onChange(others.toSpliced(index - 1, 0, slot));
                  }
                : null
            }
            problem={problems[`slot:${slot.key}`]}
            slot={slot}
          />
        ))}
      </ol>
      {problems[`steps:${name}`] ? (
        <p className="text-sm text-destructive">{problems[`steps:${name}`]}</p>
      ) : null}
      {slots.length < MAX_SLOTS ? (
        <Button
          className="self-start"
          onClick={() => onChange([...slots, newSlot()])}
          variant="ghost"
        >
          <PlusIcon data-icon="inline-start" />
          Ajouter une partie
        </Button>
      ) : null}
      <ItemPicker
        onOpenChange={setPicking}
        onPick={(items) => {
          if (picked) {
            replace(withItems(picked, items));
          }
          setPicking(false);
        }}
        open={picking}
        slot={picked}
        title={
          courses[slots.findIndex(({ key }) => key === picked?.key)]?.choose ??
          ""
        }
      />
    </fieldset>
  );
}
