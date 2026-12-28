<template>
  <div class="app-shell">
    <header class="topbar">
      <a class="brand" href="/" aria-label="Facecrop home">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none">
            <path d="M11 4H6a2 2 0 0 0-2 2v5m17-7h5a2 2 0 0 1 2 2v5M4 21v5a2 2 0 0 0 2 2h5m17-7v5a2 2 0 0 1-2 2h-5" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
            <circle cx="16" cy="16" r="4" fill="currentColor" />
          </svg>
        </span>
        <span class="brand-name">facecrop<span>.</span></span>
      </a>

      <div class="topbar-details">
        <span class="privacy-pill">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M10 2.5 4 5v4.2c0 3.8 2.6 6.8 6 8.3 3.4-1.5 6-4.5 6-8.3V5l-6-2.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
            <path d="m7.5 9.8 1.7 1.7 3.5-3.7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          Your photos stay on this device
        </span>
        <span class="edition-label">PHOTO STUDIO&nbsp; / &nbsp;2026</span>
      </div>
    </header>

    <main class="workspace">
      <section class="intro">
        <p class="eyebrow"><span></span> A SIMPLE SPACE TO GET THE FRAME RIGHT</p>
        <h1>Make the frame <span>fit.</span></h1>
        <p class="intro-copy">A thoughtful crop, at exactly the size you need. Your images are processed privately in your browser.</p>
      </section>

      <section class="editor-grid" aria-label="Image crop editor">
        <div class="canvas-card">
          <div class="canvas-heading">
            <div class="section-title">
              <span class="step-number">01</span>
              <div>
                <h2>Crop your image</h2>
                <p>Drag to reposition. Scroll to zoom.</p>
              </div>
            </div>
            <button class="button button-subtle" type="button" @click="openFilePicker">
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M10 13.5V3m0 0L6.5 6.5M10 3l3.5 3.5M4 11.5v3A2.5 2.5 0 0 0 6.5 17h7a2.5 2.5 0 0 0 2.5-2.5v-3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              Change photo
            </button>
            <input
              ref="fileInput"
              class="visually-hidden"
              type="file"
              accept="image/*"
              aria-label="Choose an image"
              @change="handleFileChange"
            >
          </div>

          <div
            class="crop-stage"
            :class="{ 'crop-stage--dragging': isDragging }"
            @dragenter.prevent="isDragging = true"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="handleDrop"
          >
            <Cropper
              v-if="imageUrl"
              :key="cropperKey"
              ref="cropper"
              class="cropper-view"
              :src="imageUrl"
              :stencil-props="stencilProps"
              :auto-zoom="true"
              :move-image="true"
              :resize-image="{ wheel: true }"
              @ready="handleCropperReady"
              @error="handleCropperError"
            />
            <div v-else class="empty-state">
              <span class="empty-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none">
                  <rect x="4" y="5" width="24" height="22" rx="3" stroke="currentColor" stroke-width="1.7" />
                  <circle cx="12" cy="13" r="2.5" stroke="currentColor" stroke-width="1.7" />
                  <path d="m6 24 7-7 4 4 3-3 6 6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </span>
              <h3>Start with a photo</h3>
              <p>Drop an image here, or choose one from your device.</p>
              <button class="button button-primary button-small" type="button" @click="openFilePicker">Choose a photo</button>
            </div>
            <div v-if="isDragging" class="drop-overlay" aria-hidden="true">
              <span>Drop your photo to open it</span>
            </div>
          </div>

          <div class="canvas-footer">
            <div class="file-details">
              <span class="file-status" aria-hidden="true"></span>
              <span class="file-name" :title="fileName">{{ fileName }}</span>
              <span class="file-meta">{{ sourceLabel }}</span>
            </div>
            <div class="canvas-actions">
              <button class="text-button focus-button" type="button" :disabled="!isCropperReady || isAutofocusing" @click="autoFocusFace">
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <circle cx="10" cy="10" r="5.5" stroke="currentColor" stroke-width="1.5" />
                  <circle cx="10" cy="10" r="1.5" fill="currentColor" />
                  <path d="M10 1.5v2m0 13v2m8.5-8.5h-2m-13 0h-2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
                </svg>
                {{ isAutofocusing ? "Finding face…" : "Focus face" }}
              </button>
              <button class="text-button" type="button" :disabled="!isCropperReady" @click="resetCrop">Reset crop</button>
            </div>
          </div>
          <p v-if="faceFocusStatus" class="face-status" role="status" aria-live="polite">{{ faceFocusStatus }}</p>
        </div>

        <aside class="settings-card" aria-label="Crop and export settings">
          <div class="settings-heading">
            <div class="section-title">
              <span class="step-number">02</span>
              <div>
                <h2>Shape &amp; size</h2>
                <p>Choose your output dimensions.</p>
              </div>
            </div>
          </div>

          <div class="setting-block">
            <div class="setting-label-row">
              <h3>Aspect ratio</h3>
              <span>FRAME</span>
            </div>
            <div class="ratio-options" role="group" aria-label="Aspect ratio">
              <button
                v-for="preset in presets"
                :key="preset.id"
                class="ratio-option"
                :class="{ 'ratio-option--selected': aspectPreset === preset.id }"
                type="button"
                :aria-pressed="aspectPreset === preset.id"
                @click="selectPreset(preset)"
              >
                <span class="ratio-shape" :class="`ratio-shape--${preset.id}`" aria-hidden="true"></span>
                <span class="ratio-name">{{ preset.label }}</span>
                <span class="ratio-value">{{ preset.ratio }}</span>
              </button>
            </div>
          </div>

          <div class="setting-block dimension-block">
            <div class="setting-label-row">
              <h3>Output dimensions</h3>
              <span>PIXELS</span>
            </div>
            <div class="dimension-fields">
              <label class="dimension-field">
                <span>Width</span>
                <span class="number-control">
                  <input v-model.number="width" type="number" min="1" max="12000" step="1" inputmode="numeric" @input="markCustom">
                  <span>px</span>
                </span>
              </label>
              <span class="dimension-times" aria-hidden="true">×</span>
              <label class="dimension-field">
                <span>Height</span>
                <span class="number-control">
                  <input v-model.number="height" type="number" min="1" max="12000" step="1" inputmode="numeric" @input="markCustom">
                  <span>px</span>
                </span>
              </label>
            </div>
            <p class="field-hint">The exported image is exactly this size (1–12,000 px).</p>
          </div>

          <div class="export-summary">
            <div>
              <span class="summary-label">EXACT OUTPUT SIZE</span>
              <strong>{{ outputSize }}</strong>
            </div>
            <span class="format-badge">JPG</span>
          </div>

          <p v-if="errorMessage" class="error-message" role="alert">{{ errorMessage }}</p>

          <button class="button button-export" type="button" :disabled="!imageUrl || !isCropperReady || isExporting" @click="downloadImage">
            <span>{{ isExporting ? "Preparing your image…" : "Download crop" }}</span>
            <svg v-if="!isExporting" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 2.5v10m0 0 3.5-3.5M10 12.5 6.5 9M4 13v2.5A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5V13" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span v-else class="loading-indicator" aria-hidden="true"></span>
          </button>

          <div class="privacy-note">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 2.5 4 5v4.2c0 3.8 2.6 6.8 6 8.3 3.4-1.5 6-4.5 6-8.3V5l-6-2.5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
              <path d="m7.5 9.8 1.7 1.7 3.5-3.7" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <p><strong>Private by design.</strong> Face detection is local; MediaPipe sends runtime diagnostics, never your photo.</p>
          </div>
        </aside>
      </section>

      <footer class="page-footer">
        <span>MADE FOR THE RIGHT FRAME.</span>
        <span>YOUR PHOTOS. YOUR DEVICE. YOUR CALL.</span>
      </footer>
    </main>
  </div>
