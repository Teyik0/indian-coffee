import { useRouter } from "@teyik0/furin/link";
import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../../components/ui/button";
import { rangesOn } from "../../../../lib/opening-hours";
import { Desk } from "../../../components/desk";
import { RefusalAlert } from "../../../components/refusal-alert";
import { RemoveDialog } from "../../../components/remove-dialog";
import { useAction } from "../../../components/use-action";
import type { Exception, Opening } from "../../../lib/model";
import { periodText, todayText } from "../../../lib/opening-draft";
import { saveOpening } from "../../../lib/send";
import { ExceptionList } from "./exception-list";
import { ExceptionSheet } from "./exception-sheet";
import { MissedPickups } from "./missed-pickups";
import { WeekForm } from "./week-form";

const leadOf = ({ exceptions, published, today, week }: Opening) =>
  published
    ? `${todayText(rangesOn({ exceptions, hours: { week } }, today))} Le site suit une modification en une à deux minutes.`
    : "Le site n’affiche encore aucun horaire. Remplissez la semaine, puis enregistrez-la.";

export function HoursDesk({ latest }: { latest: Opening }) {
  const { refresh } = useRouter();
  const { forget, pending, refusal, run } = useAction();
  const [answered, setAnswered] = useState(latest);
  // An answer to a change is ahead of the page until the page reads it too.
  const opening = answered.version > latest.version ? answered : latest;
  const { exceptions, id, missed, published, timeZone, version, week } =
    opening;
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(false);
  /** Kept while the sheet slides out, so that it does not empty itself first. */
  const [edited, setEdited] = useState<Exception | null>(null);
  const [removing, setRemoving] = useState<Exception | null>(null);

  const saved = (sentence: string) => async (value: Opening) => {
    setAnswered(value);
    setNotice(sentence);
    await refresh();
  };
  const edit = (exception: Exception | null) => {
    setNotice("");
    setEdited(exception);
    setEditing(true);
  };

  return (
    <Desk
      action={
        // A closure replaces the week: there has to be one.
        published ? (
          <Button onClick={() => edit(null)}>
            <PlusIcon data-icon="inline-start" />
            Nouvelle fermeture
          </Button>
        ) : null
      }
      lead={leadOf(opening)}
      notice={notice}
      title="Horaires"
    >
      <RefusalAlert
        onReload={async () => {
          await refresh();
          forget();
        }}
        refusal={refusal}
      />
      <MissedPickups missed={missed} />
      <WeekForm
        // A closure saved meanwhile keeps what was typed on the week.
        key={JSON.stringify(week)}
        onSave={(next) =>
          run(
            () => saveOpening(id, { hours: { timeZone, week: next }, version }),
            saved("La semaine est enregistrée.")
          )
        }
        pending={pending}
        week={week}
      />
      <ExceptionList
        exceptions={exceptions}
        onEdit={edit}
        onRemove={setRemoving}
        pending={pending}
      />
      <ExceptionSheet
        exception={edited}
        onOpenChange={setEditing}
        onReload={async () => {
          // The list then shows what the other person saved.
          await refresh();
          setEditing(false);
        }}
        onSaved={async (value) => {
          setEditing(false);
          await saved("La fermeture est enregistrée.")(value);
        }}
        open={editing}
        opening={opening}
      />
      <RemoveDialog
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) {
            run(
              () =>
                saveOpening(id, {
                  exceptions: { delete: [removing.id] },
                  version,
                }),
              saved("La fermeture est supprimée.")
            );
          }
          setRemoving(null);
        }}
        open={removing !== null}
        title="Supprimer cette fermeture ?"
      >
        {removing ? `${periodText(removing)} : ` : null}les horaires de la
        semaine s’appliqueront de nouveau.
      </RemoveDialog>
    </Desk>
  );
}
