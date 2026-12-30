import type { ReactNode } from "react";
import { useId } from "react";
import { Label } from "./ui/label";

/** A label, its field and what to correct in it. */
export function Field({
  children,
  hint,
  label,
  problem,
}: {
  children: (attributes: {
    "aria-describedby": string | undefined;
    "aria-invalid": boolean;
    id: string;
  }) => ReactNode;
  hint?: string;
  label: string;
  problem: string | undefined;
}) {
  const id = useId();
  const described = `${id}-text`;
  const text = problem ?? hint;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children({
        "aria-describedby": text ? described : undefined,
        "aria-invalid": Boolean(problem),
        id,
      })}
      {text ? (
        <p
          className={
            problem
              ? "text-sm text-destructive"
              : "text-sm text-muted-foreground"
          }
          id={described}
        >
          {text}
        </p>
      ) : null}
    </div>
  );
}
