import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import { Button } from "../../../../components/ui/button";
import type { GalleryPhoto } from "../../../lib/model";

export const PhotoCard = ({
  isLast,
  onCaption,
  onMove,
  onRemove,
  photo: { caption, url },
  position,
}: {
  isLast: boolean;
  onCaption: () => void;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
  photo: GalleryPhoto;
  position: number;
}) => (
  <li className="flex flex-col overflow-hidden rounded-lg border">
    <div className="relative">
      <img
        alt={caption || `Photo ${position}, sans légende`}
        className="aspect-4/3 w-full object-cover"
        height={240}
        loading="lazy"
        src={url}
        width={320}
      />
      <span className="absolute top-2 left-2 rounded-md bg-foreground/75 px-1.5 text-xs leading-5 font-medium text-background tabular-nums">
        {position}
      </span>
    </div>
    <p
      className={
        caption
          ? "line-clamp-2 px-3 pt-2 text-sm"
          : "px-3 pt-2 text-sm text-muted-foreground italic"
      }
    >
      {caption || "Sans légende"}
    </p>
    <div className="mt-auto flex p-1 text-muted-foreground">
      <Button
        aria-label={`Avancer la photo ${position}`}
        disabled={position === 1}
        onClick={() => onMove(-1)}
        size="icon"
        variant="ghost"
      >
        <ChevronLeftIcon />
      </Button>
      <Button
        aria-label={`Reculer la photo ${position}`}
        disabled={isLast}
        onClick={() => onMove(1)}
        size="icon"
        variant="ghost"
      >
        <ChevronRightIcon />
      </Button>
      <Button
        aria-label={`Légende de la photo ${position}`}
        onClick={onCaption}
        size="icon"
        variant="ghost"
      >
        <PencilIcon />
      </Button>
      <Button
        aria-label={`Supprimer la photo ${position}`}
        className="ml-auto hover:text-destructive"
        onClick={onRemove}
        size="icon"
        variant="ghost"
      >
        <Trash2Icon />
      </Button>
    </div>
  </li>
);
