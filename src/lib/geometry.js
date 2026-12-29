/**
 * Where the frame lies on the photo.
 *
 * A crop is { x, y, width, height, angle }: its centre, its size in pixels of the photo, and how far it is turned clockwise (radians).
 * "In the frame" means from 0 to 1, from the left and from the top.
 */

/** ID photos: the template for German ID photos, and the limits of BSI TR-03121 for facial images. All are parts of the frame. */
export const RULES = {
  // Chin to crown, without the hair: 32 to 36 of 45 mm. Between 27 and 40 mm it is still accepted.
  head: { min: 0.7, max: 0.8, leastAccepted: 0.6, mostAccepted: 0.89 },
  eyes: { min: 0.3, max: 0.5 },
  centre: { min: 0.45, max: 0.55 },
  tilt: { good: 2, accepted: 8 },
};

const TARGET = { head: 0.75, chin: 0.81 };

/** The crown is under the hair, so it is estimated: the eyes are halfway between it and the chin. */
export const CROWN = 1;

const add = (a, b, by = 1) => ({ x: a.x + b.x * by, y: a.y + b.y * by });
const dot = (a, b) => a.x * b.x + a.y * b.y;
const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const axes = (angle) => ({
  right: { x: Math.cos(angle), y: Math.sin(angle) },
  down: { x: -Math.sin(angle), y: Math.cos(angle) },
});

export const degrees = (radians) => (radians * 180) / Math.PI;
export const radians = (degrees) => (degrees * Math.PI) / 180;

export function toFrame(crop, point) {
  const { right, down } = axes(crop.angle);
  const from = add(point, crop, -1);
  return { x: dot(from, right) / crop.width + 0.5, y: dot(from, down) / crop.height + 0.5 };
}

export function toPhoto(crop, point) {
  const { right, down } = axes(crop.angle);
  return add(add({ x: crop.x, y: crop.y }, right, (point.x - 0.5) * crop.width), down, (point.y - 0.5) * crop.height);
}

/** Whether there is photo everywhere in the frame. Half a pixel may be missing, which nobody can see. */
export function isFilled(crop, photo) {
  return [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ].every(([x, y]) => {
    const corner = toPhoto(crop, { x, y });
    return corner.x >= -0.5 && corner.y >= -0.5 && corner.x <= photo.width + 0.5 && corner.y <= photo.height + 0.5;
  });
}

/** Takes MediaPipe's 478 face landmarks, in pixels of the photo. */
export function readFace(landmarks) {
  const [left, right] = [landmarks[468], landmarks[473]].sort((a, b) => a.x - b.x);
  const eyes = middle(left, right);
  const angle = Math.atan2(right.y - left.y, right.x - left.x);
  const { down } = axes(angle);
  const chin = landmarks[152];
  const eyesToChin = dot(add(chin, eyes, -1), down);
  return {
    eyes,
    chin,
    crown: add(eyes, down, -eyesToChin * CROWN),
    centre: middle(eyes, landmarks[2]), // between the eyes and the foot of the nose
    angle,
    height: eyesToChin * (1 + CROWN),
  };
}

/** The largest upright frame in the middle of the photo. */
export function centreCrop(photo, ratio) {
  const height = Math.min(photo.height, photo.width / ratio);
  return { x: photo.width / 2, y: photo.height / 2, width: height * ratio, height, angle: 0 };
}

function faceCrop(face, ratio, head, chin) {
  const { right, down } = axes(face.angle);
  const height = face.height / head;
  const across = dot(face.centre, right);
  const along = dot(face.chin, down) - (chin - 0.5) * height;
  const centre = add(add({ x: 0, y: 0 }, right, across), down, along);
  return { ...centre, width: height * ratio, height, angle: face.angle };
}

/** The frame an ID photo needs. If the photo ends too close to the head, it looks for the best frame that is still allowed. */
export function fitFace(face, photo, ratio) {
  const heads = [0.75, 0.76, 0.77, 0.78, 0.79, 0.8, 0.82, 0.84, 0.86, 0.88];
  const shifts = [0, -0.01, 0.01, -0.02, 0.02, -0.03, 0.03, -0.04, 0.04, -0.05, 0.05, 0.06, 0.07, 0.08];
  for (const head of heads) {
    for (const shift of shifts) {
      const crop = faceCrop(face, ratio, head, TARGET.chin + shift);
      const eyes = toFrame(crop, face.eyes).y;
      if (eyes < RULES.eyes.min || eyes > RULES.eyes.max || toFrame(crop, face.crown).y < 0) continue;
      if (isFilled(crop, photo)) return crop;
    }
  }
  return faceCrop(face, ratio, TARGET.head, TARGET.chin);
}

export const withRatio = (crop, ratio) => ({ ...crop, width: crop.height * ratio });

/** Moves the photo by a part of the frame. */
export const moved = (crop, x, y) => ({ ...crop, ...toPhoto(crop, { x: 0.5 - x, y: 0.5 - y }) });

/** Makes the photo larger by a factor, and keeps one place of the frame where it is. */
export function zoomed(crop, factor, at = { x: 0.5, y: 0.5 }) {
  const fixed = toPhoto(crop, at);
  const next = { ...crop, width: crop.width / factor, height: crop.height / factor };
  return { ...next, ...add(next, add(fixed, toPhoto(next, at), -1)) };
}

/** Keeps the middle of the frame on the photo, and its size within reason. */
export function limited(crop, photo) {
  const largest = Math.max(photo.width, photo.height) * 2;
  const height = Math.min(largest, Math.max(24, crop.height));
  return {
    ...crop,
    x: Math.min(photo.width, Math.max(0, crop.x)),
    y: Math.min(photo.height, Math.max(0, crop.y)),
    width: (crop.width / crop.height) * height,
    height,
  };
}
