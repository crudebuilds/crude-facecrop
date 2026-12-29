import { toPhoto } from "./geometry.js";

/** There is no official number for "light". These limits are our own, in CIELAB lightness from 0 (black) to 100 (white). */
export const LIGHT = { white: 85, light: 65, chroma: 14, spread: 18 };

const SIDE = 320;

/** A small copy of the photo that can be read quickly, again and again while the photo moves. */
export function readPixels(image, { width, height }) {
  const scale = Math.min(1, SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.fillStyle = "#fff"; // like the download, see exportPhoto.js
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function lab(r, g, b) {
  const [R, G, B] = [r, g, b].map((value) => {
    const v = value / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (t * 24389) / 27 / 116 + 16 / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
  return { lightness: 116 * y - 16, chroma: Math.hypot(500 * (x - y), 200 * (y - z)) };
}

const sorted = (values) => values.sort((a, b) => a - b);
const part = (values, share) => values[Math.floor((values.length - 1) * share)];

/**
 * Looks at the two upper corners of the frame, where an ID photo shows neither hair nor shoulders.
 * Gives nothing if the photo doesn't reach there.
 */
export function readBackground(crop, photo) {
  const { data, width, height } = photo.pixels;
  const colours = [];
  let places = 0;
  for (const left of [0.02, 0.86]) {
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 14; j++) {
        places++;
        const point = toPhoto(crop, { x: left + i * 0.015, y: 0.02 + j * 0.015 });
        const x = Math.floor((point.x / photo.width) * width);
        const y = Math.floor((point.y / photo.height) * height);
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const at = (y * width + x) * 4;
        colours.push(lab(data[at], data[at + 1], data[at + 2]));
      }
    }
  }
  if (colours.length < places / 2) return null;

  // Middle values, so that a few strands of hair don't count.
  const lightness = sorted(colours.map((colour) => colour.lightness));
  return {
    lightness: part(lightness, 0.5),
    chroma: part(sorted(colours.map((colour) => colour.chroma)), 0.5),
    spread: part(lightness, 0.8) - part(lightness, 0.2),
  };
}

/** Says what the background is like, for a format that wants it "white" or "light". */
export function judgeBackground({ lightness, chroma, spread }, wanted) {
  if (lightness < LIGHT.light) return { value: "Too dark", level: "bad", hint: "Take the photo in front of a white wall, with light on the wall." };
  if (chroma > LIGHT.chroma) return { value: "Coloured", level: "bad", hint: "Take the photo in front of a white wall." };
  if (spread > LIGHT.spread) return { value: "Uneven", level: "accepted", hint: "A plain wall without shadows works best." };
  if (lightness < LIGHT.white && wanted === "white") return { value: "Light", level: "accepted", hint: "As white as possible is best." };
  return { value: lightness < LIGHT.white ? "Light" : "White", level: "good", hint: "" };
}
