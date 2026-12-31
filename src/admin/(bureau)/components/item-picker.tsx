import { SearchIcon } from "lucide-react";
import { Suspense, use, useRef, useState, useTransition } from "react";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../../../components/ui/input-group";
import { RefusalAlert } from "../../components/refusal-alert";
import { Thumbnail } from "../../components/thumbnail";
import { Checkbox } from "../../components/ui/checkbox";
import type { DraftSlot } from "../../lib/menu-draft";
import type { FoundItems, MenuItem } from "../../lib/model";
import { MAX_ITEMS, MAX_NAME } from "../../lib/model";
import type { Reply } from "../../lib/send";
import { findItems } from "../../lib/send";

/** Long enough to type a word before asking Rechop. */
const PAUSE = 250;

const ItemList = ({
  items,
  onToggle,
  picked,
}: {
  items: MenuItem[];
  onToggle: (item: MenuItem) => void;
  picked: MenuItem[];
}) => (
  <ul className="divide-y">
    {items.map((item) => (
      <li key={item.id}>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 px-1 py-2">
          <Checkbox
            checked={picked.some(({ id }) => id === item.id)}
            onCheckedChange={() => onToggle(item)}
          />
          <Thumbnail photo={item.photo} />
          <span className="min-w-0 flex-1 break-words">{item.name}</span>
          {item.online ? null : <Badge variant="outline">Brouillon</Badge>}
          {item.kind === "STOCK" ? (
            <Badge variant="outline">Menus seulement</Badge>
          ) : null}
        </label>
      </li>
    ))}
  </ul>
);

function Found({
  finding,
  ...list
}: Omit<Parameters<typeof ItemList>[0], "items"> & {
  finding: Promise<Reply<FoundItems>>;
}) {
  const { refusal, value } = use(finding);
  if (!value) {
    return <RefusalAlert onReload={() => undefined} refusal={refusal} />;
  }
  if (value.items.length === 0) {
    return (
      <p className="py-6 text-center text-muted-foreground">
        Aucun plat à ce nom. Un plat retiré de la carte ne va pas dans un menu.
      </p>
    );
  }
  return (
    <>
      <ItemList items={value.items} {...list} />
      {value.more ? (
        <p className="py-2 text-sm text-muted-foreground">
          Précisez le nom pour voir les autres.
        </p>
      ) : null}
    </>
  );
}

function PickerForm({
  onPick,
  slot,
}: {
  onPick: (items: MenuItem[]) => void;
  slot: DraftSlot;
}) {
  const [picked, setPicked] = useState<MenuItem[]>(slot.items);
  const [finding, setFinding] = useState<Promise<Reply<FoundItems>> | null>(
    null
  );
  const [searching, startSearch] = useTransition();
  const waiting = useRef<Timer>(undefined);

  const search = (typed: string) => {
    clearTimeout(waiting.current);
    const name = typed.trim();
    waiting.current = setTimeout(
      () =>
        // The last list stays until the next one is there.
        startSearch(() => setFinding(name ? findItems(name) : null)),
      PAUSE
    );
  };
  const toggle = (item: MenuItem) =>
    setPicked((before) =>
      before.some(({ id }) => id === item.id)
        ? before.filter(({ id }) => id !== item.id)
        : [...before, item]
    );
  const tooMany = picked.length > MAX_ITEMS;

  return (
    <>
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          aria-label="Chercher un plat à ajouter"
          autoFocus
          maxLength={MAX_NAME}
          onChange={({ target }) => search(target.value)}
          placeholder="Naan, biryani agneau…"
          type="search"
        />
      </InputGroup>
      <div
        aria-busy={searching}
        className="h-72 overflow-y-auto overscroll-contain"
      >
        {finding ? (
          <Suspense
            fallback={
              <p className="py-6 text-center text-muted-foreground">
                Recherche…
              </p>
            }
          >
            <Found finding={finding} onToggle={toggle} picked={picked} />
          </Suspense>
        ) : (
          <ItemList items={picked} onToggle={toggle} picked={picked} />
        )}
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Annuler</DialogClose>
        <Button disabled={tooMany} onClick={() => onPick(picked)}>
          {tooMany
            ? `${MAX_ITEMS} plats au maximum`
            : `Valider (${picked.length})`}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Picks what a step of a set menu offers, among the whole menu. */
export const ItemPicker = ({
  name,
  onOpenChange,
  onPick,
  open,
  slot,
}: {
  /** « Entrée », « Plat »… */
  name: string;
  onOpenChange: (open: boolean) => void;
  onPick: (items: MenuItem[]) => void;
  open: boolean;
  /** Null until the first time it opens. */
  slot: DraftSlot | null;
}) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogContent className="sm:max-w-md" showCloseButton={false}>
      <DialogHeader>
        <DialogTitle>{name}</DialogTitle>
        <DialogDescription>
          Cherchez un plat par son nom, puis cochez-le. S’il y en a plusieurs,
          le client choisit.
        </DialogDescription>
      </DialogHeader>
      {slot ? <PickerForm onPick={onPick} slot={slot} /> : null}
    </DialogContent>
  </Dialog>
);
