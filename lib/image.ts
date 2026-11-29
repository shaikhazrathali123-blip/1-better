"use client";

/** Compress to max 1080px on the long edge, JPEG ~0.8. No filters. */
export async function compressImage(file: File, max = 1080, quality = 0.8): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file));
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unsupported");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Compression failed"))), "image/jpeg", quality),
  );
}

/** Centre-crop to a square and scale to `size` px. For profile photos. */
export async function squareImage(file: File, size = 512, quality = 0.85): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file));
  const side = Math.min(bitmap.width, bitmap.height);
  const out = Math.min(size, side);
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unsupported");
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, out, out);
  bitmap.close?.();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't read that photo"))), "image/jpeg", quality),
  );
}

/** Signed direct upload to Cloudinary. Returns the secure URL. */
export async function uploadToCloudinary(blob: Blob, kind: "proof" | "avatar" = "proof"): Promise<string> {
  const signRes = await fetch(`/api/upload/sign${kind === "avatar" ? "?kind=avatar" : ""}`, { method: "POST" });
  if (!signRes.ok) throw new Error("Uploads aren't configured yet.");
  const { cloudName, apiKey, timestamp, signature, folder } = (await signRes.json()) as Record<string, string>;
  const form = new FormData();
  form.append("file", blob, "proof.jpg");
  form.append("api_key", apiKey!);
  form.append("timestamp", timestamp!);
  form.append("signature", signature!);
  form.append("folder", folder!);
  const up = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: "POST", body: form });
  if (!up.ok) throw new Error("Upload failed. Try again.");
  const json = (await up.json()) as { secure_url?: string };
  if (!json.secure_url) throw new Error("Upload failed. Try again.");
  return json.secure_url;
}
