import type { ErrorProps } from "@teyik0/furin";
import { PhoneIcon, RotateCcwIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { site } from "@/content/site";
import { telHref } from "@/lib/format";

export function PublicError({ error, reset }: ErrorProps) {
  return (
    <section
      className="maison-madras mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-5 text-center"
      lang="fr"
    >
      <p className="eyebrow text-primary">Incident {error.digest}</p>
      <h1 className="mt-4 font-display text-display">
        Le site marque une courte pause.
      </h1>
      <p className="mt-5 max-w-xl text-lead text-muted-foreground">
        La carte et les horaires ne répondent pas pour le moment. Le restaurant,
        lui, répond au téléphone.
      </p>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>
          <RotateCcwIcon data-icon="inline-start" />
          Réessayer
        </Button>
        <a
          className={buttonVariants({ variant: "outline" })}
          href={telHref(site.phone)}
        >
          <PhoneIcon data-icon="inline-start" />
          {site.phone}
        </a>
      </div>
    </section>
  );
}
