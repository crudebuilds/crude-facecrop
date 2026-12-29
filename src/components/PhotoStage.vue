<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef } from "vue";
import { moved, toFrame, zoomed } from "../lib/geometry.js";

const props = defineProps({
  photo: { type: Object, default: null },
  face: { type: Object, default: null },
  crop: { type: Object, default: null },
  format: { type: Object, required: true },
  headLevel: { type: String, default: "good" },
  headLabel: { type: String, default: "" },
});
const emit = defineEmits(["adjust"]);

const stage = useTemplateRef("stage");
const size = reactive({ width: 0, height: 0 });
const observer = new ResizeObserver(([entry]) => Object.assign(size, { width: entry.contentRect.width, height: entry.contentRect.height }));
onMounted(() => observer.observe(stage.value));
onBeforeUnmount(() => observer.disconnect());

/** The frame stays in the middle of the stage. Only the photo behind it moves, so the ratio can't get lost. */
const frame = computed(() => {
  const ratio = props.format.width / props.format.height;
  const side = size.width < 640 ? 56 : 96;
  const height = Math.max(1, Math.min(size.height - 48, (size.width - 2 * side) / ratio));
  const width = height * ratio;
  return { width, height, left: (size.width - width) / 2, top: (size.height - height) / 2 };
});

const photoStyle = computed(() => {
  const { left, top, width, height } = frame.value;
  const { x, y, angle, height: cropHeight } = props.crop;
  return {
    width: `${props.photo.width}px`,
    height: `${props.photo.height}px`,
    transform: `translate(${left + width / 2}px, ${top + height / 2}px) rotate(${-angle}rad) scale(${height / cropHeight}) translate(${-x}px, ${-y}px)`,
  };
});

const shade = computed(() => {
  const { left, top, width, height } = frame.value;
  return `M0 0H${size.width}V${size.height}H0ZM${left} ${top}v${height}h${width}v${-height}Z`;
});

/** From chin to crown, drawn like a measurement beside the frame. */
const head = computed(() => {
  if (!props.face || !props.crop || !props.format.face) return null;
  const { left, top, width, height } = frame.value;
  const y = (point) => top + Math.min(1.02, Math.max(-0.02, toFrame(props.crop, point).y)) * height;
  return { left, right: left + width, x: left + width + (size.width < 640 ? 28 : 40), crown: y(props.face.crown), chin: y(props.face.chin) };
});

const levelColour = { good: "bg-good", accepted: "bg-accepted", bad: "bg-bad" };

/* ---------- moving the photo ---------- */
const pointers = new Map();
const isMoving = ref(false);
const place = (event) => {
  const box = stage.value.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
};
const inFrame = ({ x, y }) => ({ x: (x - frame.value.left) / frame.value.width, y: (y - frame.value.top) / frame.value.height });

function press(event) {
  if (!props.crop || event.button > 0) return;
  stage.value.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, place(event));
  isMoving.value = true;
}

const grip = () => {
  const all = [...pointers.values()];
  const x = all.reduce((sum, p) => sum + p.x, 0) / all.length;
  const y = all.reduce((sum, p) => sum + p.y, 0) / all.length;
  return { x, y, spread: all.length > 1 ? Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y) : 0 };
};

function drag(event) {
  if (!pointers.has(event.pointerId) || !props.crop) return;
  const before = grip();
  pointers.set(event.pointerId, place(event));
  const after = grip();
  let next = moved(props.crop, (after.x - before.x) / frame.value.width, (after.y - before.y) / frame.value.height);
  if (before.spread && after.spread) next = zoomed(next, after.spread / before.spread, inFrame(after));
  emit("adjust", next);
}

function release(event) {
  pointers.delete(event.pointerId);
  isMoving.value = pointers.size > 0;
}

function wheel(event) {
  if (!props.crop) return;
  const lines = event.deltaMode === 1 ? 16 : 1;
  emit("adjust", zoomed(props.crop, Math.exp(-event.deltaY * lines * (event.ctrlKey ? 0.01 : 0.0012)), inFrame(place(event))));
}

function key(event) {
  if (!props.crop || event.ctrlKey || event.metaKey || event.altKey) return;
  const step = event.shiftKey ? 0.05 : 0.005;
  const change = {
    ArrowLeft: () => moved(props.crop, -step, 0),
    ArrowRight: () => moved(props.crop, step, 0),
    ArrowUp: () => moved(props.crop, 0, -step),
    ArrowDown: () => moved(props.crop, 0, step),
    "+": () => zoomed(props.crop, 1.02),
    "-": () => zoomed(props.crop, 1 / 1.02),
  }[event.key];
  if (!change) return;
  event.preventDefault();
  emit("adjust", change());
}
</script>

<template>
  <div
    ref="stage"
    class="relative touch-none overflow-hidden bg-card outline-none select-none focus-visible:ring-4 focus-visible:ring-sulphur focus-visible:ring-inset"
    :class="photo && (isMoving ? 'cursor-grabbing' : 'cursor-grab')"
    :tabindex="photo ? 0 : -1"
    role="group"
    :aria-label="photo ? 'Photo in the frame. Arrow keys move it, plus and minus zoom.' : 'No photo yet'"
    @pointerdown="press"
    @pointermove="drag"
    @pointerup="release"
    @pointercancel="release"
    @wheel.prevent="wheel"
    @keydown="key"
  >
    <img v-if="photo" :src="photo.url" alt="" draggable="false" class="absolute top-0 left-0 max-w-none origin-top-left" :style="photoStyle">

    <svg v-if="size.width" class="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
      <path :d="shade" fill-rule="evenodd" class="fill-card/85" />
      <rect :x="frame.left" :y="frame.top" :width="frame.width" :height="frame.height" fill="none" stroke="white" stroke-width="2" />

      <template v-if="head">
        <g stroke="white" stroke-width="1.5">
          <line :x1="head.left" :x2="head.x + 8" :y1="head.crown" :y2="head.crown" stroke-dasharray="5 5" />
          <line :x1="head.left" :x2="head.x + 8" :y1="head.chin" :y2="head.chin" stroke-dasharray="5 5" />
          <line :x1="head.x" :x2="head.x" :y1="head.crown" :y2="head.chin" />
        </g>
      </template>

      <!-- Where the head goes, while there is no photo -->
      <g v-if="!photo && format.face" fill="none" stroke="white" stroke-width="1.5" stroke-dasharray="5 5" opacity=".7">
        <ellipse :cx="frame.left + frame.width / 2" :cy="frame.top + frame.height * 0.435" :rx="frame.height * 0.262" :ry="frame.height * 0.375" />
      </g>
    </svg>

    <div
      v-if="head && headLabel"
      class="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 text-sm font-semibold whitespace-nowrap text-white tabular-nums"
      :class="levelColour[headLevel]"
      :style="{ left: `${head.x}px`, top: `${(head.crown + head.chin) / 2}px` }"
      aria-hidden="true"
    >
      {{ headLabel }}
    </div>

    <slot :frame="frame" />
  </div>
</template>
