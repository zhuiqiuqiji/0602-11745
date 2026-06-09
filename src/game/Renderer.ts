import type { GameState, AircraftData } from './types'
import {
  VIRTUAL_WIDTH,
  VIRTUAL_HEIGHT,
  AIRCRAFT_CONFIGS,
  PARKING_DEFINITIONS,
  RUNWAY_DEFINITIONS,
} from './constants'

export class Renderer {
  private _time: number = 0

  draw(ctx: CanvasRenderingContext2D, state: GameState, canvasWidth: number, canvasHeight: number): void {
    this._time = performance.now() / 1000

    const scale = Math.min(canvasWidth / VIRTUAL_WIDTH, canvasHeight / VIRTUAL_HEIGHT)
    const offsetX = (canvasWidth - VIRTUAL_WIDTH * scale) / 2
    const offsetY = (canvasHeight - VIRTUAL_HEIGHT * scale) / 2

    ctx.clearRect(0, 0, canvasWidth, canvasHeight)
    ctx.save()
    ctx.translate(offsetX, offsetY)
    ctx.scale(scale, scale)

    ctx.beginPath()
    ctx.rect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT)
    ctx.clip()

    this.drawBackground(ctx, VIRTUAL_WIDTH, VIRTUAL_HEIGHT)
    this.drawRadarGrid(ctx, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, this._time)
    this.drawBuildings(ctx)
    this.drawTaxiways(ctx)
    this.drawRunways(ctx, state)
    this.drawParkingSpots(ctx, state)
    this.drawFlightPaths(ctx, state)
    this.drawDragPath(ctx, state)
    this.drawAircraft(ctx, state, this._time)
    this.drawWarnings(ctx, state, this._time)
    this.drawHUD(ctx, state, VIRTUAL_WIDTH, VIRTUAL_HEIGHT)

