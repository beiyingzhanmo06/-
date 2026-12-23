<template>
  <div class="trend-chart">
    <svg :viewBox="`0 0 ${W} ${H}`" class="chart-svg" preserveAspectRatio="xMidYMid meet" @mouseleave="hover = -1">
      <defs>
        <linearGradient id="borrowArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#4f6ef7" stop-opacity="0.26" />
          <stop offset="100%" stop-color="#4f6ef7" stop-opacity="0.01" />
        </linearGradient>
      </defs>

      <!-- 网格与 Y 轴刻度 -->
      <g>
        <template v-for="tick in yTicks" :key="tick.value">
          <line :x1="pad.l" :x2="W - pad.r" :y1="tick.y" :y2="tick.y" stroke="#edf0f7" stroke-dasharray="3 5" />
          <text :x="pad.l - 10" :y="tick.y + 4" text-anchor="end" class="axis-text">{{ tick.value }}</text>
        </template>
      </g>

      <!-- 借阅量面积与曲线 -->
      <path :d="areaPath" fill="url(#borrowArea)" />
      <path :d="returnPath" fill="none" stroke="#f59e0b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
      <path :d="borrowPath" fill="none" stroke="#4f6ef7" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />

      <!-- 数据点与 X 轴标签 -->
      <g v-for="(p, i) in points" :key="i">
        <line v-if="hover === i" :x1="p.x" :x2="p.x" :y1="pad.t" :y2="H - pad.b" stroke="#c7d1fb" stroke-dasharray="4 4" />
        <circle :cx="p.x" :cy="p.returnY" r="3.6" fill="#fff" stroke="#f59e0b" stroke-width="2.2" />
        <circle :cx="p.x" :cy="p.borrowY" :r="hover === i ? 5.4 : 4" fill="#fff" stroke="#4f6ef7" stroke-width="2.6" />
        <text :x="p.x" :y="H - 8" text-anchor="middle" class="axis-text" :class="{ active: hover === i }">{{ p.label }}</text>
      </g>

      <!-- 悬浮热区 -->
      <rect
        v-for="col in hitColumns"
        :key="col.i"
        :x="col.x"
        y="0"
        :width="col.w"
        :height="H"
        fill="transparent"
        @mouseenter="hover = col.i"
      />
    </svg>

    <div v-if="hover >= 0 && points[hover]" class="tooltip" :style="tooltipStyle">
      <div class="tip-date">{{ points[hover].date }}</div>
      <div class="tip-row">
        <span class="tip-dot" style="background: #4f6ef7"></span>借出
        <b>{{ points[hover].borrow }}</b> 册
      </div>
      <div class="tip-row">
        <span class="tip-dot" style="background: #f59e0b"></span>归还
        <b>{{ points[hover].return }}</b> 册
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  data: {
    type: Array,
    default: () => []
  }
})

const W = 660
const H = 250
const pad = { l: 38, r: 16, t: 28, b: 32 }
const hover = ref(-1)

const maxValue = computed(() => {
  const values = props.data.flatMap((d) => [d.borrow, d.return])
  return Math.max(4, ...values)
})

const step = computed(() => Math.max(1, Math.ceil(maxValue.value / 4)))
const niceMax = computed(() => step.value * 4)

const yTicks = computed(() => {
  const ticks = []
  for (let v = 0; v <= niceMax.value; v += step.value) {
    ticks.push({ value: v, y: yOf(v) })
  }
  return ticks
})

function yOf(v) {
  const chartH = H - pad.t - pad.b
  return pad.t + (1 - v / niceMax.value) * chartH
}

const points = computed(() => {
  const n = props.data.length
  const chartW = W - pad.l - pad.r
  return props.data.map((d, i) => {
    const x = n <= 1 ? pad.l + chartW / 2 : pad.l + (i / (n - 1)) * chartW
    return {
      ...d,
      x,
      borrowY: yOf(d.borrow),
      returnY: yOf(d.return)
    }
  })
})

function smoothPath(pts, key) {
  if (!pts.length) return ''
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0][key]}`
  let d = `M ${pts[0].x} ${pts[0][key]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1[key] + (p2[key] - p0[key]) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2[key] - (p3[key] - p1[key]) / 6
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2[key].toFixed(2)}`
  }
  return d
}

const borrowPath = computed(() => smoothPath(points.value, 'borrowY'))
const returnPath = computed(() => smoothPath(points.value, 'returnY'))

const areaPath = computed(() => {
  const pts = points.value
  if (!pts.length) return ''
  const baseY = H - pad.b
  const line = smoothPath(pts, 'borrowY')
  return `${line} L ${pts[pts.length - 1].x} ${baseY} L ${pts[0].x} ${baseY} Z`
})

const hitColumns = computed(() => {
  const pts = points.value
  if (!pts.length) return []
  const chartW = W - pad.l - pad.r
  const edges = pts.map((p, i) => {
    const prev = pts[i - 1]?.x ?? p.x - chartW / Math.max(1, pts.length - 1) / 2
    const next = pts[i + 1]?.x ?? p.x + chartW / Math.max(1, pts.length - 1) / 2
    return (prev + p.x) / 2
  })
  return pts.map((p, i) => {
    const left = i === 0 ? 0 : edges[i]
    const right = i === pts.length - 1 ? W : edges[i + 1]
    return { i, x: left, w: right - left }
  })
})

const tooltipStyle = computed(() => {
  const p = points.value[hover.value]
  if (!p) return {}
  const top = Math.min(p.borrowY, p.returnY)
  return {
    left: `${(p.x / W) * 100}%`,
    top: `${(top / H) * 100}%`
  }
})
</script>

<style scoped>
.trend-chart {
  position: relative;
  width: 100%;
}

.chart-svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.axis-text {
  font-size: 11px;
  fill: #94a3b8;
  font-weight: 500;
  pointer-events: none;
  transition: fill 0.15s;
}

.axis-text.active {
  fill: #4f6ef7;
  font-weight: 700;
}

.tooltip {
  position: absolute;
  transform: translate(-50%, calc(-100% - 12px));
  background: #0f172a;
  color: #fff;
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 12px;
  line-height: 1.6;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 14px 28px -12px rgba(15, 23, 42, 0.55);
  z-index: 5;
}

.tooltip::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -5px;
  width: 10px;
  height: 10px;
  background: #0f172a;
  transform: translateX(-50%) rotate(45deg);
  border-radius: 2px;
}

.tip-date {
  color: #cbd5e1;
  font-size: 11px;
  margin-bottom: 2px;
}

.tip-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.tip-row b {
  margin-left: auto;
  padding-left: 14px;
  font-size: 13px;
}

.tip-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}
</style>
