import { ImageIcon } from "lucide-react";
import { cn } from "../../lib/utils";

/** The small photo beside the name of a dish, or the place it would take. */
export const Thumbnail = ({
  className,
  photo,
}: {
  className?: string;
  photo: string | null;
}) =>
  photo ? (
    <img
      alt=""
      className={cn("size-10 shrink-0 rounded-md object-cover", className)}
      height={40}
      loading="lazy"
      src={photo}
      width={40}
    />
  ) : (
    <span className="grid size-10 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground/60">
      <ImageIcon className="size-4" />
    </span>
  );
