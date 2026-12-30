import { Button } from "../../../../components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../../components/ui/dialog";
import { Textarea } from "../../../../components/ui/textarea";
import type { GalleryPhoto } from "../../../lib/model";
import { MAX_CAPTION } from "../../../lib/model";

export const CaptionDialog = ({
  onClose,
  onSave,
  photo,
}: {
  onClose: () => void;
  onSave: (caption: string) => void;
  photo: GalleryPhoto | null;
}) => (
  <Dialog onOpenChange={(open) => open || onClose()} open={photo !== null}>
    <DialogContent showCloseButton={false}>
      <form
        action={(form) => onSave(String(form.get("caption") ?? ""))}
        className="grid gap-4"
      >
        <DialogHeader>
          <DialogTitle>Légende de la photo</DialogTitle>
          <DialogDescription>
            Dites ce qu’on voit, comme « Butter chicken et riz basmati ».
            Laissez vide pour une photo décorative.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          aria-label="Légende"
          defaultValue={photo?.caption}
          key={photo?.id}
          maxLength={MAX_CAPTION}
          name="caption"
        />
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Annuler
          </DialogClose>
          <Button type="submit">Enregistrer</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
);
