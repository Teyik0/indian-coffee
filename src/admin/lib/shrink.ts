/** Enough for a photo that fills a screen, and well under what a request may weigh. */
const LONGEST_SIDE = 2000;
const QUALITY = 0.85;
const EXTENSION = /\.[^.]+$/u;

/** The photo as a JPEG a site can show, upright. Null when it is no image. */
export async function shrink(file: File): Promise<File | null> {
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(
      1,
      LONGEST_SIDE / Math.max(image.width, image.height)
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      return null;
    }
    // A JPEG has no transparency: what is see-through would turn black.
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const { promise, resolve } = Promise.withResolvers<Blob | null>();
    canvas.toBlob(resolve, "image/jpeg", QUALITY);
    const blob = await promise;
    return (
      blob &&
      new File([blob], `${file.name.replace(EXTENSION, "")}.jpg`, {
        type: blob.type,
      })
    );
  } catch {
    return null;
  }
}
