import {
  EllipsisIcon,
  ImageIcon,
  PencilIcon,
  Trash2Icon,
  Undo2Icon,
} from "lucide-react";
import { useOptimistic, useState } from "react";
import { Button } from "../../../components/ui/button";
import { formatPrice } from "../../../lib/format";
import { cn } from "../../../lib/utils";
import { RefusalAlert } from "../../components/refusal-alert";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { Switch } from "../../components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { useAction } from "../../components/use-action";
import type { Category, DishRow, Status } from "../../lib/model";
import { saveStatus } from "../../lib/send";
import { RetireDialog } from "./retire-dialog";

export const STATUS: Record<Status, string> = {
  ARCHIVED: "Retiré",
  DRAFT: "Brouillon",
  PUBLISHED: "En ligne",
};

const DONE: Record<Status, string> = {
  ARCHIVED: "est retiré de la carte.",
  DRAFT: "passe en brouillon et quitte le site.",
  PUBLISHED: "est en ligne.",
};

function priceOf({ priceMax, priceMin }: DishRow) {
  if (priceMin === null || priceMax === null) {
    return "Sans prix";
  }
  return priceMin === priceMax
    ? formatPrice(priceMin)
    : `${formatPrice(priceMin)} – ${formatPrice(priceMax)}`;
}

function DishLine({
  category,
  dish,
  onEdit,
  onSaved,
}: {
  category: string;
  dish: DishRow;
  onEdit: () => void;
  onSaved: (sentence: string) => Promise<void>;
}) {
  const { forget, pending, refusal, run } = useAction();
  const [status, setStatus] = useOptimistic(dish.status);
  const [retiring, setRetiring] = useState(false);
  const online = status === "PUBLISHED";

  const change = (next: Status) =>
    run(
      () => {
        setStatus(next);
        return saveStatus(dish.id, next, dish.version);
      },
      () => onSaved(`${dish.name} ${DONE[next]}`)
    );

  return (
    <>
      <TableRow className="relative">
        <TableCell className="w-full max-w-0 py-2 pl-3 md:w-2/5">
          <div className="flex items-center gap-3">
            {dish.photo ? (
              <img
                alt=""
                className={cn(
                  "size-10 shrink-0 rounded-md object-cover",
                  !online && "opacity-55 grayscale"
                )}
                height={40}
                loading="lazy"
                src={dish.photo}
                width={40}
              />
            ) : (
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground/60">
                <ImageIcon className="size-4" />
              </span>
            )}
            <span className="grid min-w-0">
              <button
                className="truncate text-left font-medium outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
                onClick={onEdit}
                type="button"
              >
                {dish.name}
              </button>
              <span className="truncate text-sm text-muted-foreground tabular-nums md:hidden">
                {priceOf(dish)}
              </span>
            </span>
          </div>
        </TableCell>
        <TableCell className="hidden text-muted-foreground md:table-cell">
          {category}
        </TableCell>
        <TableCell className="hidden text-muted-foreground lg:table-cell">
          {dish.choices > 1 ? `${dish.choices} choix` : "—"}
        </TableCell>
        <TableCell className="hidden pr-8 text-right tabular-nums md:table-cell">
          {priceOf(dish)}
        </TableCell>
        <TableCell>
          <span className="flex items-center gap-2">
            {status === "ARCHIVED" ? null : (
              <Switch
                aria-label={`${dish.name} en ligne`}
                checked={online}
                className="relative z-10 data-checked:bg-leaf"
                disabled={pending}
                onCheckedChange={(checked) =>
                  change(checked ? "PUBLISHED" : "DRAFT")
                }
              />
            )}
            <span
              className={cn(
                "hidden sm:inline",
                !online && "text-muted-foreground"
              )}
            >
              {STATUS[status]}
            </span>
          </span>
        </TableCell>
        <TableCell className="pr-3">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  aria-label={`Actions sur ${dish.name}`}
                  className="relative z-10"
                  size="icon"
                  variant="ghost"
                />
              }
            >
              <EllipsisIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onClick={onEdit}>
                <PencilIcon />
                Modifier
              </DropdownMenuItem>
              {status === "ARCHIVED" ? (
                <DropdownMenuItem onClick={() => change("DRAFT")}>
                  <Undo2Icon />
                  Remettre en brouillon
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  onClick={() => setRetiring(true)}
                  variant="destructive"
                >
                  <Trash2Icon />
                  Retirer de la carte
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <RetireDialog
            name={dish.name}
            onConfirm={() => {
              setRetiring(false);
              change("ARCHIVED");
            }}
            onOpenChange={setRetiring}
            open={retiring}
          />
        </TableCell>
      </TableRow>
      {refusal ? (
        <TableRow>
          <TableCell className="whitespace-normal" colSpan={6}>
            <RefusalAlert
              onReload={async () => {
                await onSaved("");
                forget();
              }}
              refusal={refusal}
            />
          </TableCell>
        </TableRow>
      ) : null}
    </>
  );
}

export function DishTable({
  categories,
  dishes,
  onEdit,
  onSaved,
}: {
  categories: Category[];
  dishes: DishRow[];
  onEdit: (id: string) => void;
  onSaved: (sentence: string) => Promise<void>;
}) {
  if (dishes.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
        Aucun plat ici. Changez le filtre ou la recherche.
      </p>
    );
  }
  const names = new Map(categories.map(({ id, name }) => [id, name]));
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader className="bg-muted/60">
          <TableRow>
            <TableHead className="pl-3">Plat</TableHead>
            <TableHead className="hidden md:table-cell">Catégorie</TableHead>
            <TableHead className="hidden lg:table-cell">Choix</TableHead>
            <TableHead className="hidden pr-8 text-right md:table-cell">
              Prix
            </TableHead>
            <TableHead>Statut</TableHead>
            <TableHead className="w-10">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {dishes.map((dish) => (
            <DishLine
              category={
                dish.isMenu
                  ? "Menus"
                  : (names.get(dish.categoryId ?? "") ?? "Sans catégorie")
              }
              dish={dish}
              key={dish.id}
              onEdit={() => onEdit(dish.id)}
              onSaved={onSaved}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
