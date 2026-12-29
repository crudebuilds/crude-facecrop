<script setup>
import { computed, reactive, watch, watchEffect } from "vue";
import { formats, isSide, MAX_SIDE } from "../lib/formats.js";

const format = defineModel({ type: Object, required: true });
/** False while the numbers for the own size make no sense. The format then stays at the last good one. */
const isUsable = defineModel("usable", { type: Boolean, default: true });

const own = reactive({ width: 600, height: 800 });
const isOwn = computed(() => format.value.id === "own");
const isValid = computed(() => isSide(own.width) && isSide(own.height));
watchEffect(() => (isUsable.value = !isOwn.value || isValid.value));
const ownFormat = () => ({ id: "own", name: "Own size", width: own.width, height: own.height, face: false });

function chooseOwn() {
  Object.assign(own, { width: format.value.width, height: format.value.height });
  format.value = ownFormat();
}

watch(own, () => {
  if (isOwn.value && isValid.value) format.value = ownFormat();
});

const row = "flex cursor-pointer items-center gap-3 px-3 py-2.5 has-checked:bg-petrol has-checked:text-white has-focus-visible:outline-4 has-focus-visible:outline-offset-1 has-focus-visible:outline-sulphur";
const shape = ({ width, height }) => {
  const scale = 26 / Math.max(width, height);
  return { width: `${width * scale}px`, height: `${height * scale}px` };
};
</script>

<template>
  <fieldset>
    <legend class="mb-2 text-lg font-semibold">Format</legend>
    <div class="divide-y divide-line border border-line">
      <label v-for="each in formats" :key="each.id" :class="row">
        <input type="radio" name="format" class="sr-only" :checked="format.id === each.id" @change="format = each">
        <span class="grid size-7 shrink-0 place-items-center"><span class="border-2 border-current" :style="shape(each)"></span></span>
        <span class="grow leading-tight">
          <span class="block font-semibold">{{ each.name }}</span>
          <span class="text-sm opacity-80">{{ each.note }}</span>
        </span>
        <span class="text-sm tabular-nums">{{ each.width }} × {{ each.height }}</span>
      </label>
      <label :class="row">
        <input type="radio" name="format" class="sr-only" :checked="isOwn" @change="chooseOwn">
        <span class="grid size-7 shrink-0 place-items-center"><span class="size-6 border-2 border-dashed border-current"></span></span>
        <span class="font-semibold">Own size</span>
      </label>
    </div>

    <div v-if="isOwn" class="mt-3 flex items-end gap-3">
      <label v-for="side in ['width', 'height']" :key="side" class="grow text-sm">
        <span class="capitalize">{{ side }}</span> in pixels
        <input
          v-model.number="own[side]"
          type="number"
          inputmode="numeric"
          min="1"
          :max="MAX_SIDE"
          class="mt-1 block w-full border border-ink/50 px-3 py-2 text-base tabular-nums aria-invalid:border-bad"
          :aria-invalid="!isSide(own[side])"
        >
      </label>
    </div>
    <p v-if="isOwn && !isValid" class="mt-2 text-sm text-bad" role="alert">Whole numbers from 1 to {{ MAX_SIDE.toLocaleString("en") }}, please.</p>
    <p v-if="format.id === 'print'" class="mt-2 text-sm text-ink/75">
      For paper photos. German passport and ID card offices only take photos made there or sent by a photographer.
    </p>
  </fieldset>
</template>
