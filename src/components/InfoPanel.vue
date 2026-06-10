<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '../stores/gameStore'
import AircraftCard from './AircraftCard.vue'

const store = useGameStore()

const weatherIcons: Record<string, string> = {
  clear: '☀️晴朗',
  rain: '🌧️降雨',
  thunderstorm: '⛈️雷暴',
  fog: '🌫️大雾',
  wind: '💨大风',
}

const selectedAircraft = computed(() => {
  if (!store.state.selectedAircraftId) return null
  return store.state.aircrafts.find(a => a.id === store.state.selectedAircraftId) || null
})

const activeEmergencyCount = computed(() => {
  return store.state.emergencyEvents.filter(e => !e.resolved).length
})

const canHold = computed(() => {
  const ac = selectedAircraft.value
  if (!ac) return false
  return ac.status === 'approaching' || ac.status === 'taxiing'
})
</script>

<template>
  <div class="info-panel">
    <div class="panel-header">
      <span class="panel-title">调度队列</span>
      <span class="aircraft-count">{{ store.state.aircrafts.length }} 架</span>
    </div>

    <div class="weather-bar">
      <span class="weather-icon">{{ weatherIcons[store.state.globalWeather] || '☀️晴朗' }}</span>
      <span class="wind-info">
        风向 {{ Math.round(store.state.windDirection) }}° · 风速 {{ store.state.windSpeed.toFixed(1) }}
      </span>
      <span class="visibility-info">能见度 {{ Math.round(store.state.visibility * 100) }}%</span>
    </div>

    <div v-if="activeEmergencyCount > 0" class="emergency-alert">
      ⚠️ {{ activeEmergencyCount }} 个紧急事件
    </div>

    <div v-if="selectedAircraft" class="selected-actions">
      <span class="selected-label">{{ selectedAircraft.id }} 已选中</span>
      <button
        v-if="canHold"
        class="hold-btn"
        @click="store.setAircraftHold(selectedAircraft!.id)"
      >
        盘旋
      </button>
    </div>

    <div class="aircraft-list">
      <AircraftCard
        v-for="aircraft in store.sortedAircrafts"
        :key="aircraft.id"
        :aircraft="aircraft"
        :is-selected="store.state.selectedAircraftId === aircraft.id"
        @select="store.selectAircraft(aircraft.id)"
      />
      <div v-if="store.state.aircrafts.length === 0" class="empty-hint">
        等待飞机进入...
      </div>
    </div>
  </div>
</template>

<style scoped>
.info-panel {
  width: 260px;
  min-width: 260px;
  height: 100%;
  background: rgba(10, 22, 40, 0.92);
  border-left: 1px solid rgba(0, 255, 136, 0.15);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.panel-header {
  padding: 14px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(0, 255, 136, 0.1);
}

.panel-title {
  font-family: 'Orbitron', monospace;
  font-size: 13px;
  color: #00ff88;
  text-transform: uppercase;
  letter-spacing: 2px;
}

.aircraft-count {
  font-family: 'Rajdhani', sans-serif;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.6);
}

.weather-bar {
  padding: 8px 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid rgba(0, 255, 136, 0.06);
  background: rgba(0, 0, 0, 0.15);
  flex-wrap: wrap;
}

.weather-icon {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.wind-info {
  font-family: 'Rajdhani', sans-serif;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
}

.visibility-info {
  font-family: 'Rajdhani', sans-serif;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
}

.emergency-alert {
  padding: 6px 16px;
  background: rgba(255, 51, 85, 0.12);
  color: #ff6677;
  font-family: 'Rajdhani', sans-serif;
  font-size: 12px;
  font-weight: 600;
  border-bottom: 1px solid rgba(255, 51, 85, 0.15);
}

.selected-actions {
  padding: 8px 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid rgba(0, 255, 136, 0.06);
  background: rgba(0, 255, 136, 0.04);
}

.selected-label {
  font-family: 'Rajdhani', sans-serif;
  font-size: 12px;
  color: #00ff88;
}

.hold-btn {
  font-family: 'Rajdhani', sans-serif;
  font-size: 12px;
  font-weight: 600;
  color: #ffaa00;
  background: rgba(255, 170, 0, 0.12);
  border: 1px solid rgba(255, 170, 0, 0.3);
  border-radius: 4px;
  padding: 2px 10px;
  cursor: pointer;
  transition: all 0.2s ease;
  margin-left: auto;
}

.hold-btn:hover {
  background: rgba(255, 170, 0, 0.25);
  border-color: rgba(255, 170, 0, 0.5);
}

.aircraft-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.aircraft-list::-webkit-scrollbar {
  width: 4px;
}

.aircraft-list::-webkit-scrollbar-thumb {
  background: rgba(0, 255, 136, 0.2);
  border-radius: 2px;
}

.empty-hint {
  text-align: center;
  color: rgba(255, 255, 255, 0.3);
  font-family: 'Rajdhani', sans-serif;
  font-size: 14px;
  padding: 40px 16px;
}
</style>
