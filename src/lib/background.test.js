import { describe, expect, it } from "vitest";
import { judgeBackground, readBackground } from "./background.js";

const crop = { x: 300, y: 400, width: 600, height: 800, angle: 0 };

/** A photo of 600 × 800, read at a tenth of its size, with a colour for every place. */
function photo(colourAt) {
  const [width, height] = [60, 80];
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set([...colourAt(x / width, y / height), 255], (y * width + x) * 4);
  return { width: 600, height: 800, pixels: { data, width, height } };
}
const judge = (colourAt, wanted = "white") => judgeBackground(readBackground(crop, photo(colourAt)), wanted);

describe("background", () => {
  it("is measured from black to white", () => {
    expect(readBackground(crop, photo(() => [255, 255, 255])).lightness).toBeCloseTo(100, 0);
    expect(readBackground(crop, photo(() => [0, 0, 0])).lightness).toBeCloseTo(0, 0);
    expect(readBackground(crop, photo(() => [119, 119, 119])).lightness).toBeCloseTo(50, 0);
    expect(readBackground(crop, photo(() => [128, 128, 128])).chroma).toBeLessThan(0.5);
  });

  it("may be light grey in print, and is best white online", () => {
    const grey = () => [200, 200, 200];
    expect(judge(grey, "light").level).toBe("good");
    expect(judge(grey).level).toBe("accepted");
    expect(judge(() => [246, 246, 244])).toMatchObject({ value: "White", level: "good" });
  });

  it("is not right if it is dark or coloured", () => {
    expect(judge(() => [20, 40, 90])).toMatchObject({ value: "Too dark", level: "bad" });
    expect(judge(() => [170, 220, 170])).toMatchObject({ value: "Coloured", level: "bad" });
  });

  it("doesn't mind the head, but notices a shadow on one side", () => {
    expect(judge((x) => (x > 0.2 && x < 0.8 ? [40, 20, 10] : [250, 250, 250])).level).toBe("good");
    expect(judge((x) => (x < 0.5 ? [175, 175, 175] : [250, 250, 250]))).toMatchObject({ value: "Uneven", level: "accepted" });
  });

  it("isn't judged where the photo ends", () => {
    expect(readBackground({ ...crop, x: -400 }, photo(() => [255, 255, 255]))).toBeNull();
  });
});
