import type { Point, AircraftData, AircraftType, GameState } from './types'
import {
  VIRTUAL_WIDTH,
  VIRTUAL_HEIGHT,
  COLLISION_RADIUS,
  WARNING_RADIUS,
  BASE_SPAWN_INTERVAL,
  MIN_SPAWN_INTERVAL,
  DIFFICULTY_INCREASE_INTERVAL,
  FUEL_RATE_PARKED,
  FUEL_RATE_FLYING,
  FUEL_RATE_APPROACHING,
  FUEL_WARNING_THRESHOLD,
  FUEL_CRITICAL_THRESHOLD,
  SCORE_TAKEOFF,
  SCORE_LANDING,
  SCORE_EMERGENCY,
  STREAK_BONUS,
  RUNWAY_LANDING_TOLERANCE,
  SCREEN_EDGE_TOLERANCE,
  TRAIL_MAX_LENGTH,
  TRAIL_SAMPLE_INTERVAL,
  AIRCRAFT_CONFIGS,
  RUNWAY_DEFINITIONS,
  PARKING_DEFINITIONS,
  SPAWN_EDGES,
} from './constants'

function distance(a: Point, b: Point): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return Math.sqrt(dx * dx + dy * dy)
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export class GameEngine {
  state: GameState
  onStateChange: (() => void) | null = null

  private _animFrameId: number = 0
  private _lastTimestamp: number = 0
  private _timeSinceLastSpawn: number = 0
  private _timeSinceDifficultyIncrease: number = 0
  private _aircraftCounter: number = 0
  private _frameCount: number = 0

  constructor() {
    const highScore = this._loadHighScore()
    this.state = this._createInitialState(highScore)
  }

  private _createInitialState(highScore: number): GameState {
    return {
      score: 0,
      totalDispatched: 0,
      maxStreak: 0,
      currentStreak: 0,
      difficulty: 1,
      isRunning: false,
      isGameOver: false,
      isPaused: false,
      elapsedTime: 0,
      aircrafts: [],
      runways: RUNWAY_DEFINITIONS.map((r) => ({
        id: r.id,
        startX: r.startX,
        startY: r.startY,
        endX: r.endX,
        endY: r.endY,
        width: r.width,
        status: 'idle' as const,
        assignedAircraftId: null,
      })),
      parkingSpots: PARKING_DEFINITIONS.map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y,
        occupied: false,
        aircraftId: null,
      })),
      selectedAircraftId: null,
      dragPath: [],
      warnings: [],
      highScore,
    }
  }

  private _loadHighScore(): number {
    try {
      const stored = localStorage.getItem('atc_high_score')
      return stored ? parseInt(stored, 10) : 0
    } catch {
      return 0
    }
  }

  private _saveHighScore(): void {
    try {
      localStorage.setItem('atc_high_score', String(this.state.highScore))
    } catch {
      // ignore
    }
  }

  private _notify(): void {
    if (this.onStateChange) {
      this.onStateChange()
    }
  }

  start(): void {
    if (this.state.isRunning) return
    this.state.isRunning = true
    this.state.isGameOver = false
    this._lastTimestamp = 0
    this._animFrameId = requestAnimationFrame((ts) => this.tick(ts))
    this._notify()
  }

  stop(): void {
    this.state.isRunning = false
    if (this._animFrameId) {
      cancelAnimationFrame(this._animFrameId)
      this._animFrameId = 0
    }
    this._notify()
  }

  reset(): void {
    this.stop()
    const highScore = this.state.highScore
    this.state = this._createInitialState(highScore)
    this._aircraftCounter = 0
    this._timeSinceLastSpawn = 0
    this._timeSinceDifficultyIncrease = 0
    this._frameCount = 0
    this._notify()
  }

  tick(timestamp: number): void {
    if (!this.state.isRunning || this.state.isPaused) {
      this._animFrameId = requestAnimationFrame((ts) => this.tick(ts))
      return
    }

    if (this._lastTimestamp === 0) {
      this._lastTimestamp = timestamp
    }

    const dt = Math.min((timestamp - this._lastTimestamp) / 1000, 0.1)
    this._lastTimestamp = timestamp
    this._frameCount++

    this.state.elapsedTime += dt * 1000

    this._timeSinceLastSpawn += dt * 1000
    const spawnInterval = Math.max(
      MIN_SPAWN_INTERVAL,
      BASE_SPAWN_INTERVAL - (this.state.difficulty - 1) * 400
    )
    if (this._timeSinceLastSpawn >= spawnInterval) {
      this.spawnAircraft()
      this._timeSinceLastSpawn = 0
    }

    this._timeSinceDifficultyIncrease += dt * 1000
    if (this._timeSinceDifficultyIncrease >= DIFFICULTY_INCREASE_INTERVAL) {
      this.increaseDifficulty()
      this._timeSinceDifficultyIncrease = 0
    }

    const aircraftToRemove: string[] = []

    for (const aircraft of this.state.aircrafts) {
      this.updateAircraft(aircraft, dt)
      this.consumeFuel(aircraft, dt)

      if (aircraft.status === 'completed' || aircraft.status === 'emergency') {
        aircraftToRemove.push(aircraft.id)
      }
    }

    for (const id of aircraftToRemove) {
      this._removeAircraft(id)
    }

    this.checkCollisions()

    if (this._frameCount % TRAIL_SAMPLE_INTERVAL === 0) {
      for (const aircraft of this.state.aircrafts) {
        if (aircraft.status !== 'parked') {
          aircraft.trail.push({ x: aircraft.x, y: aircraft.y })
          if (aircraft.trail.length > TRAIL_MAX_LENGTH) {
            aircraft.trail.shift()
          }
        }
      }
    }

    this._notify()

    if (!this.state.isGameOver) {
      this._animFrameId = requestAnimationFrame((ts) => this.tick(ts))
    }
  }

  spawnAircraft(): void {
    const types: AircraftType[] = ['commercial', 'cargo', 'small']
    const type = types[Math.floor(Math.random() * types.length)]
    const config = AIRCRAFT_CONFIGS[type]
    this._aircraftCounter++
    const id = `AC-${String(this._aircraftCounter).padStart(3, '0')}`

    const intent = Math.random() < 0.5 ? 'land' : 'takeoff'

    if (intent === 'takeoff') {
      const spot = this.state.parkingSpots.find((s) => !s.occupied)
      if (!spot) return

      const aircraft: AircraftData = {
        id,
        type,
        status: 'parked',
        intent: 'takeoff',
        x: spot.x,
        y: spot.y,
        angle: -Math.PI / 2,
        speed: 0,
        maxSpeed: config.maxSpeed,
        fuel: config.maxFuel,
        maxFuel: config.maxFuel,
        fuelRate: config.fuelRate,
        path: [],
        pathIndex: 0,
        trail: [],
        warningLevel: 'none',
        runwayId: null,
      }

      spot.occupied = true
      spot.aircraftId = id
      this.state.aircrafts.push(aircraft)
    } else {
      const edge = SPAWN_EDGES[Math.floor(Math.random() * SPAWN_EDGES.length)]
      const spawnX = edge.getX()
      const spawnY = edge.getY()
      const angleToCenter = Math.atan2(VIRTUAL_HEIGHT / 2 - spawnY, VIRTUAL_WIDTH / 2 - spawnX)

      const aircraft: AircraftData = {
        id,
        type,
        status: 'approaching',
        intent: 'land',
        x: spawnX,
        y: spawnY,
        angle: angleToCenter,
        speed: config.maxSpeed * 0.5,
        maxSpeed: config.maxSpeed,
        fuel: config.maxFuel * (0.5 + Math.random() * 0.5),
        maxFuel: config.maxFuel,
        fuelRate: config.fuelRate,
        path: [],
        pathIndex: 0,
        trail: [],
        warningLevel: 'none',
        runwayId: null,
      }

      this.state.aircrafts.push(aircraft)
    }
  }

  updateAircraft(aircraft: AircraftData, dt: number): void {
    if (aircraft.status === 'parked' || aircraft.status === 'completed' || aircraft.status === 'emergency') {
      return
    }

    if (aircraft.status === 'approaching' && (aircraft.path.length === 0 || aircraft.pathIndex >= aircraft.path.length)) {
      const cx = VIRTUAL_WIDTH / 2
      const cy = VIRTUAL_HEIGHT / 2
      const dx = cx - aircraft.x
      const dy = cy - aircraft.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist > 200) {
        const driftSpeed = 0.3 * dt * 60
        aircraft.x += (dx / dist) * driftSpeed
        aircraft.y += (dy / dist) * driftSpeed
        aircraft.angle = Math.atan2(dy, dx)
      }
      return
    }

    if (aircraft.path.length === 0 || aircraft.pathIndex >= aircraft.path.length) {
      return
    }

    const target = aircraft.path[aircraft.pathIndex]
    const dx = target.x - aircraft.x
    const dy = target.y - aircraft.y
    const dist = Math.sqrt(dx * dx + dy * dy)

    aircraft.angle = Math.atan2(dy, dx)

    const moveAmount = aircraft.speed * dt * 60

    if (dist <= moveAmount || dist < 5) {
      aircraft.x = target.x
      aircraft.y = target.y
      aircraft.pathIndex++

      if (aircraft.pathIndex >= aircraft.path.length) {
        this._handlePathEnd(aircraft)
      }
    } else {
      aircraft.x += (dx / dist) * moveAmount
      aircraft.y += (dy / dist) * moveAmount
    }
  }

  private _handlePathEnd(aircraft: AircraftData): void {
    if (aircraft.intent === 'land') {
      const onRunway = this.isPointOnRunway({ x: aircraft.x, y: aircraft.y })
      if (onRunway) {
        aircraft.status = 'completed'
        this.state.score += SCORE_LANDING
        this.state.currentStreak++
        this.state.totalDispatched++
        if (this.state.currentStreak > this.state.maxStreak) {
          this.state.maxStreak = this.state.currentStreak
        }
        this.state.score += STREAK_BONUS * (this.state.currentStreak - 1)
        this._freeRunway(aircraft)
      } else {
        aircraft.status = 'approaching'
        aircraft.path = []
        aircraft.pathIndex = 0
        aircraft.speed = 0
        this._freeRunway(aircraft)
      }
    } else if (aircraft.intent === 'takeoff') {
      const atEdge = this.isPointAtEdge({ x: aircraft.x, y: aircraft.y })
      if (atEdge) {
        aircraft.status = 'completed'
        this.state.score += SCORE_TAKEOFF
        this.state.currentStreak++
        this.state.totalDispatched++
        if (this.state.currentStreak > this.state.maxStreak) {
          this.state.maxStreak = this.state.currentStreak
        }
        this.state.score += STREAK_BONUS * (this.state.currentStreak - 1)
        this._freeRunway(aircraft)
        this._freeParkingSpot(aircraft.id)
      } else {
        aircraft.status = 'approaching'
        aircraft.path = []
        aircraft.pathIndex = 0
        aircraft.speed = 0
        this._freeRunway(aircraft)
      }
    }
  }

  private _freeRunway(aircraft: AircraftData): void {
    if (aircraft.runwayId !== null) {
      const runway = this.state.runways.find((r) => r.id === aircraft.runwayId)
      if (runway && runway.assignedAircraftId === aircraft.id) {
        runway.status = 'idle'
        runway.assignedAircraftId = null
      }
    }
  }

  private _freeParkingSpot(aircraftId: string): void {
    const spot = this.state.parkingSpots.find((s) => s.aircraftId === aircraftId)
    if (spot) {
      spot.occupied = false
      spot.aircraftId = null
    }
  }

  private _removeAircraft(id: string): void {
    this._freeParkingSpot(id)
    this._freeRunwayById(id)
    this.state.aircrafts = this.state.aircrafts.filter((a) => a.id !== id)
  }

  private _freeRunwayById(aircraftId: string): void {
    const runway = this.state.runways.find((r) => r.assignedAircraftId === aircraftId)
    if (runway) {
      runway.status = 'idle'
      runway.assignedAircraftId = null
    }
  }

  checkCollisions(): void {
    this.state.warnings = []
    const aircrafts = this.state.aircrafts

    for (const ac of aircrafts) {
      ac.warningLevel = 'none'
    }

    for (let i = 0; i < aircrafts.length; i++) {
      const a = aircrafts[i]
      if (a.status === 'parked' || a.status === 'completed' || a.status === 'emergency') continue
      for (let j = i + 1; j < aircrafts.length; j++) {
        const b = aircrafts[j]
        if (b.status === 'parked' || b.status === 'completed' || b.status === 'emergency') continue

        const dist = distance({ x: a.x, y: a.y }, { x: b.x, y: b.y })

        if (dist < COLLISION_RADIUS) {
          this._gameOver()
          return
        }

        if (dist < WARNING_RADIUS) {
          const midX = (a.x + b.x) / 2
          const midY = (a.y + b.y) / 2
          const level: 'low' | 'critical' = dist < COLLISION_RADIUS * 1.5 ? 'critical' : 'low'
          this.state.warnings.push({
            id: `${a.id}-${b.id}`,
            x: midX,
            y: midY,
            level,
          })
          a.warningLevel = level
          b.warningLevel = level
        }
      }
    }

    for (const ac of aircrafts) {
      if (ac.status === 'completed' || ac.status === 'emergency') continue
      if (ac.warningLevel !== 'none') continue
      if (ac.fuel <= FUEL_CRITICAL_THRESHOLD) {
        ac.warningLevel = 'critical'
      } else if (ac.fuel <= FUEL_WARNING_THRESHOLD) {
        ac.warningLevel = 'low'
      }
    }
  }

  consumeFuel(aircraft: AircraftData, dt: number): void {
    if (aircraft.status === 'completed' || aircraft.status === 'emergency') return

    let multiplier: number
    switch (aircraft.status) {
      case 'parked':
        multiplier = FUEL_RATE_PARKED
        break
      case 'approaching':
        multiplier = FUEL_RATE_APPROACHING
        break
      default:
        multiplier = FUEL_RATE_FLYING
        break
    }

    aircraft.fuel -= aircraft.fuelRate * multiplier * dt * 60

    if (aircraft.fuel <= 0) {
      aircraft.fuel = 0
      aircraft.status = 'emergency'
      this.state.score += SCORE_EMERGENCY
      this.state.currentStreak = 0
    }
  }

  selectAircraft(id: string | null): void {
    this.state.selectedAircraftId = id
    this._notify()
  }

  setAircraftPath(id: string, path: Point[]): void {
    const aircraft = this.state.aircrafts.find((a) => a.id === id)
    if (!aircraft) return

    aircraft.path = path
    aircraft.pathIndex = 0

    if (aircraft.status === 'parked') {
      aircraft.status = 'taxiing'
      aircraft.speed = aircraft.maxSpeed * 0.4

      const runway = this._findBestRunwayForTakeoff(aircraft)
      if (runway) {
        runway.status = 'takeoff'
        runway.assignedAircraftId = aircraft.id
        aircraft.runwayId = runway.id
      }

      this._freeParkingSpot(aircraft.id)
    } else if (aircraft.status === 'approaching') {
      aircraft.status = 'taxiing'
      aircraft.speed = aircraft.maxSpeed * 0.5

      const runway = this._findBestRunwayForLanding(aircraft)
      if (runway) {
        runway.status = 'landing'
        runway.assignedAircraftId = aircraft.id
        aircraft.runwayId = runway.id
      }
    } else if (aircraft.status === 'taxiing') {
      aircraft.speed = aircraft.maxSpeed * 0.5

      this._freeRunway(aircraft)
      aircraft.runwayId = null

      const runway = aircraft.intent === 'land'
        ? this._findBestRunwayForLanding(aircraft)
        : this._findBestRunwayForTakeoff(aircraft)
      if (runway) {
        runway.status = aircraft.intent === 'land' ? 'landing' : 'takeoff'
        runway.assignedAircraftId = aircraft.id
        aircraft.runwayId = runway.id
      }
    }

    this._notify()
  }

  private _findBestRunwayForTakeoff(_aircraft: AircraftData) {
    return this.state.runways.find((r) => r.status === 'idle')
  }

  private _findBestRunwayForLanding(aircraft: AircraftData) {
    let best = this.state.runways.find((r) => r.status === 'idle')
    if (!best) return null

    let minDist = distance(
      { x: aircraft.x, y: aircraft.y },
      { x: best.startX, y: best.startY }
    )

    for (const r of this.state.runways) {
      if (r.status !== 'idle') continue
      const d = distance(
        { x: aircraft.x, y: aircraft.y },
        { x: r.startX, y: r.startY }
      )
      if (d < minDist) {
        minDist = d
        best = r
      }
    }
    return best
  }

  addDragPoint(point: Point): void {
    this.state.dragPath.push(point)
    this._notify()
  }

  clearDragPath(): void {
    this.state.dragPath = []
    this._notify()
  }

  getCanvasPoint(clientX: number, clientY: number, canvas: HTMLCanvasElement): Point {
    const rect = canvas.getBoundingClientRect()
    const scaleX = VIRTUAL_WIDTH / rect.width
    const scaleY = VIRTUAL_HEIGHT / rect.height
    const scale = Math.min(scaleX, scaleY)

    const displayW = VIRTUAL_WIDTH / scale
    const displayH = VIRTUAL_HEIGHT / scale
    const offsetX = (rect.width - displayW) / 2
    const offsetY = (rect.height - displayH) / 2

    return {
      x: clamp((clientX - rect.left - offsetX) * scale, 0, VIRTUAL_WIDTH),
      y: clamp((clientY - rect.top - offsetY) * scale, 0, VIRTUAL_HEIGHT),
    }
  }

  increaseDifficulty(): void {
    this.state.difficulty++
    this._notify()
  }

  isPointOnRunway(point: Point): boolean {
    for (const runway of this.state.runways) {
      const halfW = runway.width / 2
      const minX = Math.min(runway.startX, runway.endX) - RUNWAY_LANDING_TOLERANCE
      const maxX = Math.max(runway.startX, runway.endX) + RUNWAY_LANDING_TOLERANCE
      const minY = Math.min(runway.startY, runway.endY) - halfW - RUNWAY_LANDING_TOLERANCE / 2
      const maxY = Math.max(runway.startY, runway.endY) + halfW + RUNWAY_LANDING_TOLERANCE / 2

      if (point.x >= minX && point.x <= maxX && point.y >= minY && point.y <= maxY) {
        return true
      }
    }
    return false
  }

  isPointAtEdge(point: Point): boolean {
    return (
      point.x <= SCREEN_EDGE_TOLERANCE ||
      point.x >= VIRTUAL_WIDTH - SCREEN_EDGE_TOLERANCE ||
      point.y <= SCREEN_EDGE_TOLERANCE ||
      point.y >= VIRTUAL_HEIGHT - SCREEN_EDGE_TOLERANCE
    )
  }

  findNearestRunwayEnd(point: Point): Point | null {
    let nearest: Point | null = null
    let minDist = Infinity

    for (const runway of this.state.runways) {
      const startDist = distance(point, { x: runway.startX, y: runway.startY })
      const endDist = distance(point, { x: runway.endX, y: runway.endY })

      if (startDist < minDist) {
        minDist = startDist
        nearest = { x: runway.startX, y: runway.startY }
      }
      if (endDist < minDist) {
        minDist = endDist
        nearest = { x: runway.endX, y: runway.endY }
      }
    }

    return nearest
  }

  private _gameOver(): void {
    this.state.isGameOver = true
    this.state.isRunning = false
    this.state.currentStreak = 0

    if (this.state.score > this.state.highScore) {
      this.state.highScore = this.state.score
      this._saveHighScore()
    }

    if (this._animFrameId) {
      cancelAnimationFrame(this._animFrameId)
      this._animFrameId = 0
    }

    this._notify()
  }
}
