import { useRouter } from "@teyik0/furin/link";
import { UploadIcon } from "lucide-react";
import type { DragEvent } from "react";
import { useOptimistic, useState } from "react";
import { cn } from "../../../../lib/utils";
import { Desk } from "../../../components/desk";
import { FileButton } from "../../../components/file-button";
import { RefusalAlert } from "../../../components/refusal-alert";
import { RemoveDialog } from "../../../components/remove-dialog";
import { useAction } from "../../../components/use-action";
import type { Gallery, GalleryPhoto } from "../../../lib/model";
import { MAX_PHOTOS } from "../../../lib/model";
import type { Reply } from "../../../lib/send";
import {
  addPhoto,
  captionPhoto,
  orderPhotos,
  refusedWith,
  removePhoto,
} from "../../../lib/send";
import { shrink } from "../../../lib/shrink";
import { CaptionDialog } from "./caption-dialog";
import { PhotoCard } from "./photo-card";

/** The photo one place further, or one place back. */
function moved(photos: GalleryPhoto[], from: number, to: number) {
  const photo = photos[from];
  return photo ? photos.toSpliced(from, 1).toSpliced(to, 0, photo) : photos;
}

/** Sent one by one: each photo needs the version the last one left. */
async function addEach(
  [file, ...rest]: File[],
  gallery: Gallery,
  onSent: (gallery: Gallery) => void
): Promise<Reply<Gallery>> {
  if (!file) {
    return { refusal: null, value: gallery };
  }
  const photo = await shrink(file);
  if (!photo) {
    return refusedWith(
      "NOT_A_PHOTO",
      `${file.name} n’est pas une photo lisible. Prenez un JPEG, un PNG ou un WebP.`
    );
  }
  const reply = await addPhoto(photo, gallery.version);
  if (!reply.value) {
    return reply;
  }
  onSent(reply.value);
  return addEach(rest, reply.value, onSent);
}

export function GalleryDesk({ latest }: { latest: Gallery }) {
  const { refresh } = useRouter();
  const { forget, pending, refusal, run } = useAction();
  const [answered, setAnswered] = useState(latest);
  // An answer to a change is ahead of the page until the page reads it too.
  const gallery = answered.version > latest.version ? answered : latest;
  const [photos, showOrder] = useOptimistic(gallery.photos);
  const [notice, setNotice] = useState("");
  const [captioning, setCaptioning] = useState<GalleryPhoto | null>(null);
  const [removing, setRemoving] = useState<GalleryPhoto | null>(null);
  const [sending, setSending] = useState(0);
  const [over, setOver] = useState(false);
  const room = MAX_PHOTOS - photos.length;

  const saved = (sentence: string) => (value: Gallery) => {
    setAnswered(value);
    setNotice(sentence);
    return refresh();
  };

  const move = (from: number, to: number) => {
    if (pending) {
      return;
    }
    const next = moved(photos, from, to);
    run(
      () => {
        showOrder(next);
        return orderPhotos(
          next.map(({ id }) => id),
          gallery.version
        );
      },
      saved(`Photo déplacée en position ${to + 1}.`)
    );
  };

  const add = (files: File[]) => {
    if (files.length === 0 || pending) {
      return;
    }
    if (files.length > room) {
      run(
        () =>
          Promise.resolve(
            refusedWith(
              "TOO_MANY_PHOTOS",
              `La galerie tient ${MAX_PHOTOS} photos : il reste ${room} place(s).`
            )
          ),
        () => undefined
      );
      return;
    }
    setNotice("");
    setSending(files.length);
    run(
      async () => {
        const reply = await addEach(files, gallery, (value) => {
          setAnswered(value);
          setSending((left) => left - 1);
        });
        setSending(0);
        return reply;
      },
      saved(
        files.length > 1 ? `${files.length} photos ajoutées.` : "Photo ajoutée."
      )
    );
  };

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    add([...event.dataTransfer.files]);
  };

  return (
    <Desk
      action={
        <FileButton disabled={pending} multiple onPick={add} variant="default">
          <UploadIcon data-icon="inline-start" />
          Ajouter des photos
        </FileButton>
      }
      lead={`${photos.length} photos, dans l’ordre du site. La légende décrit la photo à ceux qui ne la voient pas.`}
      notice={
        sending > 0 ? `Envoi en cours, encore ${sending} photo(s).` : notice
      }
      title="Galerie"
    >
      <RefusalAlert
        onReload={async () => {
          await refresh();
          forget();
        }}
        refusal={refusal}
      />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
        {photos.map((photo, index) => (
          <PhotoCard
            isLast={index === photos.length - 1}
            key={photo.id}
            onCaption={() => setCaptioning(photo)}
            onMove={(step) => move(index, index + step)}
            onRemove={() => setRemoving(photo)}
            photo={photo}
            position={index + 1}
          />
        ))}
        <li
          aria-hidden="true"
          className={cn(
            "hidden min-h-40 place-items-center rounded-lg border-2 border-dashed p-4 text-center text-muted-foreground md:grid",
            over && "border-primary bg-primary/10"
          )}
          onDragLeave={() => setOver(false)}
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDrop={drop}
        >
          Glissez des photos ici
        </li>
      </ul>
      <CaptionDialog
        onClose={() => setCaptioning(null)}
        onSave={(caption) => {
          if (captioning) {
            run(
              () => captionPhoto(captioning.id, caption, gallery.version),
              saved("Légende enregistrée.")
            );
          }
          setCaptioning(null);
        }}
        photo={captioning}
      />
      <RemoveDialog
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) {
            run(
              () => removePhoto(removing.id, gallery.version),
              saved("Photo supprimée.")
            );
          }
          setRemoving(null);
        }}
        open={removing !== null}
        title="Supprimer cette photo ?"
      >
        Elle quitte la galerie du site. Il faudra la renvoyer pour la remettre.
      </RemoveDialog>
    </Desk>
  );
}
