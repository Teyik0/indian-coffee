import { EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { Badge } from "../../../../components/ui/badge";
import { Button } from "../../../../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../../components/ui/dropdown-menu";
import type { Exception } from "../../../lib/model";
import { exceptionHours, periodText } from "../../../lib/opening-draft";

export const ExceptionList = ({
  exceptions,
  onEdit,
  onRemove,
  pending,
}: {
  exceptions: Exception[];
  onEdit: (exception: Exception) => void;
  onRemove: (exception: Exception) => void;
  pending: boolean;
}) => (
  <section
    aria-labelledby="exceptions-title"
    className="overflow-hidden rounded-lg border"
  >
    <h2
      className="border-b bg-muted/60 px-3 py-2.5 font-heading text-lg font-semibold"
      id="exceptions-title"
    >
      Fermetures et horaires exceptionnels
    </h2>
    {exceptions.length === 0 ? (
      <p className="p-6 text-center text-muted-foreground">
        Aucune fermeture prévue : la semaine s’applique tous les jours.
      </p>
    ) : (
      <ul className="divide-y">
        {exceptions.map((exception) => {
          const period = periodText(exception);
          return (
            <li
              className="flex items-center gap-3 py-2 pr-2 pl-3"
              key={exception.id}
            >
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1.5">
                <div className="grid min-w-40 flex-1">
                  <span className="font-medium">
                    {exception.label || period}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {exception.label ? period : "Sans motif"}
                  </span>
                </div>
                <Badge
                  className={
                    exception.ranges.length > 0
                      ? "bg-leaf/12 text-foreground"
                      : undefined
                  }
                  variant="secondary"
                >
                  {exceptionHours(exception)}
                </Badge>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      aria-label={`Actions sur ${exception.label || period}`}
                      disabled={pending}
                      size="icon"
                      variant="ghost"
                    />
                  }
                >
                  <EllipsisIcon />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuItem onClick={() => onEdit(exception)}>
                    <PencilIcon />
                    Modifier
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onRemove(exception)}
                    variant="destructive"
                  >
                    <Trash2Icon />
                    Supprimer
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          );
        })}
      </ul>
    )}
  </section>
);
