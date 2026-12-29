import { computed, onScopeDispose, ref, shallowRef } from "vue";
import { readPixels } from "../lib/background.js";
import { checkCrop } from "../lib/checks.js";
import { findFaces } from "../lib/faceFinder.js";
import { centreCrop, fitFace, limited, withRatio } from "../lib/geometry.js";

/** The open photo, the face in it, and the frame that lies on it. `format` is a ref to one of the formats. */
export function usePhoto(format) {
  const photo = shallowRef(null); // { url, name, image, width, height, pixels }
  const face = shallowRef(null);
  const crop = shallowRef(null);
  const message = ref("");
  const isBusy = ref(false);
  let placedByHand = false;
  let latest = 0;

  const ratio = computed(() => format.value.width / format.value.height);
  const checks = computed(() =>
    photo.value ? checkCrop({ crop: crop.value, photo: photo.value, face: face.value, format: format.value }) : [],
  );

  function close() {
    if (photo.value?.url.startsWith("blob:")) URL.revokeObjectURL(photo.value.url);
    photo.value = face.value = crop.value = null;
  }

  /** Puts the frame where the format wants it: round the face, or in the middle if there is none. */
  function place() {
    placedByHand = false;
    crop.value = face.value ? fitFace(face.value, photo.value, ratio.value) : centreCrop(photo.value, ratio.value);
  }

  function adjust(next) {
    placedByHand = true;
    crop.value = limited(next, photo.value);
  }

  function changeRatio() {
    if (!photo.value) return;
    if (placedByHand) crop.value = withRatio(crop.value, ratio.value);
    else place();
  }

  async function open(url, name) {
    const request = ++latest;
    isBusy.value = true;
    message.value = "";
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (request !== latest) return URL.revokeObjectURL(url);
      const size = { width: image.naturalWidth, height: image.naturalHeight };
      const pixels = readPixels(image, size);
      close();
      photo.value = { url, name, image, ...size, pixels };
      place();
    } catch {
      URL.revokeObjectURL(url);
      if (request !== latest) return;
      message.value = "This file can't be opened as a photo. JPG, PNG and WebP work in every browser.";
      isBusy.value = false;
      return;
    }

    try {
      message.value = "Looking for the face…";
      const faces = await findFaces(photo.value.image, photo.value);
      if (request !== latest) return;
      face.value = faces[0] ?? null;
      message.value =
        faces.length === 0 ? "No face found. Place the photo by hand."
        : faces.length > 1 ? `${faces.length} faces found. The frame is on the largest one.`
        : "";
      if (face.value && !placedByHand) place();
    } catch (error) {
      if (request !== latest) return;
      console.error("Face detection failed:", error);
      message.value = "Face detection isn't available. Place the photo by hand.";
    } finally {
      if (request === latest) isBusy.value = false;
    }
  }

  onScopeDispose(close);

  return { photo, face, crop, checks, message, isBusy, ratio, open, place, adjust, changeRatio };
}
