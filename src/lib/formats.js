const mm = (length, dpi) => Math.round((length / 25.4) * dpi);

/**
 * What can be downloaded. `face` says that the rules for ID photos apply, see geometry.js.
 * `background` says how light it should be, see background.js.
 * Width and height are always the pixels of the file.
 */
export const formats = [
  { id: "online", name: "Online application", note: "3:4", width: 600, height: 800, face: true, background: "white" },
  { id: "large", name: "Online, high resolution", note: "3:4", width: 1200, height: 1600, face: true, background: "white" },
  {
    id: "print",
    name: "ID photo to print",
    note: "35 × 45 mm, 600 dpi",
    width: mm(35, 600),
    height: mm(45, 600),
    printHeight: 45,
    dpi: 600,
    face: true,
    background: "light",
  },
  { id: "square", name: "Square", note: "1:1", width: 800, height: 800, face: false },
];

export const MAX_SIDE = 12000;

export const isSide = (value) => Number.isSafeInteger(value) && value >= 1 && value <= MAX_SIDE;
