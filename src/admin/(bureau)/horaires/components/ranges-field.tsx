import { PlusIcon, XIcon } from "lucide-react";
import { useId } from "react";
import { Button } from "../../../../components/ui/button";
import { Input } from "../../../../components/ui/input";
import { MAX_RANGES } from "../../../lib/model";
import type { TypedRange } from "../../../lib/opening-draft";
import { parseTime } from "../../../lib/opening-draft";

const newRange = (): TypedRange => ({
  closes: "",
  key: crypto.randomUUID(),
  opens: "",
});

/** The times a day is open. Typed as text: « 24:00 » is no time for a browser. */
export function RangesField({
  name,
  onChange,
  problem,
  ranges,
}: {
  /** What is open then, said before each field to a screen reader. */
  name: string;
  onChange: (ranges: TypedRange[]) => void;
  problem: string | undefined;
  ranges: TypedRange[];
}) {
  const problemId = useId();
  const change = (key: string, edit: Partial<TypedRange>) =>
    onChange(
      ranges.map((range) => (range.key === key ? { ...range, ...edit } : range))
    );

  const time = (
    range: TypedRange,
    end: "closes" | "opens",
    label: string,
    placeholder: string
  ) => (
    <Input
      aria-describedby={problem ? problemId : undefined}
      aria-invalid={Boolean(problem)}
      aria-label={label}
      autoComplete="off"
      className="w-19 text-center tabular-nums"
      maxLength={7}
      onBlur={({ target }) => {
        const read = parseTime(target.value);
        if (read && read !== target.value) {
          change(range.key, { [end]: read });
        }
      }}
      onChange={({ target }) => change(range.key, { [end]: target.value })}
      placeholder={placeholder}
      value={range[end]}
    />
  );

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {ranges.map((range, index) => {
          const which = `${name}, créneau ${index + 1}`;
          return (
            <div className="flex items-center gap-1.5" key={range.key}>
              {time(range, "opens", `${which}, ouverture`, "11:00")}
              <span aria-hidden="true">–</span>
              {time(range, "closes", `${which}, fermeture`, "14:30")}
              <Button
                aria-label={`Supprimer : ${which}`}
                className="text-muted-foreground"
                onClick={() =>
                  onChange(ranges.filter(({ key }) => key !== range.key))
                }
                size="icon"
                type="button"
                variant="ghost"
              >
                <XIcon />
              </Button>
            </div>
          );
        })}
        {ranges.length < MAX_RANGES ? (
          <Button
            aria-label={`Ajouter un créneau : ${name}`}
            className="text-muted-foreground"
            onClick={() => onChange([...ranges, newRange()])}
            size="sm"
            type="button"
            variant="ghost"
          >
            <PlusIcon data-icon="inline-start" />
            Créneau
          </Button>
        ) : null}
      </div>
      {problem ? (
        <p className="text-sm text-destructive" id={problemId}>
          {problem}
        </p>
      ) : null}
    </div>
  );
}
