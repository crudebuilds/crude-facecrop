import { describe, expect, it } from "vitest";
import { checkCrop } from "./checks.js";
import { formats } from "./formats.js";
import { centreCrop, CROWN, fitFace, isFilled, limited, moved, radians, readFace, toFrame, toPhoto, withRatio, zoomed } from "./geometry.js";

const photo = { width: 3000, height: 4000 };
const format = (id) => formats.find((f) => f.id === id);
const ratio = (f) => f.width / f.height;

/** A face as MediaPipe would report it: eyes 260 px apart, the chin 440 px below them, turned round the point between the eyes. */
function landmarks({ x = 1500, y = 1700, tilt = 0, size = 1 } = {}) {
  const at = (dx, dy) => {
    const a = radians(tilt);
    return { x: x + size * (dx * Math.cos(a) - dy * Math.sin(a)), y: y + size * (dx * Math.sin(a) + dy * Math.cos(a)) };
  };
  return Object.assign([], { 468: at(-130, 0), 473: at(130, 0), 152: at(0, 440), 2: at(0, 190) });
}

const levels = (crop, face, f, of = photo) =>
  Object.fromEntries(checkCrop({ crop, photo: of, face, format: f }).map((check) => [check.id, check.level]));
const allGood = { head: "good", eyes: "good", centre: "good", tilt: "good", pixels: "good", edges: "good" };

describe("formats", () => {
  it("have the ratios that are asked for", () => {
    expect(ratio(format("online"))).toBe(3 / 4);
    expect([format("online").width, format("online").height]).toEqual([600, 800]);
    expect(ratio(format("large"))).toBe(3 / 4);
    expect([format("print").width, format("print").height]).toEqual([827, 1063]);
    expect(ratio(format("print"))).toBeCloseTo(35 / 45, 3);
  });
});

describe("frame and photo", () => {
  it("lead back to the same place, turned or not", () => {
    for (const angle of [0, 0.3, -1.2]) {
      const crop = { x: 700, y: 900, width: 600, height: 800, angle };
      const there = toFrame(crop, toPhoto(crop, { x: 0.2, y: 0.9 }));
      expect(there.x).toBeCloseTo(0.2);
      expect(there.y).toBeCloseTo(0.9);
    }
  });

  it("notice a corner outside", () => {
    expect(isFilled(centreCrop(photo, 3 / 4), photo)).toBe(true);
    expect(isFilled({ ...centreCrop(photo, 3 / 4), angle: 0.05 }, photo)).toBe(false);
  });
});

describe("a face", () => {
  it("is measured without its tilt", () => {
    for (const tilt of [0, 12, -25]) {
      const face = readFace(landmarks({ tilt }));
      expect(face.height).toBeCloseTo(440 * (1 + CROWN));
      expect(face.angle).toBeCloseTo(radians(tilt));
    }
  });

  it.each(["online", "large", "print"])("fits the rules for %s", (id) => {
    const f = format(id);
    for (const tilt of [0, 7, -15]) {
      const face = readFace(landmarks({ tilt, size: 1.5 }));
      const crop = fitFace(face, photo, ratio(f));
      expect(crop.width / crop.height).toBeCloseTo(ratio(f), 10);
      expect(levels(crop, face, f)).toEqual(allGood);
    }
  });

  it("near the edge gets a frame that stays on the photo", () => {
    const face = readFace(landmarks({ y: 540 }));
    const crop = fitFace(face, photo, 3 / 4);
    expect(isFilled(crop, photo)).toBe(true);
    expect(levels(crop, face, format("online"))).toEqual(allGood);
  });

  it("without room around it says so", () => {
    const small = { width: 600, height: 800 };
    const face = readFace(landmarks({ x: 100, y: 350, size: 0.6 }));
    expect(levels(fitFace(face, small, 3 / 4), face, format("online"), small).edges).toBe("bad");
  });
});

describe("checks", () => {
  const face = readFace(landmarks());
  const crop = fitFace(face, photo, 3 / 4);
  const online = format("online");
  const hint = (changed, id) => checkCrop({ crop: changed, photo, face, format: online }).find((check) => check.id === id).hint;

  it("say which way to go, and going there helps", () => {
    const low = moved(crop, 0, 0.2);
    expect(hint(low, "eyes")).toBe("Move the photo up.");
    expect(toFrame(moved(low, 0, -0.1), face.eyes).y).toBeLessThan(toFrame(low, face.eyes).y);

    const left = moved(crop, -0.1, 0);
    expect(hint(left, "centre")).toBe("Move the photo right.");
    expect(levels(moved(left, 0.1, 0), face, online)).toEqual(allGood);

    expect(hint(zoomed(crop, 0.7), "head")).toBe("Zoom in a little.");
    expect(hint(zoomed(crop, 1.15), "head")).toBe("Zoom out a little.");
  });

  it("know the tolerated head sizes: 27 and 40 of 45 mm", () => {
    const head = (part) => levels(zoomed(crop, part / 0.75), face, online).head;
    expect([0.59, 0.61, 0.69, 0.71, 0.79, 0.81, 0.88, 0.9].map(head)).toEqual([
      "bad", "accepted", "accepted", "good", "good", "accepted", "accepted", "bad",
    ]);
  });

  it("notice enlarging", () => {
    expect(levels({ ...crop, width: 300, height: 400 }, face, online).pixels).toBe("bad");
  });

  it("leave out the rules for faces where they don't apply", () => {
    expect(Object.keys(levels(crop, face, format("square")))).toEqual(["pixels", "edges"]);
  });
});

describe("moving", () => {
  const crop = { x: 1500, y: 2000, width: 900, height: 1200, angle: 0.2 };

  it("keeps the ratio, whatever happens", () => {
    let c = crop;
    for (let i = 0; i < 40; i++) c = limited(moved(zoomed(c, i % 3 ? 1.4 : 0.3, { x: 0.1, y: 0.8 }), 0.3, -0.2), photo);
    expect(c.width / c.height).toBeCloseTo(3 / 4, 10);
    expect(withRatio(c, 7 / 9).width / c.height).toBeCloseTo(7 / 9, 10);
  });

  it("zooms round the place that is pointed at", () => {
    const at = { x: 0.2, y: 0.7 };
    const [before, after] = [toPhoto(crop, at), toPhoto(zoomed(crop, 2, at), at)];
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });
});
