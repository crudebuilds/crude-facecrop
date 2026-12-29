<script setup>
defineProps({ checks: { type: Array, required: true } });

const looks = {
  good: { colour: "text-good", path: "m5 10.5 3.2 3.2L15 7", word: "Fine" },
  accepted: { colour: "text-accepted", path: "M10 5v6m0 3v.5", word: "Still accepted" },
  bad: { colour: "text-bad", path: "m6 6 8 8m0-8-8 8", word: "Not right" },
};
</script>

<template>
  <section aria-labelledby="checks">
    <h2 id="checks" class="mb-1 text-lg font-semibold">Check</h2>
    <ul class="divide-y divide-line">
      <li v-for="check in checks" :key="check.id" class="flex gap-3 py-2">
        <svg viewBox="0 0 20 20" class="mt-0.5 size-5 shrink-0" :class="looks[check.level].colour" role="img" :aria-label="looks[check.level].word">
          <path :d="looks[check.level].path" fill="none" stroke="currentColor" stroke-width="2.6" />
        </svg>
        <div class="grow leading-snug">
          <div class="flex justify-between gap-3">
            <span class="font-semibold">{{ check.name }}</span>
            <span class="text-right tabular-nums">{{ check.value }}</span>
          </div>
          <p v-if="check.hint" class="text-sm" :class="looks[check.level].colour">{{ check.hint }}</p>
        </div>
      </li>
    </ul>
  </section>
</template>
