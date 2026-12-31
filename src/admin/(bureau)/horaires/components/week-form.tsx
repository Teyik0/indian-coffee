import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "../../../../components/ui/button";
import type { Week } from "../../../../lib/opening-hours";
import { DAY_NAMES, WEEKDAYS } from "../../../../lib/opening-hours";
import { Switch } from "../../../components/ui/switch";
import type { Problems } from "../../../lib/draft";
import type { TypedDay } from "../../../lib/opening-draft";
import { typedWeek, weekOf } from "../../../lib/opening-draft";
import { RangesField } from "./ranges-field";

/** The usual week, saved whole: that is how Rechop replaces it. */
export function WeekForm({
  onSave,
  pending,
  week,
}: {
  onSave: (week: Week) => void;
  pending: boolean;
  week: Week;
}) {
  const [saved] = useState(() => typedWeek(week));
  const [typed, setTyped] = useState(saved);
  const [problems, setProblems] = useState<Problems>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const checked = weekOf(typed);
    setProblems(checked.problems ?? {});
    if (!checked.problems) {
      onSave(checked.week);
    }
  };

  return (
    <form
      aria-labelledby="week-title"
      className="overflow-hidden rounded-lg border"
      noValidate
      onSubmit={submit}
    >
      <div className="flex items-center justify-between gap-3 border-b bg-muted/60 py-2 pr-2 pl-3">
        <h2 className="font-heading text-lg font-semibold" id="week-title">
          La semaine
        </h2>
        <Button disabled={pending || typed === saved} type="submit">
          {pending ? "Enregistrement" : "Enregistrer"}
        </Button>
      </div>
      <ul className="divide-y">
        {WEEKDAYS.map((day) => {
          const { ranges, shut } = typed[day];
          const change = (edit: Partial<TypedDay>) =>
            setTyped({ ...typed, [day]: { ...typed[day], ...edit } });
          return (
            <li
              className="grid min-h-14 grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-3 py-2 sm:grid-cols-[5.5rem_auto_1fr]"
              key={day}
            >
              <span className="font-medium">{DAY_NAMES[day]}</span>
              <Switch
                aria-label={`${DAY_NAMES[day]} ouvert`}
                checked={!shut}
                className="data-checked:bg-leaf"
                onCheckedChange={(open) => change({ shut: !open })}
              />
              <div className="col-span-2 sm:col-span-1">
                {shut ? (
                  <span className="text-muted-foreground">Fermé</span>
                ) : (
                  <RangesField
                    name={DAY_NAMES[day]}
                    onChange={(next) => change({ ranges: next })}
                    problem={problems[day]}
                    ranges={ranges}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </form>
  );
}
