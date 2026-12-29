# Crude Facecrop

Crops a photo so that the face sits where an application or ID photo needs it, and saves it as a JPG with exactly the right number of pixels. It runs in the browser, and the photo never leaves your device.

![A portrait in the frame, with the measured head size beside it, the formats, and the checks](doc/media/screenshot.jpg)

## What it does

- **Finds the face** and places the frame around it: head size, eye height and centring, and it straightens a tilted head.
- **Keeps the ratio.** The frame is fixed. You move, zoom and turn the photo behind it, with the mouse, two fingers, the arrow keys or the sliders.
- **Checks the result** while you work and says what to change.
- **Saves the exact size.** It tells you when a photo is too small and would be enlarged.

| Format | Pixels | Ratio |
| --- | --- | --- |
| Online application | 600 × 800 | 3:4 |
| Online, high resolution | 1200 × 1600 | 3:4 |
| ID photo to print | 827 × 1063 | 35 × 45 mm at 600 dpi |
| Square | 800 × 800 | 1:1 |
| Own size | up to 12000 × 12000 | any |

## What the checks mean

The limits follow the template for German ID photos and the technical guideline [BSI TR-03121](https://www.bsi.bund.de/EN/Themen/Unternehmen-und-Organisationen/Standards-und-Zertifizierung/Technische-Richtlinien/TR-nach-Thema-sortiert/tr03121/tr-03121.html):

| Check | Fine | Still accepted |
| --- | --- | --- |
| Head size, chin to crown | 70 to 80 % of the height | 60 to 89 % |
| Eye height, from the top | 30 to 50 % | |
| Middle of the face, from the left | 45 to 55 % | |
| Tilt of the head | up to 2° | up to 8° |

The app also looks at the background in the upper corners of the frame. It should be plain and white for an online application, and plain and light for a printed photo. There is no official number for that, so the limits in [background.js](src/lib/background.js) are our own. The app only tells you; it doesn't change the background.

The crown is hidden by the hair, so the app estimates it from the eyes and the chin. Look at the upper dashed line before you download.

The app doesn't judge the light on the face, the expression or glasses. German passport and ID card offices have only taken digital photos made there or sent by a photographer since May 2025, so the print format is for everything else that needs a paper photo.

## Run it

With Docker, then open <http://localhost:8080>:

```sh
docker run --rm -p 8080:8080 mschwehl/crude-facecrop
```

To build the image yourself:

```sh
docker build -t crude-facecrop .
docker run --rm -p 8080:8080 crude-facecrop
```

With Node.js 22.12 or newer:

```sh
npm ci
npm run dev
```

`npm test` runs the tests. `npm run build` writes the finished app to `dist`, which any web server can serve from the root of a domain.

## Privacy

Opening, face detection, cropping and saving all happen in the browser. The face detection and its model come from the app's own server, not from a third party. A content security policy in [index.html](index.html) makes the browser refuse every connection to another server, which also stops the usage statistics that MediaPipe would send to Google.

## Built with

[Vue](https://vuejs.org), [Vite](https://vite.dev) and [Tailwind CSS](https://tailwindcss.com). The face is found by [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) (library and model: Apache-2.0), and [Pica](https://github.com/nodeca/pica) (MIT) does the resizing. The fonts are [Barlow](src/assets/fonts/OFL-Barlow.txt) and [Workbench](src/assets/fonts/OFL-Workbench.txt) (OFL-1.1). The sample photo is by Min An on Pexels.
