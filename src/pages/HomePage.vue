<script setup lang="ts">
import { useGameStore } from '../stores/gameStore'
import ScoreBoard from '../components/ScoreBoard.vue'
import GameCanvas from '../components/GameCanvas.vue'
import InfoPanel from '../components/InfoPanel.vue'
import GameOverModal from '../components/GameOverModal.vue'

const store = useGameStore()

if (!store.isInitialized) {
  store.startGame()
}
</script>

<template>
  <div class="game-page">
    <ScoreBoard />
    <div class="game-body">
      <div class="canvas-container">
        <GameCanvas />
        <div v-if="!store.state.isGameOver" class="hint-bar">
          <span class="hint-text">点击飞机拖拽设置航线 · 降落拖向跑道 · 起飞拖向边缘</span>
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
}

.hint-text {
  font-family: 'Rajdhani', sans-serif;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.35);
  letter-spacing: 1px;
}
</style>
