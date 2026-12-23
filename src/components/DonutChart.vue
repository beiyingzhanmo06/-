<template>
  <div class="donut" :style="{ width: `${size}px`, height: `${size}px` }" @mouseleave="hover = -1">
    <svg viewBox="0 0 200 200" class="donut-svg">
      <circle cx="100" cy="100" :r="R" fill="none" stroke="#f1f3fa" :stroke-width="THICKNESS" />
      <circle
        v-for="(seg, i) in segments"
        :key="seg.name"
        cx="100"
        cy="100"
        :r="R"
        fill="none"
        :stroke="seg.color"
        :stroke-width="hover === i ? THICKNESS + 7 : THICKNESS"
        :stroke-dasharray="`${seg.length} ${CIRC - seg.length}`"
        :stroke-dashoffset="-seg.offset"
        transform="rotate(-90 100 100)"
        class="segment"
        @mouseenter="hover = i"
      />
    </svg>
    <div class="donut-center">
      <template v-if="hover >= 0 && items[hover]">
        <div class="center-value">{{ items[hover].value }}</div>
        <div class="center-label">{{ items[hover].name }}</div>
      </template>
      <template v-else>
        <div class="center-value">{{ total }}</div>
        <div class="center-label">{{ label }}</div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
  size: { type: Number, default: 196 },
  label: { type: String, default: '馆藏总量' }
})

const R = 76
const THICKNESS = 24
const CIRC = 2 * Math.PI * R
const hover = ref(-1)

const total = computed(() => props.items.reduce((sum, item) => sum + item.value, 0))

const segments = computed(() => {
  if (!total.value) return []
  const gap = 2
  let acc = 0
  return props.items.map((item) => {
    const length = Math.max(0, (item.value / total.value) * CIRC - gap)
    const seg = { ...item, length, offset: acc }
    acc += (item.value / total.value) * CIRC
    return seg
  })
})
</script>

<style scoped>
.donut {
  position: relative;
  flex: none;
}

.donut-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.segment {
  transition: stroke-width 0.18s ease;
  cursor: pointer;
}

.donut-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  text-align: center;
  padding: 0 22px;
}

.center-value {
  font-size: 30px;
  font-weight: 800;
  color: #0f172a;
  line-height: 1.1;
  letter-spacing: -0.5px;
}

.center-label {
  margin-top: 4px;
  font-size: 12px;
  color: #64748b;
  font-weight: 600;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
