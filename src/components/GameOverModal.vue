<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '../stores/gameStore'

const store = useGameStore()

const topLeaderboard = computed(() => {
  return store.state.leaderboard.slice(0, 5)
})

const isCurrentEntry = computed(() => {
  return (entry: { score: number; date: string; difficulty: number; dispatched: number }) => {
    return entry.score === store.state.score && store.state.isGameOver
  }
})
</script>

<template>
  <Transition name="modal">
    <div v-if="store.state.isGameOver" class="modal-overlay" @click.self>
      <div class="modal-card">
        <div class="modal-title">游戏结束</div>
        <div class="modal-subtitle">飞机碰撞！</div>

        <div class="stats-grid">
          <div class="stat-item">
            <span class="stat-label">最终得分</span>
            <span class="stat-value final-score">{{ store.state.score }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">成功调度</span>
            <span class="stat-value">{{ store.state.totalDispatched }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">最高连续</span>
            <span class="stat-value">{{ store.state.maxStreak }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">难度等级</span>
            <span class="stat-value">{{ store.state.difficulty }}</span>
          </div>
        </div>

        <div v-if="store.state.score >= store.state.highScore && store.state.score > 0" class="new-record">
          新纪录！
        </div>

        <div v-if="topLeaderboard.length > 0" class="leaderboard">
          <div class="leaderboard-title">排行榜</div>
          <div class="leaderboard-header">
            <span class="lb-rank">#</span>
            <span class="lb-score">分数</span>
            <span class="lb-date">日期</span>
            <span class="lb-dispatched">调度</span>
          </div>
          <div
            v-for="(entry, index) in topLeaderboard"
            :key="index"
            class="leaderboard-row"
            :class="{ current: isCurrentEntry(entry) }"
          >
            <span class="lb-rank">{{ index + 1 }}</span>
            <span class="lb-score">{{ entry.score }}</span>
            <span class="lb-date">{{ entry.date }}</span>
            <span class="lb-dispatched">{{ entry.dispatched }}</span>
          </div>
        </div>

        <button class="restart-btn" @click="store.resetGame()">
          重新开始
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  backdrop-filter: blur(4px);
}

.modal-card {
  background: linear-gradient(135deg, rgba(15, 25, 50, 0.98), rgba(10, 18, 35, 0.98));
  border: 1px solid rgba(0, 255, 136, 0.2);
  border-radius: 16px;
  padding: 36px 44px;
  text-align: center;
  min-width: 400px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 0 60px rgba(0, 255, 136, 0.08), 0 0 120px rgba(0, 0, 0, 0.5);
}

.modal-title {
  font-family: 'Orbitron', monospace;
  font-size: 32px;
  font-weight: 900;
  color: #ff3355;
  margin-bottom: 4px;
  text-shadow: 0 0 20px rgba(255, 51, 85, 0.4);
}

.modal-subtitle {
  font-family: 'Rajdhani', sans-serif;
  font-size: 16px;
  color: rgba(255, 255, 255, 0.4);
  margin-bottom: 28px;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 24px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-label {
  font-family: 'Rajdhani', sans-serif;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.35);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.stat-value {
  font-family: 'Orbitron', monospace;
  font-size: 22px;
  font-weight: 700;
  color: #ffffff;
}

.stat-value.final-score {
  color: #00ff88;
  font-size: 28px;
}

.new-record {
  font-family: 'Orbitron', monospace;
  font-size: 14px;
  color: #ffaa00;
  text-transform: uppercase;
  letter-spacing: 3px;
  margin-bottom: 20px;
  animation: record-pulse 1s ease-in-out infinite;
}

@keyframes record-pulse {
  0%, 100% { opacity: 0.7; }
  50% { opacity: 1; text-shadow: 0 0 10px rgba(255, 170, 0, 0.5); }
}

.leaderboard {
  margin-bottom: 24px;
  border-top: 1px solid rgba(0, 255, 136, 0.1);
  padding-top: 16px;
}

.leaderboard-title {
  font-family: 'Orbitron', monospace;
  font-size: 12px;
  color: rgba(0, 255, 136, 0.6);
  text-transform: uppercase;
  letter-spacing: 2px;
  margin-bottom: 10px;
}

.leaderboard-header {
  display: grid;
  grid-template-columns: 36px 1fr 1fr 1fr;
  gap: 4px;
  padding: 0 8px 6px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.leaderboard-header span {
  font-family: 'Rajdhani', sans-serif;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.3);
  text-transform: uppercase;
}

.leaderboard-row {
  display: grid;
  grid-template-columns: 36px 1fr 1fr 1fr;
  gap: 4px;
  padding: 5px 8px;
  border-radius: 4px;
  transition: background 0.2s ease;
}

.leaderboard-row:hover {
  background: rgba(0, 255, 136, 0.04);
}

.leaderboard-row.current {
  background: rgba(0, 255, 136, 0.1);
  border: 1px solid rgba(0, 255, 136, 0.2);
}

.lb-rank {
  font-family: 'Orbitron', monospace;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
}

.lb-score {
  font-family: 'Orbitron', monospace;
  font-size: 12px;
  color: #00ff88;
}

.lb-date {
  font-family: 'Rajdhani', sans-serif;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
}

.lb-dispatched {
  font-family: 'Rajdhani', sans-serif;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.restart-btn {
  font-family: 'Orbitron', monospace;
  font-size: 14px;
  font-weight: 700;
  color: #0a1628;
  background: #00ff88;
  border: none;
  border-radius: 8px;
  padding: 12px 36px;
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 2px;
  transition: all 0.2s ease;
  box-shadow: 0 0 20px rgba(0, 255, 136, 0.3);
}

.restart-btn:hover {
  background: #33ffaa;
  box-shadow: 0 0 30px rgba(0, 255, 136, 0.5);
  transform: translateY(-1px);
}

.restart-btn:active {
  transform: translateY(0);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-card,
.modal-leave-active .modal-card {
  transition: transform 0.3s ease;
}

.modal-enter-from .modal-card,
.modal-leave-to .modal-card {
  transform: scale(0.9);
}
</style>
