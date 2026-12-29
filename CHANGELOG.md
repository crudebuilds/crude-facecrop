# Release notes

## 0.1.0

Crude Facecrop has been rebuilt around one job: a photo with the face in the right place, at the exact size.

**New**

- The frame is placed around the face by itself: head size, eye height and centring follow the rules for ID photos, and a tilted head is straightened.
- Formats for online applications (600 × 800 and 1200 × 1600), 35 × 45 mm ID photos to print at 600 dpi, square photos, and your own size.
- Checks for head size, eye height, centring, tilt, background, resolution and edges. Each one says what to change.
- Turn the photo, zoom with two fingers, or use the keyboard.
- A layout for phones.

**Changed**

- The frame is fixed and the photo moves behind it, so the ratio always stays right.
- The face detection now comes with the app. It works without a connection to Google or Hugging Face, and the browser blocks requests to any other server.
- Transparent pictures get a white background instead of a black one.

**Under the hood**

- Vue 3.5, Vite 8 and Tailwind CSS 4. The cropping library is gone.
- Tests for the geometry, the background check and the print resolution. They also run on every push to `main` and `develop`, and on pull requests to them.
- The Docker image is now called `mschwehl/crude-facecrop` instead of `mschwehl/vue-facecrop`. It uses nginx 1.30 and sends compressed files.
