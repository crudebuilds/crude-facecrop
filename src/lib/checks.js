import { judgeBackground, readBackground } from "./background.js";
import { degrees, isFilled, RULES, toFrame } from "./geometry.js";

const percent = (part) => `${Math.round(part * 100)} %`;

/** What is right and wrong with a crop. The level is "good", "accepted" or "bad"; the hint says what to do. */
export function checkCrop({ crop, photo, face, format }) {
  const checks = [];

  if (format.face && face) {
    const head = face.height / crop.height;
    const { min, max, leastAccepted, mostAccepted } = RULES.head;
    checks.push({
      id: "head",
      name: "Head size",
      value: format.printHeight ? `${Math.round(head * format.printHeight)} mm` : percent(head),
      level: head >= min && head <= max ? "good" : head >= leastAccepted && head <= mostAccepted ? "accepted" : "bad",
      hint: head < min ? "Zoom in a little." : head > max ? "Zoom out a little." : "",
    });

    const eyes = toFrame(crop, face.eyes).y;
    checks.push({
      id: "eyes",
      name: "Eye height",
      value: `${percent(eyes)} from the top`,
      level: eyes >= RULES.eyes.min && eyes <= RULES.eyes.max ? "good" : "bad",
      hint: eyes < RULES.eyes.min ? "Move the photo down." : eyes > RULES.eyes.max ? "Move the photo up." : "",
    });

    const centre = toFrame(crop, face.centre).x;
    const off = Math.round((centre - 0.5) * 100);
    checks.push({
      id: "centre",
      name: "Centred",
      value: off === 0 ? "In the middle" : `${Math.abs(off)} % too far ${off < 0 ? "left" : "right"}`,
      level: centre >= RULES.centre.min && centre <= RULES.centre.max ? "good" : "bad",
      hint: centre < RULES.centre.min ? "Move the photo right." : centre > RULES.centre.max ? "Move the photo left." : "",
    });

    const tilt = degrees(face.angle - crop.angle);
    const by = Math.abs(tilt);
    checks.push({
      id: "tilt",
      name: "Head upright",
      value: `${Math.round(by)}° tilted`,
      level: by <= RULES.tilt.good ? "good" : by <= RULES.tilt.accepted ? "accepted" : "bad",
      hint: by <= RULES.tilt.good ? "" : `Turn the photo to the ${tilt > 0 ? "left" : "right"}.`,
    });
  }

  const background = format.background && face && photo.pixels ? readBackground(crop, photo) : null;
  if (background) checks.push({ id: "background", name: "Background", ...judgeBackground(background, format.background) });

  const enlarged = format.height / crop.height;
  checks.push({
    id: "pixels",
    name: "Resolution",
    value: `${Math.round(crop.width)} × ${Math.round(crop.height)} px`,
    level: enlarged <= 1.005 ? "good" : enlarged <= 1.25 ? "accepted" : "bad",
    hint: enlarged <= 1.005 ? "" : `Gets enlarged ${enlarged.toFixed(1)} times. A larger photo would be sharper.`,
  });

  const filled = isFilled(crop, photo);
  checks.push({
    id: "edges",
    name: "Edges",
    value: filled ? "Photo fills the frame" : "Photo ends inside the frame",
    level: filled ? "good" : "bad",
    hint: filled ? "" : "The gap would be white. Zoom in or move the photo.",
  });

  return checks;
}
