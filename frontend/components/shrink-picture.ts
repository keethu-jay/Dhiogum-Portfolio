/** Shrinks a picture in the browser before it is uploaded. */
export async function shrinkPicture(file: File) {
  const bitmap = await createImageBitmap(file);
  const longSide = Math.max(bitmap.width, bitmap.height);
  const scale = longSide > 2000 ? 2000 / longSide : 1;
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("The picture could not be prepared.");
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const type = file.type === "image/png" ? "image/webp" : "image/jpeg";
  let quality = 0.86;
  let blob = await canvasBlob(canvas, type, quality);
  while (blob.size > 500_000 && quality > 0.5) {
    quality -= 0.08;
    blob = await canvasBlob(canvas, type, quality);
  }

  const extension = type === "image/webp" ? "webp" : "jpg";
  const name = file.name.replace(/\.[^.]+$/, "") || "picture";
  return {
    file: new File([blob], `${name}.${extension}`, { type }),
    width,
    height,
  };
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error("The picture could not be prepared."));
      else resolve(blob);
    }, type, quality);
  });
}