</template>

<script>
import { Cropper } from "vue-advanced-cropper";
import "vue-advanced-cropper/dist/style.css";
import pica from "pica";
import { detectFaces } from "../assets/js/faceDetector";
import sampleImageUrl from "../assets/image/pexels-min-an-713312.jpg";

const imageResizer = pica();

export default {
  name: "ImageCrop",
  components: {
    Cropper,
  },
  data() {
    return {
      imageUrl: sampleImageUrl,
      objectUrl: null,
      fileName: "pexels-min-an-713312.jpg",
      sourceSize: 0,
      isSample: true,
      isDragging: false,
      isExporting: false,
      isCropperReady: false,
      isAutofocusing: false,
      errorMessage: "",
      faceFocusStatus: "",
      shouldAutofocus: true,
      autofocusRequest: 0,
      cropperKey: 0,
      aspectPreset: "portrait",
      width: 600,
      height: 800,
      presets: [
        { id: "portrait", label: "Portrait", ratio: "3:4", width: 600, height: 800 },
        { id: "square", label: "Square", ratio: "1:1", width: 800, height: 800 },
        { id: "landscape", label: "Landscape", ratio: "4:3", width: 800, height: 600 },
      ],
    };
  },
  computed: {
    cropRatio() {
      const width = Number(this.width);
      const height = Number(this.height);
      return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0
        ? width / height
        : undefined;
    },
    stencilProps() {
      return { aspectRatio: this.cropRatio };
    },
    outputSize() {
      return `${this.width || "—"} × ${this.height || "—"} px`;
    },
    sourceLabel() {
      if (this.isSample) return "Included sample photo";
      if (this.sourceSize === 0) return "Image ready";
      return `${(this.sourceSize / (1024 * 1024)).toFixed(1)} MB`;
    },
  },
  beforeUnmount() {
    this.autofocusRequest += 1;
    this.releaseObjectUrl();
  },
  methods: {
    openFilePicker() {
      this.$refs.fileInput?.click();
    },
    handleFileChange(event) {
      const [file] = event.target.files || [];
      this.loadImage(file);
      event.target.value = "";
    },
    handleDrop(event) {
      this.isDragging = false;
      const [file] = event.dataTransfer.files || [];
      this.loadImage(file);
    },
    handleCropperReady() {
      this.isCropperReady = true;
      if (this.shouldAutofocus) {
        this.shouldAutofocus = false;
        this.autoFocusFace();
      }
    },
    handleCropperError() {
      this.isCropperReady = false;
      this.autofocusRequest += 1;
      this.isAutofocusing = false;
      this.faceFocusStatus = "";
      this.errorMessage = "This image could not be opened. Try another image file.";
    },
    loadImage(file) {
      if (!file) return;
      this.errorMessage = "";

      if (file.type && !file.type.startsWith("image/")) {
        this.errorMessage = "Choose an image file to continue.";
        return;
      }

      this.releaseObjectUrl();
      this.objectUrl = URL.createObjectURL(file);
      this.imageUrl = this.objectUrl;
      this.fileName = file.name;
      this.sourceSize = file.size;
      this.isSample = false;
      this.isCropperReady = false;
      this.isAutofocusing = false;
      this.shouldAutofocus = true;
      this.faceFocusStatus = "";
      this.autofocusRequest += 1;
      this.cropperKey += 1;
    },
    releaseObjectUrl() {
      if (this.objectUrl) {
        URL.revokeObjectURL(this.objectUrl);
        this.objectUrl = null;
      }
    },
    selectPreset(preset) {
      this.aspectPreset = preset.id;
      this.width = preset.width;
      this.height = preset.height;
      this.errorMessage = "";
    },
    markCustom() {
      this.aspectPreset = "custom";
      this.errorMessage = "";
    },
    resetCrop() {
      this.$refs.cropper?.reset();
      this.errorMessage = "";
    },
    async autoFocusFace() {
      if (!this.imageUrl || !this.isCropperReady || this.isAutofocusing) return;

      const requestId = ++this.autofocusRequest;
      const imageUrl = this.imageUrl;
      this.isAutofocusing = true;
      this.faceFocusStatus = "Finding a face…";
      this.errorMessage = "";

      try {
        const image = new Image();
        image.src = imageUrl;
        await image.decode();

        const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
        const detectionCanvas = document.createElement("canvas");
        detectionCanvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        detectionCanvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

        const context = detectionCanvas.getContext("2d");
        if (!context) throw new Error("The browser could not prepare the image for face detection.");
        context.drawImage(image, 0, 0, detectionCanvas.width, detectionCanvas.height);

        const detections = await detectFaces(detectionCanvas);
        if (requestId !== this.autofocusRequest || imageUrl !== this.imageUrl) return;

        const [face] = detections
          .filter((detection) => detection.boundingBox)
          .sort((first, second) =>
            second.boundingBox.width * second.boundingBox.height -
            first.boundingBox.width * first.boundingBox.height
          );

        if (!face) {
          this.faceFocusStatus = "No face found. Adjust the crop manually.";
          return;
        }

        const boundingBox = face.boundingBox;
        const result = this.$refs.cropper?.getResult();
        if (!result?.image?.width || !result.image.height) {
          throw new Error("The cropper image is not ready for face positioning.");
        }

        const imageWidth = result.image.width;
        const imageHeight = result.image.height;
        const scaleX = imageWidth / detectionCanvas.width;
        const scaleY = imageHeight / detectionCanvas.height;
        const faceLeft = boundingBox.originX * scaleX;
        const faceTop = boundingBox.originY * scaleY;
        const faceWidth = boundingBox.width * scaleX;
        const faceHeight = boundingBox.height * scaleY;
        const faceCenterX = faceLeft + faceWidth / 2;
        const faceCenterY = faceTop + faceHeight / 2;
        const aspectRatio = this.cropRatio || 3 / 4;
        let cropHeight = Math.min(imageHeight, imageWidth / aspectRatio, faceHeight * 2.5);
        let cropWidth = cropHeight * aspectRatio;

        if (cropWidth > imageWidth) {
          cropWidth = imageWidth;
          cropHeight = cropWidth / aspectRatio;
        }

        const left = Math.max(0, Math.min(imageWidth - cropWidth, faceCenterX - cropWidth / 2));
        const top = Math.max(0, Math.min(imageHeight - cropHeight, faceCenterY - cropHeight * 0.42));

        this.$refs.cropper.setCoordinates({
          left,
          top,
          width: cropWidth,
          height: cropHeight,
        });
        this.faceFocusStatus = "Face centered. Drag to fine-tune.";
      } catch (error) {
        if (requestId !== this.autofocusRequest) return;
        console.error("Face autofocus failed:", error);
        this.faceFocusStatus = "Face focus is unavailable. Adjust the crop manually.";
      } finally {
        if (requestId === this.autofocusRequest) {
          this.isAutofocusing = false;
        }
      }
    },
    async downloadImage() {
      const width = Number(this.width);
      const height = Number(this.height);

      if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
          width < 1 || height < 1 || width > 12000 || height > 12000) {
        this.errorMessage = "Enter a whole-number width and height between 1 and 12,000 pixels.";
        return;
      }

      this.errorMessage = "";
      this.isExporting = true;

      try {
        const result = this.$refs.cropper?.getResult();
        if (!result?.canvas) {
          throw new Error("The crop area is not ready yet.");
        }

        const outputCanvas = document.createElement("canvas");
        outputCanvas.width = width;
        outputCanvas.height = height;

        const resizedCanvas = await imageResizer.resize(result.canvas, outputCanvas, {
          filter: "lanczos3",
          unsharpAmount: 25,
          unsharpRadius: 1,
          unsharpThreshold: 1,
        });
        const blob = await imageResizer.toBlob(resizedCanvas, "image/jpeg", 0.92);
        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        const baseName = this.fileName.replace(/\.[^/.]+$/, "");
        const safeName = baseName.replace(/[<>:"/\\|?*\x00-\x1F]/g, "-").trim() || "facecrop";

        link.href = downloadUrl;
        link.download = `${safeName}-${width}x${height}.jpg`;
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      } catch (error) {
        console.error("Image export failed:", error);
        this.errorMessage = "Could not export this image. Try another photo or output size.";
      } finally {
        this.isExporting = false;
      }
    },
  },
};
</script>
