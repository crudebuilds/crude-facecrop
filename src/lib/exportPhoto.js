import pica from "pica";
import { withDensity } from "./density.js";

const resizer = pica();

// Phones refuse canvases much larger than this. A larger crop is made smaller while it is drawn.
const LARGEST = 4096;

function newCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

function drawCrop(image, crop) {
  const scale = Math.min(1, LARGEST / Math.max(crop.width, crop.height));
  const canvas = newCanvas(crop.width * scale, crop.height * scale);
  const context = canvas.getContext("2d");
  // JPEG has no transparency, and what is missing would turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.translate(canvas.width / 2, canvas.height / 2);
  context.scale(canvas.width / crop.width, canvas.height / crop.height);
  context.rotate(-crop.angle);
  context.drawImage(image, -crop.x, -crop.y);
  return canvas;
}

/** The finished JPEG, with exactly the pixels that the format asks for. */
export async function exportPhoto(image, crop, format) {
  const target = newCanvas(format.width, format.height);
  await resizer.resize(drawCrop(image, crop), target, { filter: "lanczos3", unsharpAmount: 25, unsharpRadius: 1, unsharpThreshold: 1 });
  const blob = await resizer.toBlob(target, "image/jpeg", 0.92);
  if (!format.dpi) return blob;
  return new Blob([withDensity(new Uint8Array(await blob.arrayBuffer()), format.dpi)], { type: "image/jpeg" });
}

export function fileNameFor(name, format) {
  const base = name.replace(/\.[^/.]+$/, "").replace(/[<>:"/\\|?*\x00-\x1F]/g, "-").trim() || "photo";
  return `${base}-${format.width}x${format.height}.jpg`;
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
