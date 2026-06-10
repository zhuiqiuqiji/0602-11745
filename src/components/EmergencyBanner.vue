<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import { useGameStore } from '../stores/gameStore'
import type { EmergencyEvent } from '../game/types'

const store = useGameStore()

interface BannerItem {
  id: string
  type: EmergencyEvent['type']
  message: string
  timer: ReturnType<typeof setTimeout>
}

const banners = ref<BannerItem[]>([])

const typeColors: Record<string, { bg: string; border: string; text: string; icon: string }> = {
  mechanical: {
    bg: 'rgba(200, 20, 30, 0.18)',
    border: 'rgba(255, 51, 85, 0.4)',
    text: '#ff4466',
    icon: '⚠️',
  },
  weather_diversion: {
    bg: 'rgba(200, 150, 0, 0.18)',
    border: 'rgba(255, 170, 0, 0.4)',
    text: '#ffbb33',
    icon: '🌩️',
  },
  collision_risk: {
    bg: 'rgba(200, 200, 0, 0.15)',
    border: 'rgba(255, 255, 50, 0.35)',
    text: '#eeee44',
    icon: '⚡',
  },
}

const activeEmergencies = computed(() => {
  return store.state.emergencyEvents.filter(e => !e.resolved)
})

const knownIds = ref(new Set<string>())

watch(activeEmergencies, (events) => {
  for (const evt of events) {
    if (!knownIds.value.has(evt.id)) {
      knownIds.value.add(evt.id)
      const timer = setTimeout(() => {
        dismiss(evt.id)
      }, 5000)
      banners.value.push({
        id: evt.id,
        type: evt.type,
        message: evt.message,
        timer,
      })
    }
  }
}, { deep: true })

function dismiss(id: string) {
  const idx = banners.value.findIndex(b => b.id === id)
  if (idx !== -1) {
    clearTimeout(banners.value[idx].timer)
    banners.value.splice(idx, 1)
  }
}

onUnmounted(() => {
  for (const b of banners.value) {
    clearTimeout(b.timer)
  }
})
</script>

<template>
  <TransitionGroup name="banner" tag="div" class="emergency-banner-container">
    <div
      v-for="banner in banners"
      :key="banner.id"
      class="emergency-banner"
      :style="{
        background: typeColors[banner.type]?.bg || 'rgba(200, 20, 30, 0.18)',
        borderColor: typeColors[banner.type]?.border || 'rgba(255, 51, 85, 0.4)',
      }"
      @click="dismiss(banner.id)"
    >
      <span class="banner-icon">{{ typeColors[banner.type]?.icon || '⚠️' }}</span>
      <span class="banner-text" :style="{ color: typeColors[banner.type]?.text || '#ff4466' }">
        {{ banner.message }}
      </span>
      <span class="banner-close">✕</span>
    </div>
  </TransitionGroup>
</template>

<style scoped>
.emergency-banner-container {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px 8px;
  z-index: 20;
  pointer-events: none;
}

.emergency-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid;
  border-radius: 6px;
  cursor: pointer;
  pointer-events: auto;
  animation: flash-border 1.5s ease-in-out infinite;
  backdrop-filter: blur(4px);
}

@keyframes flash-border {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.75; }
}

.banner-icon {
  font-size: 16px;
  animation: icon-pulse 1s ease-in-out infinite;
}

@keyframes icon-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.15); }
}

.banner-text {
  font-family: 'Rajdhani', sans-serif;
  font-size: 13px;
  font-weight: 600;
  flex: 1;
}

.banner-close {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  padding: 0 4px;
}

.banner-enter-active {
  transition: all 0.3s ease-out;
}

.banner-leave-active {
  transition: all 0.3s ease-in;
}

.banner-enter-from {
  opacity: 0;
  transform: translateY(-20px);
}

.banner-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
