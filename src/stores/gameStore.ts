import { defineStore } from 'pinia'
import { reactive, ref, computed } from 'vue'
import { GameEngine } from '../game/GameEngine'
import { Renderer } from '../game/Renderer'
import type { Point, AircraftData, GameState } from '../game/types'

export const useGameStore = defineStore('game', () => {
  const engine = new GameEngine()
  const renderer = new Renderer()

  const state = reactive<GameState>(engine.state)
  const isInitialized = ref(false)
  const canvasRef = ref<HTMLCanvasElement | null>(null)

  engine.onStateChange = () => {
    Object.assign(state, engine.state)
  }

  function startGame() {
    engine.start()
    isInitialized.value = true
  }

  function resetGame() {
    engine.reset()
    Object.assign(state, engine.state)
    isInitialized.value = false
    engine.start()
    isInitialized.value = true
  }

  function selectAircraft(id: string | null) {
    engine.selectAircraft(id)
  }

  function setAircraftPath(id: string, path: Point[]) {
    engine.setAircraftPath(id, path)
  }

  function addDragPoint(point: Point) {
    engine.addDragPoint(point)
  }

  function clearDragPath() {
    engine.clearDragPath()
  }

  function getCanvasPoint(clientX: number, clientY: number, canvas: HTMLCanvasElement): Point {
    return engine.getCanvasPoint(clientX, clientY, canvas)
  }

  function findAircraftAtPoint(point: Point): AircraftData | null {
    const hitRadius = 30
    for (const aircraft of state.aircrafts) {
      const dx = aircraft.x - point.x
      const dy = aircraft.y - point.y
      if (Math.sqrt(dx * dx + dy * dy) <= hitRadius) {
        return aircraft
      }
    }
    return null
  }

  function draw(ctx: CanvasRenderingContext2D, width: number, height: number) {
    renderer.draw(ctx, state, width, height)
  }

  const sortedAircrafts = computed(() => {
    return [...state.aircrafts].sort((a, b) => a.fuel - b.fuel)
  })

  return {
    state,
    isInitialized,
    canvasRef,
    startGame,
    resetGame,
    selectAircraft,
    setAircraftPath,
    addDragPoint,
    clearDragPath,
    getCanvasPoint,
    findAircraftAtPoint,
    draw,
    sortedAircrafts,
  }
})
