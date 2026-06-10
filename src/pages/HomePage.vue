<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useGameStore } from '../stores/gameStore'
import ScoreBoard from '../components/ScoreBoard.vue'
import GameCanvas from '../components/GameCanvas.vue'
import InfoPanel from '../components/InfoPanel.vue'
import GameOverModal from '../components/GameOverModal.vue'
import WeatherPanel from '../components/WeatherPanel.vue'
import EmergencyBanner from '../components/EmergencyBanner.vue'

const store = useGameStore()

if (!store.isInitialized) {
  store.startGame()
}

function handleKeydown(e: KeyboardEvent) {
  if (e.code === 'Space') {
    e.preventDefault()
    store.togglePause()
  }
  if (e.code === 'KeyH') {
    const selectedId = store.state.selectedAircraftId
    if (selectedId) {
      store.setAircraftHold(selectedId)
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="game-page" tabindex="0">
    <ScoreBoard />
    <div class="game-body">
      <div class="canvas-container">
        <GameCanvas />
        <WeatherPanel />
        <EmergencyBanner />
        <div v-if="!store.state.isGameOver" class="hint-bar">
          <span class="hint-text">点击飞机拖拽设置航线 · 降落拖向跑道 · 起飞拖向边缘</span>
          <span class="hint-shortcuts">
            <kbd>Space</kbd> 暂停 · <kbd>H</kbd> 盘旋等待
          </span>
        </div>
      </div>
      <InfoPanel />
    </div>
    <GameOverModal />
  </div>
</template>

<style scoped>
.game-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--color-bg);
  outline: none;
}

.game-body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.canvas-container {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.hint-bar {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(10, 22, 40, 0.8);
  border: 1px solid rgba(0, 255, 136, 0.1);
  border-radius: 20px;
  padding: 6px 20px;
  pointer-events: none;
  display: flex;
  align-items: center;
  gap: 16px;
}

.hint-text {
  font-family: 'Rajdhani', sans-serif;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.35);
  letter-spacing: 1px;
}

.hint-shortcuts {
  font-family: 'Rajdhani', sans-serif;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.25);
  display: flex;
  align-items: center;
  gap: 4px;
}

.hint-shortcuts kbd {
  background: rgba(0, 255, 136, 0.08);
  border: 1px solid rgba(0, 255, 136, 0.15);
  border-radius: 3px;
  padding: 0 5px;
  font-family: 'Rajdhani', sans-serif;
  font-size: 11px;
  color: rgba(0, 255, 136, 0.5);
}
</style>
