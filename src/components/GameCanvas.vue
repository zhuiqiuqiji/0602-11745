<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useGameStore } from '../stores/gameStore'
import type { Point } from '../game/types'
import { PATH_SAMPLE_DISTANCE } from '../game/constants'

const store = useGameStore()
const canvasEl = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let animId = 0
let isDragging = false
let lastDragPoint: Point | null = null

function resizeCanvas() {
  const canvas = canvasEl.value
  if (!canvas) return
  const parent = canvas.parentElement
  if (!parent) return
  canvas.width = parent.clientWidth
  canvas.height = parent.clientHeight
}

function renderLoop() {
  if (!ctx || !canvasEl.value) return
  store.draw(ctx, canvasEl.value.width, canvasEl.value.height)
  animId = requestAnimationFrame(renderLoop)
}

function handleMouseDown(e: MouseEvent) {
  if (!canvasEl.value) return
  const point = store.getCanvasPoint(e.clientX, e.clientY, canvasEl.value)
  const aircraft = store.findAircraftAtPoint(point)
  if (aircraft) {
    store.selectAircraft(aircraft.id)
    store.clearDragPath()
    isDragging = true
    lastDragPoint = point
    store.addDragPoint({ x: aircraft.x, y: aircraft.y })
    store.addDragPoint(point)
  } else {
    store.selectAircraft(null)
    store.clearDragPath()
  }
}

function handleMouseMove(e: MouseEvent) {
  if (!isDragging || !canvasEl.value || !lastDragPoint) return
  const point = store.getCanvasPoint(e.clientX, e.clientY, canvasEl.value)
  const dx = point.x - lastDragPoint.x
  const dy = point.y - lastDragPoint.y
  if (Math.sqrt(dx * dx + dy * dy) >= PATH_SAMPLE_DISTANCE) {
    store.addDragPoint(point)
    lastDragPoint = point
  }
}

function handleMouseUp() {
  if (!isDragging) return
  isDragging = false
  const selectedId = store.state.selectedAircraftId
  if (selectedId && store.state.dragPath.length >= 2) {
    store.setAircraftPath(selectedId, [...store.state.dragPath])
  }
  store.clearDragPath()
  lastDragPoint = null
}

function handleTouchStart(e: TouchEvent) {
  e.preventDefault()
  const touch = e.touches[0]
  handleMouseDown({ clientX: touch.clientX, clientY: touch.clientY } as MouseEvent)
}

function handleTouchMove(e: TouchEvent) {
  e.preventDefault()
  const touch = e.touches[0]
  handleMouseMove({ clientX: touch.clientX, clientY: touch.clientY } as MouseEvent)
}

function handleTouchEnd(e: TouchEvent) {
  e.preventDefault()
  handleMouseUp()
}

onMounted(() => {
  const canvas = canvasEl.value
  if (!canvas) return
  ctx = canvas.getContext('2d')
  resizeCanvas()
  window.addEventListener('resize', resizeCanvas)
  window.addEventListener('mouseup', handleMouseUp)
  window.addEventListener('touchend', handleTouchEnd)
  renderLoop()
})

onUnmounted(() => {
  cancelAnimationFrame(animId)
  window.removeEventListener('resize', resizeCanvas)
  window.removeEventListener('mouseup', handleMouseUp)
  window.removeEventListener('touchend', handleTouchEnd)
})
</script>

<template>
  <canvas
    ref="canvasEl"
    class="game-canvas"
    @mousedown="handleMouseDown"
    @mousemove="handleMouseMove"
    @touchstart="handleTouchStart"
    @touchmove="handleTouchMove"
  />
</template>

<style scoped>
.game-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: crosshair;
}
</style>
