# Crude Facecrop

A small, browser-based image cropper. Choose an aspect ratio or exact pixel dimensions, optionally center the crop on the largest detected face, and download a resized JPEG.

## Requirements

- Node.js 22.12 or newer (Node.js 24 LTS recommended)
- npm 10.9 or newer

## Run locally

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To make a production build:

```sh
npm run build
npm run preview
```

## Docker

The image builds the app with Node.js and serves the static production files with Nginx on port 8080:

```sh
docker build -t crude-facecrop .
docker run --rm -p 8080:8080 crude-facecrop
```

Then open <http://localhost:8080>.

## Privacy

Selected images are opened locally by the browser. Cropping, face detection, and resizing happen on-device; the app does not upload photos or detection results. Face autofocus downloads the MediaPipe WebAssembly runtime from Google's CDN and the BlazeFace model from Hugging Face on first use, so face detection requires an internet connection. MediaPipe also sends runtime diagnostics to Google; those requests do not contain image pixels or face detections.

## Credits

Cropping is powered by [vue-advanced-cropper](https://github.com/advanced-cropper/vue-advanced-cropper), face detection by [MediaPipe Face Detector](https://developers.google.com/edge/mediapipe/solutions/vision/face_detector) (Apache-2.0), and high-quality resizing by [Pica](https://github.com/nodeca/pica).
