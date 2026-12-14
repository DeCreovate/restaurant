"use client";

import { useState, type ChangeEvent } from "react";

/** Shrinks large phone photos in the browser before they are uploaded. */
async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
  return blob ? new File([blob], "photo.webp", { type: blob.type }) : file;
}

export function ImageInput({ name, label, currentId }: { name: string; label: string; currentId: string | null }) {
  const [note, setNote] = useState("");

  async function onChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const transfer = new DataTransfer();
      transfer.items.add(await shrink(file));
      input.files = transfer.files;
      setNote("Photo ready to save.");
    } catch {
      input.value = "";
      setNote("That file could not be read as a picture.");
    }
  }

  return (
    <div>
      <label className="label">{label}<input type="file" name={name} accept="image/jpeg,image/png,image/webp" className="field" onChange={onChange} /></label>
      <p role="status" className="text-base text-smoke">{note}</p>
      {currentId && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/images/${currentId}`} alt="Current" className="mt-2 h-28 rounded-md object-cover" />
      )}
    </div>
  );
}
