import { ChevronsUpDownIcon } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { SheetFooter } from "../../../components/ui/sheet";
import { Textarea } from "../../../components/ui/textarea";
import { Field } from "../../components/field";
import { PhotoField } from "../../components/photo-field";
import { RefusalAlert } from "../../components/refusal-alert";
import { SideSheet } from "../../components/side-sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { useAction } from "../../components/use-action";
import type { CategoryOf } from "../../lib/courses";
import type { Problems } from "../../lib/draft";
import { newDishOf, newMenuOf } from "../../lib/draft";
import { newSlot } from "../../lib/menu-draft";
import type { Category, DishSheet } from "../../lib/model";
import { MAX_DESCRIPTION, MAX_NAME } from "../../lib/model";
import { addDish, addMenu } from "../../lib/send";
import { MenuFields } from "./menu-fields";

function NewDishForm({
  categories,
  categoryOf,
  initialCategory,
  isMenu,
  onAdded,
}: {
  categories: Category[];
  categoryOf: CategoryOf;
  initialCategory: string | null;
  /** A set menu, made of dishes, rather than a dish. */
  isMenu: boolean;
  onAdded: (dish: DishSheet) => void;
}) {
  const { forget, pending, refusal, run } = useAction();
  const [typed, setTyped] = useState(() => ({
    categoryId: initialCategory ?? "",
    description: "",
    name: "",
    price: "",
    slots: [newSlot()],
  }));
  const [photo, setPhoto] = useState<File | null>(null);
  const [problems, setProblems] = useState<Problems>({});
  const change = (edit: Partial<typeof typed>) =>
    setTyped({ ...typed, ...edit });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (isMenu) {
      const checked = newMenuOf(typed);
      setProblems(checked.problems ?? {});
      if (!checked.problems) {
        run(() => addMenu(checked.menu, photo), onAdded);
      }
      return;
    }
    const checked = newDishOf(typed);
    setProblems(checked.problems ?? {});
    if (!checked.problems) {
      run(() => addDish(checked.dish, photo), onAdded);
    }
  };

  return (
    <form className="flex min-h-0 flex-1 flex-col" noValidate onSubmit={submit}>
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        <RefusalAlert onReload={forget} refusal={refusal} />
        <PhotoField current={null} onPick={setPhoto} />
        <Field label="Nom" problem={problems.name}>
          {(attributes) => (
            <Input
              {...attributes}
              maxLength={MAX_NAME}
              onChange={({ target }) => change({ name: target.value })}
              value={typed.name}
            />
          )}
        </Field>
        {isMenu ? null : (
          <Field label="Catégorie" problem={problems.category}>
            {(attributes) => (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      {...attributes}
                      className="h-10 justify-between px-3 font-normal"
                      variant="outline"
                    />
                  }
                >
                  {categories.find(({ id }) => id === typed.categoryId)?.name ??
                    "Choisir une catégorie"}
                  <ChevronsUpDownIcon className="text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuRadioGroup
                    onValueChange={(categoryId: string) =>
                      change({ categoryId })
                    }
                    value={typed.categoryId}
                  >
                    {categories.map(({ id, name }) => (
                      <DropdownMenuRadioItem closeOnClick key={id} value={id}>
                        {name}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </Field>
        )}
        <Field label="Description" problem={problems.description}>
          {(attributes) => (
            <Textarea
              {...attributes}
              maxLength={MAX_DESCRIPTION}
              onChange={({ target }) => change({ description: target.value })}
              value={typed.description}
            />
          )}
        </Field>
        <Field
          hint={
            isMenu
              ? undefined
              : "Vous ajouterez d’autres choix (poulet, agneau…) juste après."
          }
          label="Prix TTC, en euros"
          problem={problems.price}
        >
          {(attributes) => (
            <Input
              {...attributes}
              className="w-32 text-right tabular-nums"
              inputMode="decimal"
              onChange={({ target }) => change({ price: target.value })}
              placeholder="12,90"
              value={typed.price}
            />
          )}
        </Field>
        {isMenu ? (
          <MenuFields
            categoryOf={categoryOf}
            legend="Composition"
            name="new"
            onChange={(slots) => change({ slots })}
            problems={problems}
            slots={typed.slots}
          />
        ) : null}
      </div>
      <SheetFooter className="border-t">
        <Button disabled={pending} size="lg" type="submit">
          {pending ? "Ajout en cours" : "Ajouter en brouillon"}
        </Button>
      </SheetFooter>
    </form>
  );
}

export const NewDishSheet = ({
  onOpenChange,
  open,
  ...form
}: Parameters<typeof NewDishForm>[0] & {
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) => (
  <SideSheet
    description="Il reste invisible sur le site jusqu’à ce que vous le mettiez en ligne."
    onOpenChange={onOpenChange}
    open={open}
    title={form.isMenu ? "Nouveau menu" : "Nouveau plat"}
  >
    <NewDishForm {...form} />
  </SideSheet>
);
