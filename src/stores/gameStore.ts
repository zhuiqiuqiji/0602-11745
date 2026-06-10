import { defineStore } from 'pinia'
import { reactive, ref, computed } from 'vue'
import { GameEngine } from '../game/GameEngine'
import { Renderer } from '../game/Renderer'
import type { Point, AircraftData, GameState } from '../game/types'
import { TIME_SCALES } from '../game/constants'

export const useGameStore = defineStore('game', () => {
  const engine = new GameEngine()
  const renderer = new Renderer()
  const state = reactive<GameState>(engine.state)
  const isInitialized = ref(false)

  engine.onStateChange = () => {
    Object.assign(state, engine.state)
  }

  function startGame() { engine.start(); isInitialized.value = true }
  function resetGame() { engine.reset(); Object.assign(state, engine.state); isInitialized.value = false; engine.start(); isInitialized.value = true }
  function selectAircraft(id: string | null) { engine.selectAircraft(id) }
  function setAircraftPath(id: string, path: Point[]) { engine.setAircraftPath(id, path) }
  function setAircraftHold(id: string) { engine.setAircraftHold(id) }
  function addDragPoint(point: Point) { engine.addDragPoint(point) }
  function clearDragPath() { engine.clearDragPath() }
  function getCanvasPoint(clientX: number, clientY: number, canvas: HTMLCanvasElement): Point { return engine.getCanvasPoint(clientX, clientY, canvas) }
  function setTimeScale(scale: number) { engine.setTimeScale(scale) }
  function togglePause() { engine.togglePause() }

  function findAircraftAtPoint(point: Point): AircraftData | null {
    const hitRadius = 30
    for (const aircraft of state.aircrafts) {
      const dx = aircraft.x - point.x
      const dy = aircraft.y - point.y
      if (Math.sqrt(dx * dx + dy * dy) <= hitRadius) return aircraft
    }
    return null
  }

  function draw(ctx: CanvasRenderingContext2D, width: number, height: number) {
    renderer.draw(ctx, state, width, height)
  }

  const sortedAircrafts = computed(() => {
    return [...state.aircrafts].sort((a, b) => {
      if (a.isEmergency !== b.isEmergency) return a.isEmergency ? -1 : 1
      return a.fuel - b.fuel
    })
  })

  const currentTimeScaleIndex = computed(() => {
    const idx = TIME_SCALES.indexOf(state.timeScale as any)
    return idx >= 0 ? idx : 1
  })

  function cycleTimeScale() {
    const idx = currentTimeScaleIndex.value
    const next = (idx + 1) % TIME_SCALES.length
    setTimeScale(TIME_SCALES[next])
  }

  return {
    state, isInitialized, startGame, resetGame, selectAircraft, setAircraftPath,
    setAircraftHold, addDragPoint, clearDragPath, getCanvasPoint, setTimeScale,
    togglePause, findAircraftAtPoint, draw, sortedAircrafts, currentTimeScaleIndex, cycleTimeScale,
  }
})
