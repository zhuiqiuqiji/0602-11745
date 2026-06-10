<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '../stores/gameStore'

const store = useGameStore()

const weatherIcons: Record<string, string> = {
  clear: '☀️',
  rain: '🌧️',
  thunderstorm: '⛈️',
  fog: '🌫️',
  wind: '💨',
}

const weatherLabels: Record<string, string> = {
  clear: '晴朗',
  rain: '降雨',
  thunderstorm: '雷暴',
  fog: '大雾',
  wind: '大风',
}

const windArrow = computed(() => {
  const dir = store.state.windDirection
  const arrows = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗']
  const index = Math.round(dir / 45) % 8
  return arrows[index]
})

const visibilityPercent = computed(() => {
  return Math.round(store.state.visibility * 100)
})

const activeZones = computed(() => {
  return store.state.weatherZones.length
})
</script>

<template>
  <div class="weather-panel">
    <div class="wp-row">
      <span class="wp-icon">{{ weatherIcons[store.state.globalWeather] }}</span>
      <span class="wp-label">{{ weatherLabels[store.state.globalWeather] || '晴朗' }}</span>
    </div>
    <div class="wp-row">
      <span class="wp-wind-arrow">{{ windArrow }}</span>
      <span class="wp-detail">风 {{ Math.round(store.state.windDirection) }}° · {{ store.state.windSpeed.toFixed(1) }}</span>
    </div>
    <div class="wp-row">
      <span class="wp-detail">能见度 {{ visibilityPercent }}%</span>
    </div>
    <div v-if="activeZones > 0" class="wp-row">
      <span class="wp-detail">天气区域 {{ activeZones }}</span>
    </div>
  </div>
</template>

<style scoped>
.weather-panel {
  position: absolute;
  bottom: 12px;
  left: 12px;
  background: rgba(8, 18, 35, 0.85);
  border: 1px solid rgba(0, 255, 136, 0.12);
  border-radius: 8px;
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  pointer-events: none;
  backdrop-filter: blur(4px);
  z-index: 10;
}

.wp-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.wp-icon {
  font-size: 14px;
}

.wp-label {
  font-family: 'Rajdhani', sans-serif;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  font-weight: 600;
}

.wp-wind-arrow {
  font-size: 14px;
  color: rgba(0, 221, 255, 0.7);
  min-width: 14px;
  text-align: center;
}

.wp-detail {
  font-family: 'Rajdhani', sans-serif;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
}
</style>
