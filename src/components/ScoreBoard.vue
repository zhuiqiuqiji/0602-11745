<script setup lang="ts">
import { useGameStore } from '../stores/gameStore'
import { TIME_SCALES } from '../game/constants'

const store = useGameStore()

const weatherIcons: Record<string, string> = {
  clear: '☀️',
  rain: '🌧️',
  thunderstorm: '⛈️',
  fog: '🌫️',
  wind: '💨',
}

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
    <div class="divider" />
    <div class="score-item time-control">
      <span class="time-scale-label">x{{ store.state.timeScale }}</span>
      <button class="ctrl-btn" @click="store.togglePause()">
        {{ store.state.isPaused ? '▶' : '⏸' }}
      </button>
      <button class="ctrl-btn" @click="store.cycleTimeScale()">
        ⏩
      </button>
    </div>
    <div class="divider" />
    <div class="score-item">
      <span class="weather-icon">{{ weatherIcons[store.state.globalWeather] || '☀️' }}</span>
    </div>
    <div class="divider" />
    <div class="score-item">
      <span class="score-label">机场</span>
      <span class="score-value airport-count">{{ store.state.airports.length }}</span>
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
.score-value.airport-count { color: #00ddff; }

.time-control {
  gap: 4px;
}

.time-scale-label {
  font-family: 'Orbitron', monospace;
  font-size: 13px;
  font-weight: 700;
  color: #00ff88;
  min-width: 30px;
}

.ctrl-btn {
  background: rgba(0, 255, 136, 0.1);
  border: 1px solid rgba(0, 255, 136, 0.2);
  border-radius: 4px;
  color: #00ff88;
  font-size: 12px;
  padding: 2px 6px;
  cursor: pointer;
  transition: all 0.15s ease;
  line-height: 1;
}

.ctrl-btn:hover {
  background: rgba(0, 255, 136, 0.2);
  border-color: rgba(0, 255, 136, 0.4);
}

.weather-icon {
  font-size: 16px;
}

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
