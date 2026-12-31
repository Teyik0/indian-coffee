import { Trash2Icon } from "lucide-react";
import type { FormEvent } from "react";
import { Suspense, use, useState } from "react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { SheetFooter } from "../../../components/ui/sheet";
import { Textarea } from "../../../components/ui/textarea";
import { Field } from "../../components/field";
import { PhotoField } from "../../components/photo-field";
import { RefusalAlert } from "../../components/refusal-alert";
import { SideSheet } from "../../components/side-sheet";
import { Skeleton } from "../../components/ui/skeleton";
import { useAction } from "../../components/use-action";
import type { CategoryOf } from "../../lib/courses";
import type { Problems } from "../../lib/draft";
import { changesOf, draftOf } from "../../lib/draft";
import type { DishSheet, Status, TagIds } from "../../lib/model";
import { MAX_DESCRIPTION, MAX_NAME } from "../../lib/model";
import type { Reply } from "../../lib/send";
import { saveDish, saveStatus } from "../../lib/send";
import { ChoiceFields } from "./choice-fields";
import { MenuFields } from "./menu-fields";
import { RetireDialog } from "./retire-dialog";
import { StatusField } from "./status-field";
import { TagFields } from "./tag-fields";

interface Handlers {
  categoryOf: CategoryOf;
  onReload: (id: string) => void;
  onSaved: (sentence: string) => unknown;
  tags: TagIds;
}

function DishForm({
  categoryOf,
  dish,
  onReload,
  onSaved,
  tags,
}: Handlers & { dish: DishSheet }) {
  const { pending, refusal, run } = useAction();
  const [draft, setDraft] = useState(() => draftOf(dish, tags));
  const [photo, setPhoto] = useState<File | null>(null);
  const [problems, setProblems] = useState<Problems>({});
  const [retiring, setRetiring] = useState(false);
  const change = (edit: Partial<typeof draft>) =>
    setDraft({ ...draft, ...edit });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const checked = changesOf(dish, draft, tags);
    setProblems(checked.problems ?? {});
    if (checked.problems) {
      return;
    }
    const { changes } = checked;
    // The version is always there: alone, it says that nothing changed.
    if (Object.keys(changes).length === 1 && !photo) {
      onSaved("");
      return;
    }
    run(
      () => saveDish(dish.id, changes, photo),
      ({ name }) => onSaved(`${name} est enregistré.`)
    );
  };
  const retire = (status: Status, sentence: string) =>
    run(
      () => saveStatus(dish.id, status, dish.version),
      () => onSaved(`${dish.name} ${sentence}`)
    );

  return (
    <form className="flex min-h-0 flex-1 flex-col" noValidate onSubmit={submit}>
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">
        <RefusalAlert onReload={() => onReload(dish.id)} refusal={refusal} />
        <StatusField
          onChange={(status) => change({ status })}
          status={draft.status}
        />
        <PhotoField current={dish.photo} onPick={setPhoto} />
        <Field label="Nom" problem={problems.name}>
          {(attributes) => (
            <Input
              {...attributes}
              maxLength={MAX_NAME}
              onChange={({ target }) => change({ name: target.value })}
              value={draft.name}
            />
          )}
        </Field>
        <Field label="Description" problem={problems.description}>
          {(attributes) => (
            <Textarea
              {...attributes}
              maxLength={MAX_DESCRIPTION}
              onChange={({ target }) => change({ description: target.value })}
              value={draft.description}
            />
          )}
        </Field>
        <ChoiceFields
          dish={dish}
          draft={draft}
          onChange={change}
          problems={problems}
        />
        {dish.isMenu
          ? dish.choices.map(({ id, label }) => (
              <MenuFields
                categoryOf={categoryOf}
                key={id}
                legend={
                  dish.choices.length > 1
                    ? `Composition de ${label}`
                    : "Composition"
                }
                name={id}
                onChange={(slots) =>
                  change({ slots: { ...draft.slots, [id]: slots } })
                }
                problems={problems}
                slots={draft.slots[id] ?? []}
              />
            ))
          : null}
        <TagFields
          known={tags}
          onChange={(edited) => change({ tags: edited })}
          tags={draft.tags}
        />
      </div>
      <SheetFooter className="flex-row justify-between border-t">
        {dish.status === "ARCHIVED" ? (
          <Button
            disabled={pending}
            onClick={() => retire("DRAFT", "est de retour en brouillon.")}
            size="lg"
            variant="outline"
          >
            Remettre en brouillon
          </Button>
        ) : (
          <Button
            disabled={pending}
            onClick={() => setRetiring(true)}
            size="lg"
            variant="destructive"
          >
            <Trash2Icon data-icon="inline-start" />
            Retirer
          </Button>
        )}
        <Button disabled={pending} size="lg" type="submit">
          {pending ? "Enregistrement" : "Enregistrer"}
        </Button>
      </SheetFooter>
      <RetireDialog
        name={dish.name}
        onConfirm={() => {
          setRetiring(false);
          retire("ARCHIVED", "est retiré de la carte.");
        }}
        onOpenChange={setRetiring}
        open={retiring}
      />
    </form>
  );
}

function LoadedDish({
  loading,
  ...handlers
}: Handlers & { loading: Promise<Reply<DishSheet>> }) {
  const { refusal, value } = use(loading);
  return value ? (
    // The version is in the key: a reload drops what was typed on the old one.
    <DishForm dish={value} key={`${value.id}:${value.version}`} {...handlers} />
  ) : (
    <div className="p-4">
      <RefusalAlert onReload={() => undefined} refusal={refusal} />
    </div>
  );
}

const Loading = () => (
  <div aria-busy="true" className="flex flex-col gap-5 p-4">
    <Skeleton className="h-9" />
    <Skeleton className="aspect-video" />
    <Skeleton className="h-10" />
    <Skeleton className="h-20" />
  </div>
);

export const DishEditor = ({
  dish,
  name,
  onOpenChange,
  open,
  ...handlers
}: Handlers & {
  dish: Promise<Reply<DishSheet>> | null;
  name: string;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) => (
  <SideSheet
    description="Le site suit en une à deux minutes après l’enregistrement."
    onOpenChange={onOpenChange}
    open={open}
    title={name}
  >
    <Suspense fallback={<Loading />}>
      {dish ? <LoadedDish loading={dish} {...handlers} /> : null}
    </Suspense>
  </SideSheet>
);
