<script setup lang="ts">
import { useGameStore } from '../stores/gameStore'

const store = useGameStore()

function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
</script>

<template>
  <div class="scoreboard">
    <div class="score-item">
      <span class="score-label">得分</span>
      <span class="score-value score">{{ store.state.score }}</span>
    </div>
    <div class="divider" />
    <div class="score-item">
      <span class="score-label">连续</span>
      <span class="score-value streak">{{ store.state.currentStreak }}</span>
    </div>
    <div class="divider" />
    <div class="score-item">
      <span class="score-label">难度</span>
      <span class="score-value difficulty">{{ store.state.difficulty }}</span>
    </div>
    <div class="divider" />
    <div class="score-item">
      <span class="score-label">已调度</span>
      <span class="score-value dispatched">{{ store.state.totalDispatched }}</span>
    </div>
    <div class="divider" />
    <div class="score-item">
      <span class="score-label">时间</span>
      <span class="score-value time">{{ formatTime(store.state.elapsedTime) }}</span>
    </div>
    <div class="spacer" />
    <div class="score-item">
      <span class="score-label">最高分</span>
      <span class="score-value high">{{ store.state.highScore }}</span>
    </div>
  </div>
</template>

<style scoped>
.scoreboard {
  height: 48px;
  background: rgba(10, 22, 40, 0.95);
  border-bottom: 1px solid rgba(0, 255, 136, 0.15);
  display: flex;
  align-items: center;
  padding: 0 20px;
  gap: 6px;
}

.score-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.score-label {
  font-family: 'Rajdhani', sans-serif;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.score-value {
  font-family: 'Orbitron', monospace;
  font-size: 15px;
  font-weight: 700;
}

.score-value.score { color: #ffffff; }
.score-value.streak { color: #00ddff; }
.score-value.difficulty { color: #ffaa00; }
.score-value.dispatched { color: #88ff44; }
.score-value.time { color: rgba(255, 255, 255, 0.6); }
.score-value.high { color: #00ff88; }

.divider {
  width: 1px;
  height: 24px;
  background: rgba(0, 255, 136, 0.1);
  margin: 0 8px;
}

.spacer {
  flex: 1;
}
</style>
