<template>
  <div class="book-cover" :class="size" :style="{ '--cover': color }" :title="title">
    <span class="cover-spine"></span>
    <span class="cover-glow"></span>
    <div class="cover-inner">
      <div class="cover-brand">
        <span class="brand-dot"></span>
        <span class="brand-text">BOOKNEST</span>
      </div>
      <div class="cover-title">{{ title }}</div>
      <div class="cover-author">{{ author }}</div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, default: '' },
  author: { type: String, default: '' },
  color: { type: String, default: '#4f6ef7' },
  size: { type: String, default: 'sm' } // sm | md | lg
})
</script>

<style scoped>
.book-cover {
  position: relative;
  flex: none;
  overflow: hidden;
  border-radius: 6px;
  background: var(--cover);
  background-image: linear-gradient(155deg, var(--cover) 0%, color-mix(in srgb, var(--cover) 62%, #0b1220) 100%);
  color: #fff;
  box-shadow: 0 6px 14px -6px color-mix(in srgb, var(--cover) 70%, transparent), inset 0 0 0 1px rgba(255, 255, 255, 0.14);
  user-select: none;
}

.cover-spine {
  position: absolute;
  inset: 0 auto 0 0;
  width: 8%;
  background: linear-gradient(90deg, rgba(0, 0, 0, 0.26), rgba(255, 255, 255, 0.08));
  z-index: 2;
}

.cover-glow {
  position: absolute;
  right: -35%;
  top: -30%;
  width: 90%;
  height: 85%;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.32), transparent 68%);
  pointer-events: none;
}

.cover-inner {
  position: relative;
  z-index: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 9% 8% 9% 15%;
}

.cover-brand {
  display: flex;
  align-items: center;
  gap: 4px;
  opacity: 0.78;
}

.brand-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #fff;
}

.brand-text {
  font-size: 7px;
  letter-spacing: 1.2px;
  font-weight: 700;
}

.cover-title {
  margin-top: auto;
  font-weight: 800;
  line-height: 1.28;
  letter-spacing: 0.2px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.18);
}

.cover-author {
  margin-top: 6%;
  opacity: 0.82;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 尺寸 */
.sm {
  width: 44px;
  height: 60px;
}
.sm .cover-inner {
  padding: 7% 6% 8% 17%;
}
.sm .cover-brand {
  display: none;
}
.sm .cover-title {
  -webkit-line-clamp: 3;
  font-size: 9px;
  line-height: 1.25;
}
.sm .cover-author {
  display: none;
}

.md {
  width: 92px;
  height: 126px;
  border-radius: 9px;
}
.md .cover-title {
  font-size: 12px;
}
.md .cover-author {
  font-size: 8px;
}

.lg {
  width: 150px;
  height: 206px;
  border-radius: 12px;
  box-shadow: 0 22px 38px -18px color-mix(in srgb, var(--cover) 75%, #0b1220), inset 0 0 0 1px rgba(255, 255, 255, 0.16);
}
.lg .cover-inner {
  padding: 11% 9% 11% 16%;
}
.lg .brand-text {
  font-size: 9px;
}
.lg .cover-title {
  font-size: 18px;
  -webkit-line-clamp: 4;
}
.lg .cover-author {
  font-size: 11px;
}
</style>
