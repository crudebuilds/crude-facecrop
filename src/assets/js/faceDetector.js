import { FaceDetector } from "@mediapipe/tasks-vision";

const modelAssetPath =
  "https://huggingface.co/litert-community/MediaPipe-FaceDetector-BlazeFace-Short-Range/resolve/main/blaze_face_short_range.tflite";

let detectorPromise;

export async function detectFaces(image) {
  if (!detectorPromise) {
    detectorPromise = FaceDetector.createFromOptions({
      baseOptions: { modelAssetPath },
      runningMode: "IMAGE",
      minDetectionConfidence: 0.5,
    });
  }

  try {
    const detector = await detectorPromise;
    return detector.detect(image).detections ?? [];
  } catch (error) {
    detectorPromise = undefined;
    throw error;
  }
}
