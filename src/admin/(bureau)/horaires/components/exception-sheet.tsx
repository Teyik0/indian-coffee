import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "../../../../components/ui/button";
import { Input } from "../../../../components/ui/input";
import { SheetFooter } from "../../../../components/ui/sheet";
import { Field } from "../../../components/field";
import { RefusalAlert } from "../../../components/refusal-alert";
import { SideSheet } from "../../../components/side-sheet";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../../components/ui/tabs";
import { useAction } from "../../../components/use-action";
import type { Problems } from "../../../lib/draft";
import type { Exception, Opening } from "../../../lib/model";
import { MAX_REASON } from "../../../lib/model";
import type { TypedException } from "../../../lib/opening-draft";
import { exceptionOf, typedException } from "../../../lib/opening-draft";
import { saveOpening } from "../../../lib/send";
import { RangesField } from "./ranges-field";

function ExceptionForm({
  exception,
  onReload,
  onSaved,
  opening: { id, today, version },
}: {
  /** Null for a new one. */
  exception: Exception | null;
  onReload: () => void;
  onSaved: (opening: Opening) => Promise<void>;
  opening: Opening;
}) {
  const { pending, refusal, run } = useAction();
  const [typed, setTyped] = useState(() =>
    typedException(exception ?? undefined)
  );
  const [problems, setProblems] = useState<Problems>({});
  const change = (edit: Partial<TypedException>) =>
    setTyped({ ...typed, ...edit });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const checked = exceptionOf(typed);
    setProblems(checked.problems ?? {});
    if (!checked.problems) {
      const saved = checked.exception;
      run(
        () =>
          saveOpening(id, {
            exceptions: exception
              ? { update: [{ ...saved, id: exception.id }] }
              : { create: [saved] },
            version,
          }),
        onSaved
      );
    }
  };

  return (
    <form className="flex min-h-0 flex-1 flex-col" noValidate onSubmit={submit}>
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        <RefusalAlert onReload={onReload} refusal={refusal} />
        <Tabs
          className="gap-3"
          onValueChange={(value: string) => change({ shut: value === "shut" })}
          value={typed.shut ? "shut" : "open"}
        >
          <TabsList aria-label="Ce jour-là" className="w-full">
            <TabsTrigger value="shut">Fermé</TabsTrigger>
            <TabsTrigger value="open">Horaires exceptionnels</TabsTrigger>
          </TabsList>
          <TabsContent value="shut">
            <p className="text-muted-foreground">
              Fermé toute la journée, chaque jour de la période.
            </p>
          </TabsContent>
          <TabsContent value="open">
            <RangesField
              name="Horaires exceptionnels"
              onChange={(ranges) => change({ ranges })}
              problem={problems.ranges}
              ranges={typed.ranges}
            />
          </TabsContent>
        </Tabs>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Du" problem={problems.startsOn}>
            {(attributes) => (
              <Input
                {...attributes}
                min={today}
                onChange={({ target: { value } }) =>
                  // Most closures last a day: the last one follows the first.
                  change({
                    startsOn: value,
                    ...(typed.endsOn < value && { endsOn: value }),
                  })
                }
                type="date"
                value={typed.startsOn}
              />
            )}
          </Field>
          <Field label="Au (inclus)" problem={problems.endsOn}>
            {(attributes) => (
              <Input
                {...attributes}
                min={typed.startsOn || today}
                onChange={({ target }) => change({ endsOn: target.value })}
                type="date"
                value={typed.endsOn}
              />
            )}
          </Field>
        </div>
        <Field
          hint="Par exemple « Congés d’été ». Laissez vide pour n’en donner aucun."
          label="Motif, affiché aux clients"
          problem={problems.label}
        >
          {(attributes) => (
            <Input
              {...attributes}
              maxLength={MAX_REASON}
              onChange={({ target }) => change({ label: target.value })}
              value={typed.label}
            />
          )}
        </Field>
      </div>
      <SheetFooter className="border-t">
        <Button disabled={pending} size="lg" type="submit">
          {pending ? "Enregistrement" : "Enregistrer"}
        </Button>
      </SheetFooter>
    </form>
  );
}

export const ExceptionSheet = ({
  onOpenChange,
  open,
  ...form
}: Parameters<typeof ExceptionForm>[0] & {
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) => (
  <SideSheet
    description="Elle remplace la semaine ces jours-là, sur le site et pour les commandes à retirer."
    onOpenChange={onOpenChange}
    open={open}
    title={form.exception ? "Modifier la fermeture" : "Nouvelle fermeture"}
  >
    <ExceptionForm {...form} />
  </SideSheet>
);
