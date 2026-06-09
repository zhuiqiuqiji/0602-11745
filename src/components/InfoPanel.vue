<script setup lang="ts">
import { useGameStore } from '../stores/gameStore'
import AircraftCard from './AircraftCard.vue'

const store = useGameStore()
</script>

<template>
  <div class="info-panel">
    <div class="panel-header">
      <span class="panel-title">调度队列</span>
      <span class="aircraft-count">{{ store.state.aircrafts.length }} 架</span>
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
