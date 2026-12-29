import { expect, it } from "vitest";
import { withDensity } from "./density.js";

const jfif = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xdb]);

it("writes dots per inch, and nothing else", () => {
  const result = withDensity(jfif, 600);
  expect([...result.slice(13, 18)]).toEqual([1, 2, 88, 2, 88]);
  expect([...result.slice(0, 13), ...result.slice(18)]).toEqual([...jfif.slice(0, 13), ...jfif.slice(18)]);
});

it("leaves other files alone", () => {
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0]);
  expect(withDensity(png, 600)).toBe(png);
});
