import type { ReactNode } from "react";
import { buttonVariants } from "../../components/ui/button";
import { cn } from "../../lib/utils";

/** What the browsers can read. An iPhone converts its photos to it by itself. */
const PHOTOS = "image/jpeg,image/png,image/webp";

/** A button that opens the photos of the device. */
export const FileButton = ({
  children,
  className,
  disabled = false,
  multiple = false,
  onPick,
  variant = "outline",
}: {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  multiple?: boolean;
  onPick: (files: File[]) => void;
  variant?: "default" | "outline";
}) => (
  <label
    className={cn(
      buttonVariants({ variant }),
      "cursor-pointer has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:pointer-events-none has-disabled:opacity-50",
      className
    )}
  >
    {children}
    <input
      accept={PHOTOS}
      className="sr-only"
      disabled={disabled}
      multiple={multiple}
      onChange={({ target }) => {
        onPick([...(target.files ?? [])]);
        // The same photo can be picked again after a refusal.
        target.value = "";
      }}
      type="file"
    />
  </label>
);
