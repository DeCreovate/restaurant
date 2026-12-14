import { db } from "@/server/db";

const MAX_BYTES = 2 * 1024 * 1024;

/** Reads the first bytes of a file, so a renamed file cannot pass as a picture. */
export function detectImageType(data: Uint8Array): string | null {
  const text = (from: number, to: number) => String.fromCharCode(...data.slice(from, to));
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "image/jpeg";
  if (data[0] === 0x89 && text(1, 4) === "PNG") return "image/png";
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Saves an uploaded picture and returns its id, or null when no file was chosen. */
export async function saveImage(file: FormDataEntryValue | null): Promise<string | null> {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_BYTES) throw new Error("The picture must be smaller than 2 MB.");
  const data = new Uint8Array(await file.arrayBuffer());
  const mimeType = detectImageType(data);
  if (!mimeType) throw new Error("Upload a JPG, PNG or WebP picture.");
  const image = await db.image.create({ data: { data, mimeType }, select: { id: true } });
  return image.id;
}

/** Removes a picture that nothing uses any more. */
export async function removeImageIfUnused(id: string | null) {
  if (!id) return;
  const [meals, settings] = await Promise.all([
    db.menuItem.count({ where: { imageId: id } }),
    db.settings.count({ where: { OR: [{ heroImageId: id }, { logoImageId: id }] } }),
  ]);
  if (!meals && !settings) await db.image.deleteMany({ where: { id } });
}
