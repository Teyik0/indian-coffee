import { useState } from "react";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../../components/ui/dialog";
import { legalBlocks } from "../../../lib/legal-text";
import type { Rechop } from "../../../lib/shop";
import { LOCALE, messageOf } from "../../../lib/shop";

type Shown =
  | { kind: "reading" }
  | { kind: "read"; text: string; version: number }
  | { kind: "failed"; message: string };

/**
 * The terms the customer accepts, read in Rechop when the dialog opens: after
 * TERMS_CHANGED, the page may still hold the earlier ones.
 */
export function TermsDialog({
  rechop,
  termsId,
}: {
  rechop: Rechop;
  termsId: string | null;
}) {
  const [shown, setShown] = useState<Shown>({ kind: "reading" });

  const read = async () => {
    setShown({ kind: "reading" });
    const { data, error } = await rechop.legal({ locale: LOCALE });
    if (error) {
      setShown({ kind: "failed", message: messageOf(error, LOCALE) });
      return;
    }
    if (!data.terms || data.terms.id !== termsId) {
      setShown({
        kind: "failed",
        message:
          "Les nouvelles conditions sont en cours de publication. Réessayez dans une minute.",
      });
      return;
    }
    setShown({
      kind: "read",
      text: data.terms.text,
      version: data.terms.version,
    });
  };

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) {
          read();
        }
      }}
    >
      <DialogTrigger className="underline underline-offset-2 hover:text-primary">
        conditions générales de vente
      </DialogTrigger>
      <DialogContent
        className="maison-madras flex max-h-[85dvh] flex-col sm:max-w-2xl"
        showCloseButton={false}
      >
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            Conditions générales de vente
          </DialogTitle>
        </DialogHeader>
        <div aria-live="polite" className="min-h-24 overflow-y-auto pr-2">
          {shown.kind === "reading" ? (
            <p className="text-muted-foreground">Chargement…</p>
          ) : null}
          {shown.kind === "failed" ? (
            <p className="text-destructive">{shown.message}</p>
          ) : null}
          {shown.kind === "read" ? (
            <div className="flex flex-col gap-3 text-sm">
              <p className="text-muted-foreground">Version {shown.version}</p>
              {legalBlocks(shown.text).map((block) =>
                block.kind === "heading" ? (
                  <h3 className="mt-3 text-base font-semibold" key={block.id}>
                    {block.text}
                  </h3>
                ) : (
                  <p
                    className="wrap-anywhere whitespace-pre-line"
                    key={block.id}
                  >
                    {block.text}
                  </p>
                )
              )}
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <DialogClose render={<Button />}>Fermer</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
