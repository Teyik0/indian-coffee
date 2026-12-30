import { useId } from "react";
import type { Status } from "../../lib/model";

const CHOICES: { label: string; status: Status }[] = [
  { label: "En ligne", status: "PUBLISHED" },
  { label: "Brouillon", status: "DRAFT" },
];

/** On the site or not. A dish taken off the menu goes through a draft first. */
export function StatusField({
  onChange,
  status,
}: {
  onChange: (status: Status) => void;
  status: Status;
}) {
  const name = useId();
  return status === "ARCHIVED" ? (
    <p className="rounded-lg bg-muted px-3 py-2 text-muted-foreground">
      Ce plat est retiré de la carte.
    </p>
  ) : (
    <fieldset className="grid grid-cols-2 rounded-lg bg-muted p-1">
      <legend className="sr-only">Statut</legend>
      {CHOICES.map((choice) => (
        <label
          className="flex cursor-pointer items-center justify-center gap-2 rounded-md py-1.5 font-medium text-muted-foreground has-checked:bg-background has-checked:text-foreground has-checked:shadow-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          key={choice.status}
        >
          <input
            checked={status === choice.status}
            className="peer sr-only"
            name={name}
            onChange={() => onChange(choice.status)}
            type="radio"
          />
          <span
            className={
              choice.status === "PUBLISHED"
                ? "size-2 rounded-full bg-muted-foreground/40 peer-checked:bg-leaf"
                : "size-2 rounded-full bg-muted-foreground/40"
            }
          />
          {choice.label}
        </label>
      ))}
    </fieldset>
  );
}