    ctx.restore()
  }

  drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7)
    gradient.addColorStop(0, '#0d1f3c')
    gradient.addColorStop(1, '#060d1a')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)

    ctx.strokeStyle = 'rgba(0,255,136,0.03)'
    ctx.lineWidth = 1
    for (let x = 0; x < w; x += 50) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let y = 0; y < h; y += 50) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
  }

  drawRadarGrid(ctx: CanvasRenderingContext2D, w: number, h: number, time: number): void {
    const cx = w / 2
    const cy = h / 2
    const maxRadius = Math.max(w, h) * 0.7

    ctx.strokeStyle = 'rgba(0,255,136,0.05)'
    ctx.lineWidth = 1

    for (let r = 100; r <= maxRadius; r += 100) {
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.stroke()
    }

    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + Math.cos(angle) * maxRadius, cy + Math.sin(angle) * maxRadius)
      ctx.stroke()
    }

    const scanAngle = time * 0.3
    this._drawScanLine(ctx, cx, cy, maxRadius, scanAngle)
  }

  private _drawScanLine(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, angle: number): void {
    const sweepAngle = 0.4
    for (let i = 0; i < 20; i++) {
      const a = angle - (i / 20) * sweepAngle
      const alpha = 0.12 * (1 - i / 20)
      ctx.strokeStyle = `rgba(0,255,136,${alpha})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius)
      ctx.stroke()
    }
  }

  drawBuildings(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = 'rgba(20,35,60,0.6)'
    ctx.strokeStyle = 'rgba(0,255,136,0.08)'
    ctx.lineWidth = 1

    const terminalX = 460
    const terminalY = 410
    const terminalW = 280
    const terminalH = 60
    ctx.fillRect(terminalX, terminalY, terminalW, terminalH)
    ctx.strokeRect(terminalX, terminalY, terminalW, terminalH)

    ctx.fillStyle = 'rgba(0,255,136,0.06)'
    for (let i = 0; i < 5; i++) {
      const gx = terminalX + 20 + i * 55
      const gy = terminalY + 10
      ctx.fillRect(gx, gy, 35, 18)
    }

    ctx.fillStyle = 'rgba(20,35,60,0.6)'
    ctx.strokeStyle = 'rgba(0,255,136,0.1)'
    const towerX = 575
    const towerY = 380
    ctx.beginPath()
    ctx.arc(towerX + 25, towerY, 18, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    const pulse = Math.sin(this._time * 2) * 0.2 + 0.5
    ctx.fillStyle = `rgba(0,255,136,${pulse * 0.15})`
    ctx.beginPath()
    ctx.arc(towerX + 25, towerY, 25, 0, Math.PI * 2)
    ctx.fill()
  }

  drawRunways(ctx: CanvasRenderingContext2D, state: GameState): void {
    const runwayLabels = ['09L/27R', '18/36']

    for (let ri = 0; ri < state.runways.length; ri++) {
      const runway = state.runways[ri]
      const x = Math.min(runway.startX, runway.endX)
      const y = Math.min(runway.startY, runway.endY) - runway.width / 2
      const rw = Math.abs(runway.endX - runway.startX)
      const rh = runway.width

      ctx.fillStyle = '#1a2035'
      ctx.fillRect(x, y, rw, rh)

      const statusColor = runway.status === 'idle' ? 'rgba(255,255,255,0.12)' : runway.status === 'landing' ? 'rgba(0,255,136,0.25)' : 'rgba(255,170,0,0.25)'
      ctx.strokeStyle = statusColor
      ctx.lineWidth = 1
      ctx.strokeRect(x, y, rw, rh)

      if (runway.status !== 'idle') {
        const glowAlpha = (Math.sin(this._time * 3) * 0.1 + 0.15)
        const glowColor = runway.status === 'landing' ? `rgba(0,255,136,${glowAlpha})` : `rgba(255,170,0,${glowAlpha})`
        ctx.shadowColor = runway.status === 'landing' ? '#00ff88' : '#ffaa00'
        ctx.shadowBlur = 15
        ctx.strokeStyle = glowColor
        ctx.lineWidth = 2
        ctx.strokeRect(x, y, rw, rh)
        ctx.shadowBlur = 0
      }

      ctx.setLineDash([15, 10])
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(runway.startX + 30, (runway.startY + runway.endY) / 2)
      ctx.lineTo(runway.endX - 30, (runway.startY + runway.endY) / 2)
      ctx.stroke()
      ctx.setLineDash([])

      const thresholdLen = 14
      const thresholdGap = 7
      for (const endX of [runway.startX + 12, runway.endX - 12]) {
        const midY = (runway.startY + runway.endY) / 2
        for (let dy = -runway.width / 2 + 5; dy < runway.width / 2 - 5; dy += thresholdGap) {
          ctx.fillStyle = 'rgba(255,255,255,0.45)'
          ctx.fillRect(endX - thresholdLen / 2, midY + dy, thresholdLen, 2.5)
        }
      }

      ctx.fillStyle = 'rgba(255,255,255,0.2)'
      ctx.font = '10px monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText(runwayLabels[ri] || `RWY${runway.id}`, (runway.startX + runway.endX) / 2, runway.endY + runway.width / 2 + 4)
    }
  }

  drawParkingSpots(ctx: CanvasRenderingContext2D, state: GameState): void {
    const spotW = 40
    const spotH = 30

    for (const spot of state.parkingSpots) {
      const x = spot.x - spotW / 2
      const y = spot.y - spotH / 2

      ctx.fillStyle = spot.occupied ? 'rgba(15,30,55,0.5)' : 'rgba(20,40,70,0.3)'
      ctx.fillRect(x, y, spotW, spotH)

      ctx.strokeStyle = spot.occupied ? 'rgba(255,255,255,0.08)' : 'rgba(0,255,136,0.15)'
      ctx.lineWidth = 1
      ctx.setLineDash([4, 4])
      ctx.strokeRect(x, y, spotW, spotH)
      ctx.setLineDash([])

      if (!spot.occupied) {
        ctx.fillStyle = 'rgba(0,255,136,0.2)'
        ctx.font = '10px monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(`P${spot.id}`, spot.x, spot.y)
      }
    }
  }

  drawTaxiways(ctx: CanvasRenderingContext2D): void {
    ctx.strokeStyle = 'rgba(255,255,255,0.04)'
    ctx.lineWidth = 20
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    const rwy0y = RUNWAY_DEFINITIONS[0].startY
    const rwy1y = RUNWAY_DEFINITIONS[1].startY

    for (const parking of PARKING_DEFINITIONS) {
      const targetY = parking.y < (rwy0y + rwy1y) / 2 ? rwy0y + 30 : rwy1y + 30

      ctx.beginPath()
      ctx.moveTo(parking.x, parking.y - 15)
      ctx.lineTo(parking.x, targetY)
      ctx.stroke()
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.03)'
    ctx.lineWidth = 16
    ctx.beginPath()
    ctx.moveTo(PARKING_DEFINITIONS[0].x, rwy1y + 30)
    ctx.lineTo(PARKING_DEFINITIONS[3].x, rwy1y + 30)
    ctx.stroke()

    ctx.lineCap = 'butt'
    ctx.lineJoin = 'miter'
  }

  drawFlightPaths(ctx: CanvasRenderingContext2D, state: GameState): void {
    for (const aircraft of state.aircrafts) {
      if (aircraft.path.length < 2) continue

      const config = AIRCRAFT_CONFIGS[aircraft.type]
      const remaining = aircraft.path.slice(aircraft.pathIndex)
      if (remaining.length < 2) continue

      ctx.setLineDash([6, 4])
      ctx.strokeStyle = config.color + '55'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(aircraft.x, aircraft.y)
      for (let i = 0; i < remaining.length; i++) {
        ctx.lineTo(remaining[i].x, remaining[i].y)
      }
      ctx.stroke()
      ctx.setLineDash([])

      if (remaining.length > 0) {
        const lastPt = remaining[remaining.length - 1]
        ctx.fillStyle = config.color + '44'
        ctx.beginPath()
        ctx.arc(lastPt.x, lastPt.y, 5, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  drawDragPath(ctx: CanvasRenderingContext2D, state: GameState): void {
    if (state.dragPath.length < 2) return

    ctx.shadowColor = '#00ff88'
    ctx.shadowBlur = 8
    ctx.setLineDash([4, 4])
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(state.dragPath[0].x, state.dragPath[0].y)
    for (let i = 1; i < state.dragPath.length; i++) {
      ctx.lineTo(state.dragPath[i].x, state.dragPath[i].y)
    }
    ctx.stroke()
    ctx.setLineDash([])
    ctx.shadowBlur = 0
  }

  drawAircraft(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
    for (const aircraft of state.aircrafts) {
      const config = AIRCRAFT_CONFIGS[aircraft.type]
      const size = config.size

      this._drawTrail(ctx, aircraft, config.color)

      ctx.save()
      ctx.translate(aircraft.x, aircraft.y)
      ctx.rotate(aircraft.angle)

      const isSelected = state.selectedAircraftId === aircraft.id

      ctx.shadowColor = config.color
      ctx.shadowBlur = isSelected ? 20 : 10

      if (aircraft.warningLevel === 'critical') {
        const flash = Math.sin(time * 8) > 0
        if (flash) {
          ctx.shadowColor = '#ff0000'
          ctx.shadowBlur = 22
        }
      }

      ctx.fillStyle = config.color
      ctx.beginPath()
      ctx.moveTo(size, 0)
      ctx.lineTo(-size * 0.7, -size * 0.5)
      ctx.lineTo(-size * 0.35, 0)
      ctx.lineTo(-size * 0.7, size * 0.5)
      ctx.closePath()
      ctx.fill()

      if (isSelected) {
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 1.5
        ctx.stroke()
      }

      ctx.shadowBlur = 0
      ctx.restore()

      if (isSelected) {
        ctx.strokeStyle = 'rgba(255,255,255,0.3)'
        ctx.lineWidth = 1
        ctx.setLineDash([3, 3])
        ctx.beginPath()
        ctx.arc(aircraft.x, aircraft.y, size + 10, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
      }

      this._drawFuelBar(ctx, aircraft)
      this._drawAircraftLabel(ctx, aircraft, config)
      this._drawIntentIcon(ctx, aircraft)
    }
  }

  private _drawTrail(ctx: CanvasRenderingContext2D, aircraft: AircraftData, color: string): void {
    if (aircraft.trail.length < 2) return
    for (let i = 1; i < aircraft.trail.length; i++) {
      const alpha = (i / aircraft.trail.length) * 0.35
      const width = 3 * (i / aircraft.trail.length)
      ctx.strokeStyle = color + Math.round(alpha * 255).toString(16).padStart(2, '0')
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(aircraft.trail[i - 1].x, aircraft.trail[i - 1].y)
      ctx.lineTo(aircraft.trail[i].x, aircraft.trail[i].y)
      ctx.stroke()
    }
  }

  private _drawFuelBar(ctx: CanvasRenderingContext2D, aircraft: AircraftData): void {
    const barW = 26
    const barH = 3
    const barX = aircraft.x - barW / 2
    const barY = aircraft.y - AIRCRAFT_CONFIGS[aircraft.type].size - 12
    const fuelPct = Math.max(0, aircraft.fuel / aircraft.maxFuel)

    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2)

    let barColor: string
    if (fuelPct > 0.5) {
      barColor = '#44ff88'
    } else if (fuelPct > 0.3) {
      barColor = '#ffcc00'
    } else {
      barColor = '#ff4444'
    }

    ctx.fillStyle = barColor
    ctx.fillRect(barX, barY, barW * fuelPct, barH)
  }

  private _drawAircraftLabel(ctx: CanvasRenderingContext2D, aircraft: AircraftData, config: (typeof AIRCRAFT_CONFIGS)[keyof typeof AIRCRAFT_CONFIGS]): void {
    ctx.fillStyle = 'rgba(255,255,255,0.65)'
    ctx.font = '9px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.fillText(aircraft.id, aircraft.x, aircraft.y - config.size - 14)
  }

  private _drawIntentIcon(ctx: CanvasRenderingContext2D, aircraft: AircraftData): void {
    const config = AIRCRAFT_CONFIGS[aircraft.type]
    const iconY = aircraft.y + config.size + 6
    ctx.font = '8px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    if (aircraft.intent === 'land') {
      ctx.fillStyle = 'rgba(0,221,255,0.6)'
      ctx.fillText('▼', aircraft.x, iconY)
    } else {
      ctx.fillStyle = 'rgba(255,170,0,0.6)'
      ctx.fillText('▲', aircraft.x, iconY)
    }
  }

  drawWarnings(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
    for (const warning of state.warnings) {
      const pulse = Math.sin(time * 6) * 0.3 + 0.7
      const radius = 35 * pulse

      const color = warning.level === 'critical' ? '255,50,50' : '255,200,50'
      const alpha = 0.3 * pulse

      ctx.strokeStyle = `rgba(${color},${alpha})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(warning.x, warning.y, radius, 0, Math.PI * 2)
      ctx.stroke()

      ctx.fillStyle = `rgba(${color},${alpha * 0.2})`
      ctx.beginPath()
      ctx.arc(warning.x, warning.y, radius, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  drawHUD(ctx: CanvasRenderingContext2D, state: GameState, w: number, _h: number): void {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'
    ctx.fillRect(0, 0, w, 28)

    ctx.fillStyle = 'rgba(255,255,255,0.45)'
    ctx.font = '10px monospace'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(`SCORE ${state.score}`, 10, 14)

    ctx.fillStyle = 'rgba(0,221,255,0.45)'
    ctx.fillText(`STREAK ${state.currentStreak}`, 110, 14)

    ctx.fillStyle = 'rgba(255,170,0,0.45)'
    ctx.fillText(`LV ${state.difficulty}`, 210, 14)

    ctx.fillStyle = 'rgba(136,255,68,0.45)'
    ctx.fillText(`DISP ${state.totalDispatched}`, 270, 14)

    ctx.textAlign = 'right'
    ctx.fillStyle = 'rgba(0,255,136,0.45)'
    ctx.fillText(`BEST ${state.highScore}`, w - 10, 14)

    ctx.textAlign = 'left'
  }
}
