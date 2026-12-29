import { legalBlocks } from "../lib/legal-text";

/** A legal text of the merchant, as Rechop keeps it. */
export function LegalText({
  text,
}: {
  text: { date: string; text: string; version: number };
}) {
  return (
    <>
      <p className="mt-4 text-sm text-muted-foreground">
        Version {text.version}, du {text.date}
      </p>
      <div className="mt-8 flex flex-col gap-4">
        {legalBlocks(text.text).map((block) =>
          block.kind === "heading" ? (
            <h2 className="mt-6 font-display text-heading" key={block.id}>
              {block.text}
            </h2>
          ) : (
            <p
              className="wrap-anywhere whitespace-pre-line text-muted-foreground"
              key={block.id}
            >
              {block.text}
            </p>
          )
        )}
      </div>
    </>
  );
}
