<script setup>
import { computed, ref, shallowRef, useTemplateRef, watch } from "vue";
import sampleUrl from "./assets/image/pexels-min-an-713312.jpg";
import FormatPicker from "./components/FormatPicker.vue";
import PhotoChecks from "./components/PhotoChecks.vue";
import PhotoStage from "./components/PhotoStage.vue";
import { usePhoto } from "./composables/usePhoto.js";
import { download, exportPhoto, fileNameFor } from "./lib/exportPhoto.js";
import { formats } from "./lib/formats.js";
import { degrees, radians, zoomed } from "./lib/geometry.js";

const format = shallowRef(formats[0]);
const isFormatUsable = ref(true);
const { photo, face, crop, checks, message, isBusy, ratio, open, place, adjust, changeRatio } = usePhoto(format);
watch(ratio, changeRatio);

const headCheck = computed(() => checks.value.find((check) => check.id === "head"));

/* ---------- opening ---------- */
const picker = useTemplateRef("picker");
const isOver = ref(false);

function openFile(file) {
  if (file) open(URL.createObjectURL(file), file.name);
}
function picked(event) {
  openFile(event.target.files[0]);
  event.target.value = "";
}
function dropped(event) {
  isOver.value = false;
  openFile(event.dataTransfer.files[0]);
}

/* ---------- sliders ---------- */
const zoom = computed({
  get: () => Math.log2(photo.value.height / crop.value.height),
  set: (value) => adjust(zoomed(crop.value, (crop.value.height * 2 ** value) / photo.value.height)),
});
const turn = computed({
  get: () => -degrees(crop.value.angle),
  set: (value) => adjust({ ...crop.value, angle: radians(-value) }),
});

/* ---------- saving ---------- */
const isSaving = ref(false);
const saveError = ref("");

async function save() {
  isSaving.value = true;
  saveError.value = "";
  try {
    download(await exportPhoto(photo.value.image, crop.value, format.value), fileNameFor(photo.value.name, format.value));
  } catch (error) {
    console.error("Saving failed:", error);
    saveError.value = "The photo couldn't be saved at this size. Try a smaller one.";
  } finally {
    isSaving.value = false;
  }
}

const mainButton = "cursor-pointer bg-sulphur px-5 py-3 font-semibold text-ink hover:bg-sulphur-light disabled:cursor-default disabled:bg-line disabled:text-ink/60";
const quietButton = "cursor-pointer border border-ink/50 bg-white px-4 py-2 font-semibold text-ink hover:border-ink hover:bg-paper";
</script>

<template>
  <div
    class="flex min-h-dvh flex-col lg:h-dvh lg:flex-row"
    @dragover.prevent="isOver = true"
    @dragleave.self="isOver = false"
    @drop.prevent="dropped"
  >
    <main class="flex flex-col lg:min-w-0 lg:grow">
      <PhotoStage
        class="h-[62svh] min-h-80 lg:h-auto lg:grow"
        :photo
        :face
        :crop
        :format
        :head-level="headCheck?.level"
        :head-label="headCheck?.value"
        @adjust="adjust"
      >
        <div v-if="!photo" class="absolute inset-0 grid place-items-center">
          <div class="flex flex-col items-center gap-3 text-center text-white">
            <button type="button" :class="mainButton" @click="picker.click()">Choose a photo</button>
            <button type="button" class="cursor-pointer px-2 py-1 font-semibold underline underline-offset-4" @click="open(sampleUrl, 'sample.jpg')">Try a sample</button>
          </div>
        </div>
        <div v-if="isOver" class="pointer-events-none absolute inset-0 grid place-items-center bg-petrol/85 text-2xl font-semibold text-white">Drop the photo to open it</div>
        <p v-if="message" class="absolute inset-x-0 bottom-0 bg-ink px-4 py-2 text-center text-white" role="status">{{ message }}</p>
      </PhotoStage>

      <div v-if="photo" class="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-line bg-white px-5 py-3 lg:border-t lg:border-b-0">
        <label class="flex min-w-48 grow items-center gap-3">
          <span class="font-semibold">Zoom</span>
          <input v-model.number="zoom" type="range" min="-1" max="5" step="0.01" class="w-full accent-petrol" :aria-valuetext="`${Math.round(100 * 2 ** zoom)} %`">
        </label>
        <label class="flex min-w-48 grow items-center gap-3">
          <span class="font-semibold">Turn</span>
          <input v-model.number="turn" type="range" min="-30" max="30" step="0.1" class="w-full accent-petrol" :aria-valuetext="`${turn.toFixed(1)} degrees`">
          <span class="w-12 text-right tabular-nums">{{ turn.toFixed(1) }}°</span>
        </label>
        <button type="button" :class="quietButton" @click="place">{{ face ? "Fit to face" : "Fit to photo" }}</button>
      </div>
    </main>

    <aside class="flex flex-col bg-white lg:w-96 lg:shrink-0 lg:border-l lg:border-line">
      <div class="flex flex-col gap-6 p-5 lg:min-h-0 lg:grow lg:overflow-y-auto lg:p-6">
        <div>
          <h1 class="font-mark text-3xl leading-none text-petrol">Crude Facecrop</h1>
          <p class="mt-2">Photos with the face in the right place, at the exact size. They never leave this device.</p>
        </div>

        <div v-if="photo" class="flex items-center justify-between gap-3">
          <span class="truncate" :title="photo.name">{{ photo.name }}</span>
          <button type="button" class="shrink-0" :class="quietButton" @click="picker.click()">Change photo</button>
        </div>
        <input ref="picker" type="file" accept="image/*" class="hidden" @change="picked">

        <FormatPicker v-model="format" v-model:usable="isFormatUsable" />
        <PhotoChecks v-if="photo" :checks :aria-busy="isBusy" />
      </div>

      <div class="sticky bottom-0 border-t border-line bg-white p-5 lg:px-6">
        <button type="button" class="w-full" :class="mainButton" :disabled="!photo || !isFormatUsable || isSaving" @click="save">
          {{ isSaving ? "Saving…" : "Download JPG" }}
        </button>
        <p v-if="saveError" class="mt-2 text-bad" role="alert">{{ saveError }}</p>
      </div>
    </aside>
  </div>
</template>
