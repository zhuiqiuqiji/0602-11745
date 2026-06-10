import type { GameState, AircraftData, WeatherZone } from './types'
import {
  VIRTUAL_WIDTH,
  VIRTUAL_HEIGHT,
  AIRCRAFT_CONFIGS,
  BUILDING_DEFINITIONS,
  TAXIWAY_DEFINITIONS,
  RUNWAY_DEFINITIONS,
  PARKING_DEFINITIONS,
  AIRPORT_DEFINITIONS,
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
    this.drawControlZones(ctx, state)
    this.drawTaxiways(ctx)
    this.drawRunways(ctx, state)
    this.drawParkingSpots(ctx, state)
    this.drawBuildings(ctx)
    this.drawWeatherZones(ctx, state, this._time)
    this.drawFlightPaths(ctx, state)
    this.drawDragPath(ctx, state)
    this.drawAircraft(ctx, state, this._time)
    this.drawWarnings(ctx, state, this._time)
    this.drawEmergencyAlerts(ctx, state, this._time)
    this.drawHUD(ctx, state, VIRTUAL_WIDTH, VIRTUAL_HEIGHT)

    ctx.restore()
  }

  drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7)
    gradient.addColorStop(0, '#0d1f3c')
    gradient.addColorStop(0.5, '#091629')
    gradient.addColorStop(1, '#050c18')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)

    ctx.strokeStyle = 'rgba(0,255,136,0.025)'
    ctx.lineWidth = 0.5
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

    ctx.strokeStyle = 'rgba(0,255,136,0.04)'
    ctx.lineWidth = 0.8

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
    const steps = 25
    for (let i = 0; i < steps; i++) {
      const a = angle - (i / steps) * sweepAngle
      const alpha = 0.15 * (1 - i / steps)
      ctx.strokeStyle = `rgba(0,255,136,${alpha})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius)
      ctx.stroke()
    }

    ctx.shadowColor = '#00ff88'
    ctx.shadowBlur = 12
    ctx.strokeStyle = 'rgba(0,255,136,0.35)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius)
    ctx.stroke()
    ctx.shadowBlur = 0
  }

  drawControlZones(ctx: CanvasRenderingContext2D, state: GameState): void {
    for (const airport of state.airports) {
      const zones = [
        { radius: airport.areaRadius, color: 'rgba(0,255,136,0.06)', label: 'AREA', dash: [12, 8] },
        { radius: airport.approachRadius, color: 'rgba(0,221,255,0.08)', label: 'APP', dash: [8, 6] },
        { radius: airport.towerRadius, color: 'rgba(255,255,255,0.1)', label: 'TWR', dash: [5, 4] },
      ]

      for (const zone of zones) {
        ctx.setLineDash(zone.dash)
        ctx.strokeStyle = zone.color
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(airport.x, airport.y, zone.radius, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])

        const labelAngle = -Math.PI / 4
        const labelX = airport.x + Math.cos(labelAngle) * zone.radius
        const labelY = airport.y + Math.sin(labelAngle) * zone.radius

        ctx.save()
        ctx.font = '8px monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        const textWidth = ctx.measureText(zone.label).width
        ctx.fillStyle = 'rgba(5,12,24,0.7)'
        ctx.fillRect(labelX - textWidth / 2 - 3, labelY - 5, textWidth + 6, 10)
        ctx.fillStyle = zone.color.replace(/[\d.]+\)$/, '0.6)')
        ctx.fillText(zone.label, labelX, labelY)
        ctx.restore()
      }

      ctx.font = 'bold 11px monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = 'rgba(255,255,255,0.18)'
      ctx.fillText(airport.code, airport.x, airport.y)
    }
  }

  drawRunways(ctx: CanvasRenderingContext2D, state: GameState): void {
    for (const runway of state.runways) {
      const x = Math.min(runway.startX, runway.endX)
      const y = Math.min(runway.startY, runway.endY) - runway.width / 2
      const rw = Math.abs(runway.endX - runway.startX)
      const rh = runway.width

      ctx.fillStyle = '#141e30'
      ctx.fillRect(x, y, rw, rh)

      const statusColor =
        runway.status === 'idle'
          ? 'rgba(255,255,255,0.12)'
          : runway.status === 'landing'
            ? 'rgba(0,255,136,0.25)'
            : 'rgba(255,170,0,0.25)'
      ctx.strokeStyle = statusColor
      ctx.lineWidth = 1
      ctx.strokeRect(x, y, rw, rh)

      if (runway.status !== 'idle') {
        const glowAlpha = Math.sin(this._time * 3) * 0.1 + 0.15
        const isLanding = runway.status === 'landing'
        ctx.shadowColor = isLanding ? '#00ff88' : '#ffaa00'
        ctx.shadowBlur = 18
        ctx.strokeStyle = isLanding
          ? `rgba(0,255,136,${glowAlpha})`
          : `rgba(255,170,0,${glowAlpha})`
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

      ctx.fillStyle = 'rgba(255,255,255,0.22)'
      ctx.font = '10px monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText(
        runway.name,
        (runway.startX + runway.endX) / 2,
        Math.max(runway.startY, runway.endY) + runway.width / 2 + 4,
      )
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

      ctx.fillStyle = spot.occupied ? 'rgba(255,255,255,0.12)' : 'rgba(0,255,136,0.25)'
      ctx.font = '10px monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(`P${spot.id}`, spot.x, spot.y)
    }
  }

  drawBuildings(ctx: CanvasRenderingContext2D): void {
    for (const bld of BUILDING_DEFINITIONS) {
      if ('w' in bld && bld.w !== undefined) {
        ctx.fillStyle = 'rgba(20,35,60,0.6)'
        ctx.strokeStyle = 'rgba(0,255,136,0.08)'
        ctx.lineWidth = 1
        ctx.fillRect(bld.x, bld.y, bld.w, bld.h)
        ctx.strokeRect(bld.x, bld.y, bld.w, bld.h)

        const cols = Math.floor(bld.w / 55)
        for (let i = 0; i < cols; i++) {
          const gx = bld.x + 15 + i * ((bld.w - 30) / Math.max(cols - 1, 1))
          const gy = bld.y + 10
          ctx.fillStyle = 'rgba(0,255,136,0.06)'
          ctx.fillRect(gx - 17, gy, 34, 16)
        }

        ctx.fillStyle = 'rgba(0,255,136,0.1)'
        ctx.font = '8px monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        ctx.fillText(bld.label, bld.x + bld.w / 2, bld.y + bld.h + 3)
      } else if ('r' in bld && bld.r !== undefined) {
        ctx.fillStyle = 'rgba(20,35,60,0.6)'
        ctx.strokeStyle = 'rgba(0,255,136,0.12)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(bld.x, bld.y, bld.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()

        const pulse = Math.sin(this._time * 2) * 0.2 + 0.5
        ctx.fillStyle = `rgba(0,255,136,${pulse * 0.15})`
        ctx.beginPath()
        ctx.arc(bld.x, bld.y, bld.r + 8, 0, Math.PI * 2)
        ctx.fill()

        ctx.shadowColor = '#00ff88'
        ctx.shadowBlur = 6 * pulse
        ctx.strokeStyle = `rgba(0,255,136,${pulse * 0.3})`
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(bld.x, bld.y, bld.r + 8, 0, Math.PI * 2)
        ctx.stroke()
        ctx.shadowBlur = 0
      }
    }
  }

  drawTaxiways(ctx: CanvasRenderingContext2D): void {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    for (const taxi of TAXIWAY_DEFINITIONS) {
      if (taxi.points.length < 2) continue
      ctx.strokeStyle = 'rgba(255,255,255,0.04)'
      ctx.lineWidth = 20
      ctx.beginPath()
      ctx.moveTo(taxi.points[0].x, taxi.points[0].y)
      for (let i = 1; i < taxi.points.length; i++) {
        ctx.lineTo(taxi.points[i].x, taxi.points[i].y)
      }
      ctx.stroke()

      ctx.strokeStyle = 'rgba(255,255,200,0.025)'
      ctx.lineWidth = 1.5
      ctx.setLineDash([6, 8])
      ctx.beginPath()
      ctx.moveTo(taxi.points[0].x, taxi.points[0].y)
      for (let i = 1; i < taxi.points.length; i++) {
        ctx.lineTo(taxi.points[i].x, taxi.points[i].y)
      }
      ctx.stroke()
      ctx.setLineDash([])
    }

    ctx.lineCap = 'butt'
    ctx.lineJoin = 'miter'
  }

  drawWeatherZones(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
    for (const zone of state.weatherZones) {
      const lifeRatio = Math.max(0, zone.lifetime / zone.maxLifetime)
      const pulse = Math.sin(time * 3 + zone.id) * 0.15 + 0.85

      ctx.save()
      ctx.globalAlpha = lifeRatio * zone.intensity

      if (zone.type === 'thunderstorm') {
        const r = zone.radius * pulse
        const grad = ctx.createRadialGradient(zone.x, zone.y, 0, zone.x, zone.y, r)
        grad.addColorStop(0, 'rgba(255,30,30,0.15)')
        grad.addColorStop(0.6, 'rgba(255,30,30,0.08)')
        grad.addColorStop(1, 'rgba(255,30,30,0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(zone.x, zone.y, r, 0, Math.PI * 2)
        ctx.fill()

        ctx.strokeStyle = `rgba(255,50,50,${0.4 * pulse})`
        ctx.lineWidth = 2
        ctx.shadowColor = '#ff3333'
        ctx.shadowBlur = 10
        ctx.beginPath()
        ctx.arc(zone.x, zone.y, r, 0, Math.PI * 2)
        ctx.stroke()
        ctx.shadowBlur = 0

        this._drawLightningBolts(ctx, zone.x, zone.y, zone.radius * 0.7, time, zone.id)
      } else if (zone.type === 'rain') {
        const r = zone.radius * pulse
        const grad = ctx.createRadialGradient(zone.x, zone.y, 0, zone.x, zone.y, r)
        grad.addColorStop(0, 'rgba(30,100,255,0.12)')
        grad.addColorStop(0.6, 'rgba(30,100,255,0.06)')
        grad.addColorStop(1, 'rgba(30,100,255,0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(zone.x, zone.y, r, 0, Math.PI * 2)
        ctx.fill()

        ctx.strokeStyle = `rgba(50,130,255,${0.3 * pulse})`
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(zone.x, zone.y, r, 0, Math.PI * 2)
        ctx.stroke()

        this._drawRainDots(ctx, zone.x, zone.y, zone.radius * 0.8, time, zone.id)
      } else if (zone.type === 'fog') {
        const r = zone.radius
        const grad = ctx.createRadialGradient(zone.x, zone.y, 0, zone.x, zone.y, r)
        grad.addColorStop(0, 'rgba(200,200,220,0.12)')
        grad.addColorStop(0.5, 'rgba(180,180,200,0.07)')
        grad.addColorStop(1, 'rgba(160,160,180,0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(zone.x, zone.y, r, 0, Math.PI * 2)
        ctx.fill()

        ctx.strokeStyle = `rgba(200,200,220,${0.15 * pulse})`
        ctx.lineWidth = 1
        ctx.setLineDash([4, 6])
        ctx.beginPath()
        ctx.arc(zone.x, zone.y, r, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
      } else if (zone.type === 'wind') {
        const r = zone.radius * pulse
        const grad = ctx.createRadialGradient(zone.x, zone.y, 0, zone.x, zone.y, r)
        grad.addColorStop(0, 'rgba(100,200,255,0.08)')
        grad.addColorStop(1, 'rgba(100,200,255,0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(zone.x, zone.y, r, 0, Math.PI * 2)
        ctx.fill()

        ctx.strokeStyle = `rgba(100,200,255,${0.2 * pulse})`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(zone.x, zone.y, r, 0, Math.PI * 2)
        ctx.stroke()

        this._drawWindLines(ctx, zone.x, zone.y, zone.radius * 0.6, zone.driftAngle, time, zone.id)
      }

      if (lifeRatio < 1) {
        ctx.strokeStyle = `rgba(255,255,255,${0.15 * lifeRatio})`
        ctx.lineWidth = 1.5
        ctx.setLineDash([3, 4])
        ctx.beginPath()
        ctx.arc(zone.x, zone.y, zone.radius * lifeRatio, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
      }

      ctx.globalAlpha = 1
      ctx.restore()
    }
  }

  private _drawLightningBolts(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    time: number,
    seed: number,
  ): void {
    const flashChance = Math.sin(time * 8 + seed * 3.7)
    if (flashChance < 0.3) return

    ctx.strokeStyle = 'rgba(255,255,180,0.7)'
    ctx.shadowColor = '#ffff88'
    ctx.shadowBlur = 12
    ctx.lineWidth = 1.5

    const baseAngle = ((seed * 2.1 + time * 0.5) % (Math.PI * 2))
    const numBolts = flashChance > 0.7 ? 2 : 1
    for (let b = 0; b < numBolts; b++) {
      const angle = baseAngle + b * 2.0
      let bx = cx + Math.cos(angle) * radius * 0.2
      let by = cy + Math.sin(angle) * radius * 0.2
      ctx.beginPath()
      ctx.moveTo(bx, by)
      const segments = 5
      for (let s = 0; s < segments; s++) {
        const t = (s + 1) / segments
        const jitter = ((seed * 7 + s * 13) % 1 - 0.5) * 16
        bx = cx + Math.cos(angle) * radius * t * 0.8 + jitter
        by = cy + Math.sin(angle) * radius * t * 0.8 + jitter * 0.6
        ctx.lineTo(bx, by)
      }
      ctx.stroke()
    }
    ctx.shadowBlur = 0
  }

  private _drawRainDots(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    time: number,
    seed: number,
  ): void {
    ctx.fillStyle = 'rgba(80,150,255,0.5)'
    const count = 20
    for (let i = 0; i < count; i++) {
      const hash = (seed * 31 + i * 73) % 1000 / 1000
      const hash2 = (seed * 17 + i * 59) % 1000 / 1000
      const r = radius * Math.sqrt(hash)
      const angle = hash2 * Math.PI * 2 + time * 0.5
      const dx = cx + Math.cos(angle) * r
      const dy = cy + Math.sin(angle) * r
      const dropLen = 4 + hash * 4
      ctx.fillRect(dx, dy, 1, dropLen)
    }
  }

  private _drawWindLines(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    driftAngle: number,
    time: number,
    seed: number,
  ): void {
    ctx.strokeStyle = 'rgba(100,200,255,0.2)'
    ctx.lineWidth = 1
    const count = 8
    for (let i = 0; i < count; i++) {
      const hash = (seed * 23 + i * 47) % 1000 / 1000
      const offset = (hash - 0.5) * radius * 1.6
      const perpX = Math.cos(driftAngle + Math.PI / 2) * offset
      const perpY = Math.sin(driftAngle + Math.PI / 2) * offset
      const lineLen = 15 + hash * 20
      const phase = ((time * 1.5 + i * 0.4) % 2) / 2
      const slideX = Math.cos(driftAngle) * phase * 40
      const slideY = Math.sin(driftAngle) * phase * 40

      const sx = cx + perpX + slideX - Math.cos(driftAngle) * lineLen / 2
      const sy = cy + perpY + slideY - Math.sin(driftAngle) * lineLen / 2
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.lineTo(sx + Math.cos(driftAngle) * lineLen, sy + Math.sin(driftAngle) * lineLen)
      ctx.stroke()
    }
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
    ctx.shadowBlur = 10
    ctx.setLineDash([4, 4])
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(state.dragPath[0].x, state.dragPath[0].y)
    for (let i = 1; i < state.dragPath.length; i++) {
      ctx.lineTo(state.dragPath[i].x, state.dragPath[i].y)
    }
    ctx.stroke()
    ctx.setLineDash([])
    ctx.shadowBlur = 0

    for (const pt of state.dragPath) {
      ctx.fillStyle = 'rgba(0,255,136,0.3)'
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  drawAircraft(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
    for (const aircraft of state.aircrafts) {
      const config = AIRCRAFT_CONFIGS[aircraft.type]
      const size = config.size
      const isSelected = state.selectedAircraftId === aircraft.id
      const isLowFuel = aircraft.fuel / aircraft.maxFuel < 0.2

      this._drawTrail(ctx, aircraft, config.color)

      if (aircraft.isEmergency) {
        this._drawEmergencyGlow(ctx, aircraft, time)
      }

      ctx.save()
      ctx.translate(aircraft.x, aircraft.y)
      ctx.rotate(aircraft.angle)

      if (isLowFuel) {
        const flash = Math.sin(time * 8) > 0
        if (flash) {
          ctx.shadowColor = '#ff4444'
          ctx.shadowBlur = 22
        } else {
          ctx.shadowColor = config.color
          ctx.shadowBlur = isSelected ? 20 : 10
        }
      } else {
        ctx.shadowColor = config.color
        ctx.shadowBlur = isSelected ? 20 : 10
      }

      ctx.fillStyle = config.color
      if (config.shape === 'heli') {
        this._drawHelicopterShape(ctx, size)
      } else {
        this._drawArrowShape(ctx, size, aircraft.type === 'large_passenger')
      }

      if (isSelected) {
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 1.5
        ctx.stroke()
      }

      ctx.shadowBlur = 0
      ctx.restore()

      if (isSelected) {
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'
        ctx.lineWidth = 1.5
        ctx.setLineDash([3, 3])
        ctx.beginPath()
        ctx.arc(aircraft.x, aircraft.y, size + 12, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])

        const ringPulse = Math.sin(time * 3) * 0.15 + 0.25
        ctx.strokeStyle = `rgba(255,255,255,${ringPulse})`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(aircraft.x, aircraft.y, size + 18, 0, Math.PI * 2)
        ctx.stroke()
      }

      this._drawFuelBar(ctx, aircraft)
      this._drawAircraftLabel(ctx, aircraft, config)
      this._drawIntentIcon(ctx, aircraft)

      if (aircraft.status === 'holding') {
        this._drawHoldingIndicator(ctx, aircraft, time)
      }

      if (aircraft.isEmergency) {
        ctx.font = 'bold 9px monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        const maydayFlash = Math.sin(time * 6) > 0
        ctx.fillStyle = maydayFlash ? 'rgba(255,60,60,0.9)' : 'rgba(255,60,60,0.4)'
        ctx.fillText('MAYDAY', aircraft.x, aircraft.y + config.size + 18)
      }
    }
  }

  private _drawArrowShape(ctx: CanvasRenderingContext2D, size: number, isLarge: boolean): void {
    ctx.beginPath()
    ctx.moveTo(size, 0)
    ctx.lineTo(-size * 0.7, -size * 0.5)
    if (isLarge) {
      ctx.lineTo(-size * 0.4, -size * 0.15)
      ctx.lineTo(-size * 0.9, -size * 0.15)
      ctx.lineTo(-size * 0.9, size * 0.15)
      ctx.lineTo(-size * 0.4, size * 0.15)
      ctx.lineTo(-size * 0.7, size * 0.5)
    } else {
      ctx.lineTo(-size * 0.35, 0)
      ctx.lineTo(-size * 0.7, size * 0.5)
    }
    ctx.closePath()
    ctx.fill()
  }

  private _drawHelicopterShape(ctx: CanvasRenderingContext2D, size: number): void {
    ctx.beginPath()
    ctx.moveTo(size, 0)
    ctx.lineTo(0, -size * 0.6)
    ctx.lineTo(-size, 0)
    ctx.lineTo(0, size * 0.6)
    ctx.closePath()
    ctx.fill()

    const rotorAngle = this._time * 12
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(Math.cos(rotorAngle) * size * 1.2, Math.sin(rotorAngle) * size * 0.3)
    ctx.lineTo(-Math.cos(rotorAngle) * size * 1.2, -Math.sin(rotorAngle) * size * 0.3)
    ctx.stroke()
  }

  private _drawEmergencyGlow(ctx: CanvasRenderingContext2D, aircraft: AircraftData, time: number): void {
    const pulse = Math.sin(time * 4) * 0.3 + 0.5
    const r = AIRCRAFT_CONFIGS[aircraft.type].size + 20
    ctx.fillStyle = `rgba(255,30,30,${pulse * 0.12})`
    ctx.beginPath()
    ctx.arc(aircraft.x, aircraft.y, r, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = `rgba(255,50,50,${pulse * 0.4})`
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(aircraft.x, aircraft.y, r, 0, Math.PI * 2)
    ctx.stroke()
  }

  private _drawTrail(ctx: CanvasRenderingContext2D, aircraft: AircraftData, color: string): void {
    if (aircraft.trail.length < 2) return
    for (let i = 1; i < aircraft.trail.length; i++) {
      const alpha = (i / aircraft.trail.length) * 0.35
      const width = 3 * (i / aircraft.trail.length)
      const hex = Math.round(alpha * 255).toString(16).padStart(2, '0')
      ctx.strokeStyle = color + hex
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

  private _drawAircraftLabel(
    ctx: CanvasRenderingContext2D,
    aircraft: AircraftData,
    config: (typeof AIRCRAFT_CONFIGS)[keyof typeof AIRCRAFT_CONFIGS],
  ): void {
    ctx.fillStyle = 'rgba(255,255,255,0.65)'
    ctx.font = '9px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.fillText(aircraft.callsign || aircraft.id, aircraft.x, aircraft.y - config.size - 14)
  }

  private _drawIntentIcon(ctx: CanvasRenderingContext2D, aircraft: AircraftData): void {
    const config = AIRCRAFT_CONFIGS[aircraft.type]
    const iconY = aircraft.y + config.size + 6
    ctx.font = '9px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    if (aircraft.intent === 'land') {
      ctx.fillStyle = 'rgba(0,221,255,0.7)'
      ctx.fillText('▼', aircraft.x, iconY)
    } else {
      ctx.fillStyle = 'rgba(255,170,0,0.7)'
      ctx.fillText('▲', aircraft.x, iconY)
    }
  }

  private _drawHoldingIndicator(ctx: CanvasRenderingContext2D, aircraft: AircraftData, time: number): void {
    const rotAngle = time * 2
    const r = AIRCRAFT_CONFIGS[aircraft.type].size + 8
    ctx.strokeStyle = 'rgba(255,200,0,0.5)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(aircraft.x, aircraft.y, r, rotAngle, rotAngle + Math.PI * 1.2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(aircraft.x, aircraft.y, r, rotAngle + Math.PI, rotAngle + Math.PI * 2.2)
    ctx.stroke()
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

      if (warning.level === 'critical') {
        ctx.strokeStyle = `rgba(${color},${alpha * 0.5})`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(warning.x, warning.y, radius * 1.4, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
  }

  drawEmergencyAlerts(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
    const activeEmergencies = state.emergencyEvents.filter((e) => !e.resolved)
    if (activeEmergencies.length === 0) return

    const bannerX = VIRTUAL_WIDTH - 280
    let bannerY = 40
    const bannerW = 270
    const bannerH = 36

    for (const emergency of activeEmergencies) {
      const isMechanical = emergency.type === 'mechanical'
      const isCollision = emergency.type === 'collision_risk'

      let bgColor: string
      let borderColor: string
      let glowColor: string
      let icon: string
      if (isMechanical) {
        bgColor = 'rgba(180,20,20,0.7)'
        borderColor = 'rgba(255,60,60,0.8)'
        glowColor = '#ff3333'
        icon = '⚠'
      } else if (isCollision) {
        bgColor = 'rgba(180,150,20,0.7)'
        borderColor = 'rgba(255,220,50,0.8)'
        glowColor = '#ffdd33'
        icon = '⛔'
      } else {
        bgColor = 'rgba(180,120,20,0.7)'
        borderColor = 'rgba(255,180,50,0.8)'
        glowColor = '#ffaa33'
        icon = '🌩'
      }

      ctx.shadowColor = glowColor
      ctx.shadowBlur = 12

      ctx.fillStyle = bgColor
      this._roundRect(ctx, bannerX, bannerY, bannerW, bannerH, 4)
      ctx.fill()

      ctx.strokeStyle = borderColor
      ctx.lineWidth = 1.5
      this._roundRect(ctx, bannerX, bannerY, bannerW, bannerH, 4)
      ctx.stroke()

      ctx.shadowBlur = 0

      const flashAlpha = Math.sin(time * 5) * 0.3 + 0.7
      ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`
      ctx.font = 'bold 10px monospace'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      const shortMsg = emergency.message.length > 30
        ? emergency.message.slice(0, 30) + '...'
        : emergency.message
      ctx.fillText(`${icon} ${shortMsg}`, bannerX + 8, bannerY + bannerH / 2)

      ctx.font = '8px monospace'
      ctx.textAlign = 'right'
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      ctx.fillText(emergency.aircraftId, bannerX + bannerW - 8, bannerY + bannerH / 2)

      bannerY += bannerH + 4
    }
  }

  private _roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.lineTo(x + w - r, y)
    ctx.arcTo(x + w, y, x + w, y + r, r)
    ctx.lineTo(x + w, y + h - r)
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
    ctx.lineTo(x + r, y + h)
    ctx.arcTo(x, y + h, x, y + h - r, r)
    ctx.lineTo(x, y + r)
    ctx.arcTo(x, y, x + r, y, r)
    ctx.closePath()
  }

  drawHUD(ctx: CanvasRenderingContext2D, state: GameState, w: number, h: number): void {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'
    ctx.fillRect(0, 0, w, 30)

    ctx.fillStyle = 'rgba(0,255,136,0.1)'
    ctx.fillRect(0, 29, w, 1)

    ctx.font = '10px monospace'
    ctx.textBaseline = 'middle'

    let hx = 12
    ctx.textAlign = 'left'

    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.fillText(`SCORE`, hx, 15)
    hx += 42
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.fillText(`${state.score}`, hx, 15)
    hx += ctx.measureText(`${state.score}`).width + 16

    ctx.fillStyle = 'rgba(0,221,255,0.55)'
    ctx.fillText(`STREAK`, hx, 15)
    hx += 50
    ctx.fillStyle = 'rgba(0,221,255,0.9)'
    ctx.fillText(`${state.currentStreak}`, hx, 15)
    hx += ctx.measureText(`${state.currentStreak}`).width + 16

    ctx.fillStyle = 'rgba(255,170,0,0.55)'
    ctx.fillText(`LV`, hx, 15)
    hx += 20
    ctx.fillStyle = 'rgba(255,170,0,0.9)'
    ctx.fillText(`${state.difficulty}`, hx, 15)
    hx += ctx.measureText(`${state.difficulty}`).width + 16

    ctx.fillStyle = 'rgba(136,255,68,0.55)'
    ctx.fillText(`DISP`, hx, 15)
    hx += 36
    ctx.fillStyle = 'rgba(136,255,68,0.9)'
    ctx.fillText(`${state.totalDispatched}`, hx, 15)
    hx += ctx.measureText(`${state.totalDispatched}`).width + 16

    const totalSeconds = Math.floor(state.elapsedTime / 1000)
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    ctx.fillStyle = 'rgba(200,200,255,0.55)'
    ctx.fillText(`TIME`, hx, 15)
    hx += 36
    ctx.fillStyle = 'rgba(200,200,255,0.9)'
    ctx.fillText(`${minutes}:${seconds.toString().padStart(2, '0')}`, hx, 15)
    hx += 36

    const visPct = Math.round(state.visibility * 100)
    const visColor = visPct >= 80 ? 'rgba(100,255,150,0.8)' : visPct >= 50 ? 'rgba(255,200,50,0.8)' : 'rgba(255,80,80,0.8)'
    ctx.fillStyle = 'rgba(200,200,200,0.55)'
    ctx.fillText(`VIS`, hx, 15)
    hx += 28
    ctx.fillStyle = visColor
    ctx.fillText(`${visPct}%`, hx, 15)
    hx += 36

    const weatherLabels: Record<string, string> = {
      clear: 'CLEAR',
      rain: 'RAIN',
      thunderstorm: 'STORM',
      fog: 'FOG',
      wind: 'WIND',
    }
    const weatherColors: Record<string, string> = {
      clear: 'rgba(100,255,150,0.8)',
      rain: 'rgba(80,150,255,0.8)',
      thunderstorm: 'rgba(255,80,80,0.8)',
      fog: 'rgba(200,200,200,0.8)',
      wind: 'rgba(100,200,255,0.8)',
    }
    ctx.fillStyle = 'rgba(200,200,200,0.55)'
    ctx.fillText(`W`, hx, 15)
    hx += 16
    ctx.fillStyle = weatherColors[state.globalWeather] || 'rgba(200,200,200,0.8)'
    ctx.fillText(weatherLabels[state.globalWeather] || '??', hx, 15)
    hx += 40

    ctx.fillStyle = 'rgba(200,200,200,0.55)'
    ctx.fillText(`SPD`, hx, 15)
    hx += 28
    ctx.fillStyle = 'rgba(200,200,200,0.9)'
    ctx.fillText(`${state.timeScale}x`, hx, 15)

    ctx.textAlign = 'right'
    ctx.fillStyle = 'rgba(0,255,136,0.55)'
    ctx.fillText(`BEST`, w - 60, 15)
    ctx.fillStyle = 'rgba(0,255,136,0.9)'
    ctx.fillText(`${state.highScore}`, w - 10, 15)

    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, h - 24, w, 24)
    ctx.fillStyle = 'rgba(0,255,136,0.08)'
    ctx.fillRect(0, h - 24, w, 1)

    ctx.font = '9px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(255,255,255,0.3)'
    ctx.fillText(
      '点击飞机选择 | 拖拽规划航线 | 管控起降调度 | 确保安全运行',
      w / 2,
      h - 12,
    )

    ctx.textAlign = 'left'

    if (state.isPaused) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'
      ctx.fillRect(0, 0, w, h)
      ctx.font = 'bold 28px monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      ctx.fillText('PAUSED', w / 2, h / 2)
      ctx.textAlign = 'left'
    }
  }
}
