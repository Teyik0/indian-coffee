import { ImageIcon, UploadIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { shrink } from "../lib/shrink";
import { FileButton } from "./file-button";

/** The photo of a dish. The new one is only sent when the dish is saved. */
export function PhotoField({
  current,
  onPick,
}: {
  current: string | null;
  onPick: (photo: File) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState(false);
  const shown = preview ?? current;

  useEffect(
    () => () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    },
    [preview]
  );

  const pick = async ([file]: File[]) => {
    const photo = file && (await shrink(file));
    setProblem(Boolean(file && !photo));
    if (photo) {
      setPreview(URL.createObjectURL(photo));
      onPick(photo);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative aspect-video overflow-hidden rounded-lg border bg-muted">
        {shown ? (
          <img
            alt="Aperçu du plat"
            className="size-full object-cover"
            height={225}
            src={shown}
            width={400}
          />
        ) : (
          <ImageIcon className="absolute inset-0 m-auto size-8 text-muted-foreground/60" />
        )}
        <FileButton className="absolute right-2 bottom-2" onPick={pick}>
          <UploadIcon data-icon="inline-start" />
          {shown ? "Changer la photo" : "Ajouter une photo"}
        </FileButton>
      </div>
      {problem ? (
        <p className="text-sm text-destructive" role="alert">
          Ce fichier n’est pas une photo lisible. Prenez un JPEG, un PNG ou un
          WebP.
        </p>
      ) : null}
    </div>
  );
}
