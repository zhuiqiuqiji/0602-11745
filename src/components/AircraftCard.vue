<script setup lang="ts">
import type { AircraftData } from '../game/types'
import { AIRCRAFT_CONFIGS } from '../game/constants'

const props = defineProps<{
  aircraft: AircraftData
  isSelected: boolean
}>()

const emit = defineEmits<{
  select: []
}>()

const statusLabels: Record<string, string> = {
  parked: '停靠',
  taxiing: '滑行',
  approaching: '进近',
  landing: '降落',
  taking_off: '起飞',
  emergency: '紧急',
  holding: '盘旋等待',
  completed: '完成',
}

const intentLabels: Record<string, string> = {
  land: '降落',
  takeoff: '起飞',
}

const zoneLabels: Record<string, string> = {
  area: '区域',
  approach: '进近',
  tower: '塔台',
}

const emergencyTypeLabels: Record<string, string> = {
  mechanical: '机械故障',
  weather_diversion: '天气改航',
  collision_risk: '碰撞风险',
}

function fuelColor(fuel: number, maxFuel: number): string {
  const pct = fuel / maxFuel
  if (pct > 0.5) return '#44ff88'
  if (pct > 0.3) return '#ffcc00'
  return '#ff4444'
}

function fuelPercent(fuel: number, maxFuel: number): number {
  return Math.max(0, Math.round((fuel / maxFuel) * 100))
}
</script>

<template>
  <div
    class="aircraft-card"
    :class="{
      selected: isSelected,
      warning: aircraft.warningLevel === 'low',
      critical: aircraft.warningLevel === 'critical',
      emergency: aircraft.isEmergency,
    }"
    @click="emit('select')"
  >
    <div class="card-header">
      <span class="aircraft-id" :style="{ color: AIRCRAFT_CONFIGS[aircraft.type].color }">
        {{ aircraft.id }}
      </span>
      <span class="aircraft-type">{{ AIRCRAFT_CONFIGS[aircraft.type].label }}</span>
      <span v-if="aircraft.isEmergency" class="emergency-badge">
        {{ emergencyTypeLabels[aircraft.emergencyType] || '紧急' }}
      </span>
      <span class="zone-badge" :class="aircraft.controlZone">
        {{ zoneLabels[aircraft.controlZone] }}
      </span>
      <span class="aircraft-intent" :class="aircraft.intent">
        {{ intentLabels[aircraft.intent] }}
      </span>
    </div>
    <div class="card-body">
      <div class="status-row">
        <span class="status-label">状态</span>
        <span class="status-value" :class="aircraft.status">
          <span v-if="aircraft.status === 'holding'" class="holding-icon">⟳</span>
          {{ statusLabels[aircraft.status] }}
        </span>
      </div>
      <div class="fuel-row">
        <span class="fuel-label">燃油</span>
        <div class="fuel-bar-bg">
          <div
            class="fuel-bar-fill"
            :style="{
              width: fuelPercent(aircraft.fuel, aircraft.maxFuel) + '%',
              backgroundColor: fuelColor(aircraft.fuel, aircraft.maxFuel),
            }"
          />
        </div>
        <span class="fuel-pct" :style="{ color: fuelColor(aircraft.fuel, aircraft.maxFuel) }">
          {{ fuelPercent(aircraft.fuel, aircraft.maxFuel) }}%
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.aircraft-card {
  background: rgba(15, 30, 55, 0.8);
  border: 1px solid rgba(0, 255, 136, 0.1);
  border-radius: 8px;
  padding: 10px 12px;
  margin-bottom: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.aircraft-card:hover {
  border-color: rgba(0, 255, 136, 0.3);
  background: rgba(20, 40, 70, 0.9);
}

.aircraft-card.selected {
  border-color: rgba(0, 255, 136, 0.6);
  box-shadow: 0 0 12px rgba(0, 255, 136, 0.15);
}

.aircraft-card.warning {
  border-color: rgba(255, 170, 0, 0.5);
}

.aircraft-card.critical {
  border-color: rgba(255, 51, 85, 0.6);
  animation: pulse-critical 0.8s ease-in-out infinite;
}

.aircraft-card.emergency {
  border-color: rgba(255, 51, 85, 0.5);
  background: rgba(60, 15, 20, 0.8);
}

@keyframes pulse-critical {
  0%, 100% { box-shadow: 0 0 8px rgba(255, 51, 85, 0.2); }
  50% { box-shadow: 0 0 16px rgba(255, 51, 85, 0.4); }
}

.card-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.aircraft-id {
  font-family: 'Orbitron', monospace;
  font-size: 13px;
  font-weight: 700;
}

.aircraft-type {
  font-family: 'Rajdhani', sans-serif;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
}

.emergency-badge {
  font-family: 'Rajdhani', sans-serif;
  font-size: 10px;
  font-weight: 600;
  color: #ff4444;
  background: rgba(255, 51, 85, 0.15);
  padding: 1px 5px;
  border-radius: 3px;
  animation: badge-flash 1.2s ease-in-out infinite;
}

@keyframes badge-flash {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.zone-badge {
  font-family: 'Rajdhani', sans-serif;
  font-size: 10px;
  font-weight: 600;
  padding: 1px 5px;
  border-radius: 3px;
}

.zone-badge.area {
  color: rgba(255, 255, 255, 0.5);
  background: rgba(255, 255, 255, 0.06);
}

.zone-badge.approach {
  color: #00ddff;
  background: rgba(0, 221, 255, 0.1);
}

.zone-badge.tower {
  color: #00ff88;
  background: rgba(0, 255, 136, 0.1);
}

.aircraft-intent {
  margin-left: auto;
  font-family: 'Rajdhani', sans-serif;
  font-size: 11px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 3px;
  text-transform: uppercase;
}

.aircraft-intent.land {
  color: #00ddff;
  background: rgba(0, 221, 255, 0.1);
}

.aircraft-intent.takeoff {
  color: #ffaa00;
  background: rgba(255, 170, 0, 0.1);
}

.card-body {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.status-row, .fuel-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-label, .fuel-label {
  font-family: 'Rajdhani', sans-serif;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.35);
  min-width: 32px;
}

.status-value {
  font-family: 'Rajdhani', sans-serif;
  font-size: 12px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.7);
  display: flex;
  align-items: center;
  gap: 4px;
}

.status-value.approaching { color: #00ddff; }
.status-value.taxiing { color: #ffaa00; }
.status-value.parked { color: #888; }
.status-value.emergency { color: #ff4444; }
.status-value.landing { color: #00ff88; }
.status-value.taking_off { color: #00ff88; }
.status-value.holding { color: #ffaa00; }

.holding-icon {
  display: inline-block;
  animation: spin-hold 2s linear infinite;
  font-size: 13px;
}

@keyframes spin-hold {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.fuel-bar-bg {
  flex: 1;
  height: 4px;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 2px;
  overflow: hidden;
}

.fuel-bar-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.3s ease;
}

.fuel-pct {
  font-family: 'Orbitron', monospace;
  font-size: 10px;
  min-width: 34px;
  text-align: right;
}
</style>
