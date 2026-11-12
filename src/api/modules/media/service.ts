import { sql } from "drizzle-orm";
import { problem } from "elysia";
import { type DatabaseTransaction, db } from "@/api/lib/db";
import { getUploadThing } from "@/api/lib/uploadthing";
import { homeContent } from "@/db/schema/content";
import { galleryEntries } from "@/db/schema/gallery";
import { mediaAssets } from "@/db/schema/media";
import { menuCategories, menuItems } from "@/db/schema/menu";
import { outboxJobs } from "@/db/schema/system";
import { sha256 } from "../shared";
import type { MediaVariant } from "./model";

const variants = [
  { name: "thumb", quality: 74, width: 320 },
  { name: "medium", quality: 80, width: 768 },
  { name: "large", quality: 84, width: 1440 },
] as const;

const FILE_EXTENSION_PATTERN = /\.[^.]+$/;

function safeName(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9.-]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLocaleLowerCase();
}

export const mediaService = {
  /**
   * Whether anything still points at the asset. Callers must hold the asset
   * row lock (`FOR UPDATE`): a concurrent insert of a referencing row takes a
   * key-share lock on it and therefore waits for the caller's transaction.
   */
  async isReferenced(tx: DatabaseTransaction, mediaId: string) {
    const [row] = await tx.execute<{ referenced: boolean }>(sql`
      select
        exists(select 1 from ${galleryEntries} where ${galleryEntries.mediaId} = ${mediaId})
        or exists(select 1 from ${menuItems} where ${menuItems.mediaId} = ${mediaId})
        or exists(select 1 from ${menuCategories} where ${menuCategories.mediaId} = ${mediaId})
        or exists(
          select 1 from ${homeContent}
          where ${homeContent.heroMediaId} = ${mediaId}
            or ${homeContent.storyMediaId} = ${mediaId}
        ) as referenced
    `);
    return row?.referenced === true;
  },

  async enqueueDelete(
    tx: DatabaseTransaction,
    keys: string[],
    dedupeKey: string
  ) {
    if (keys.length === 0) {
      return;
    }
    await tx
      .insert(outboxJobs)
      .values({ dedupeKey, kind: "MEDIA_DELETE", payload: { keys } })
      .onConflictDoNothing({ target: outboxJobs.dedupeKey });
  },

  async upload(file: File, alt: string) {
    if (file.size > 15 * 1024 * 1024) {
      return problem(422, {
        code: "IMAGE_TOO_LARGE",
        detail: "L’image ne doit pas dépasser 15 Mo.",
      });
    }
    const client = await getUploadThing();
    if (!client) {
      return problem(409, {
        code: "MEDIA_NOT_CONFIGURED",
        detail: "UploadThing doit être configuré pour envoyer une image.",
      });
    }
    const uploadClient = client;

    const source = await file.arrayBuffer();
    const probe = new Bun.Image(source, {
      autoOrient: true,
      maxPixels: 40_000_000,
    });
    const [metadata, placeholder, checksum] = await Promise.all([
      probe.metadata(),
      probe.placeholder(),
      sha256(source),
    ]);
    if (!metadata.format) {
      return problem(422, {
        code: "INVALID_IMAGE",
        detail: "Le fichier ne contient pas une image reconnue.",
      });
    }

    const prepared = await Promise.all(
      variants.map(async (variant) => {
        const pipeline = new Bun.Image(source, {
          autoOrient: true,
          maxPixels: 40_000_000,
        })
          .resize(variant.width, undefined, {
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: variant.quality });
        const [bytes, outputMetadata] = await Promise.all([
          pipeline.bytes(),
          pipeline.metadata(),
        ]);
        return {
          definition: variant,
          file: new File(
            [new Uint8Array(bytes).buffer],
            `${safeName(file.name.replace(FILE_EXTENSION_PATTERN, ""))}-${variant.name}.webp`,
            { type: "image/webp" }
          ),
          metadata: outputMetadata,
        };
      })
    );

    const results = await client.uploadFiles(
      prepared.map((entry) => entry.file)
    );
    const successfulKeys = results.flatMap(({ data }) =>
      data ? [data.key] : []
    );
    async function cleanupUploaded() {
      if (successfulKeys.length === 0) {
        return;
      }
      const cleanup = await uploadClient.deleteFiles(successfulKeys);
      if (!cleanup.success) {
        await db.insert(outboxJobs).values({
          // Each failed upload leaves its own keys behind: never dedupe them.
          dedupeKey: `compensate:${checksum}:${Bun.randomUUIDv7()}`,
          kind: "MEDIA_DELETE",
          payload: { keys: successfulKeys },
        });
      }
    }
    if (results.some((result) => result.error || !result.data)) {
      await cleanupUploaded();
      return problem(502, {
        code: "UPLOAD_FAILED",
        detail: "Une variante de l’image n’a pas pu être envoyée.",
      });
    }

    const uploaded = prepared.map((entry, index) => {
      const data = results[index]?.data;
      if (!data) {
        return null;
      }
      return {
        bytes: entry.file.size,
        height: entry.metadata.height,
        key: data.key,
        url: data.ufsUrl,
        width: entry.metadata.width,
      } satisfies MediaVariant;
    });
    if (uploaded.some((entry) => entry === null)) {
      await cleanupUploaded();
      return problem(502, {
        code: "UPLOAD_FAILED",
        detail: "Réponse UploadThing incomplète.",
      });
    }

    let row: typeof mediaAssets.$inferSelect | undefined;
    try {
      const [created] = await db
        .insert(mediaAssets)
        .values({
          alt,
          checksum,
          largeBytes: uploaded[2]?.bytes ?? 0,
          largeHeight: uploaded[2]?.height ?? 0,
          largeKey: uploaded[2]?.key ?? "",
          largeUrl: uploaded[2]?.url ?? "",
          largeWidth: uploaded[2]?.width ?? 0,
          mediumBytes: uploaded[1]?.bytes ?? 0,
          mediumHeight: uploaded[1]?.height ?? 0,
          mediumKey: uploaded[1]?.key ?? "",
          mediumUrl: uploaded[1]?.url ?? "",
          mediumWidth: uploaded[1]?.width ?? 0,
          placeholder,
          sourceName: file.name,
          thumbBytes: uploaded[0]?.bytes ?? 0,
          thumbHeight: uploaded[0]?.height ?? 0,
          thumbKey: uploaded[0]?.key ?? "",
          thumbUrl: uploaded[0]?.url ?? "",
          thumbWidth: uploaded[0]?.width ?? 0,
        })
        .onConflictDoNothing({ target: mediaAssets.checksum })
        .returning();
      row = created;
    } catch (error) {
      await cleanupUploaded();
      throw error;
    }
    if (!row) {
      await cleanupUploaded();
      return problem(409, {
        code: "DUPLICATE_MEDIA",
        detail: "Cette image existe déjà dans la médiathèque.",
      });
    }
    return row;
  },
};
