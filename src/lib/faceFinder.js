import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import { readFace } from "./geometry.js";

// Larger pictures take longer and don't make the result better.
const LARGEST = 1280;

let landmarker;

/** Loaded with the first photo, because it is large. Everything comes from the app's own server. */
function load() {
  landmarker ??= import("@mediapipe/tasks-vision")
    .then(({ FaceLandmarker }) =>
      FaceLandmarker.createFromOptions(
        { wasmLoaderPath, wasmBinaryPath },
        { baseOptions: { modelAssetPath: `${import.meta.env.BASE_URL}models/face_landmarker.task` }, runningMode: "IMAGE", numFaces: 5 },
      ),
    )
    .catch((error) => {
      landmarker = undefined;
      throw error;
    });
  return landmarker;
}

/** Every face in the photo, the largest first. */
export async function findFaces(image, { width, height }) {
  const finder = await load();
  const scale = Math.min(1, LARGEST / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);

  return finder
    .detect(canvas)
    .faceLandmarks.map((points) => readFace(points.map(({ x, y }) => ({ x: x * width, y: y * height }))))
    .sort((a, b) => b.height - a.height);
}
