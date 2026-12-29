/** Writes into a JPEG how many dots per inch it has, so that it prints at the right size. The picture itself stays as it is. */
export function withDensity(bytes, dpi) {
  const isJfif =
    bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff && bytes[3] === 0xe0 &&
    String.fromCharCode(...bytes.slice(6, 11)) === "JFIF\0";
  if (!isJfif) return bytes;

  const result = bytes.slice();
  result.set([1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255], 13);
  return result;
}
