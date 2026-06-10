import type { Point, AircraftData, AircraftType, AircraftStatus, ControlZone, WeatherType, GameState, WeatherZone, EmergencyEvent } from './types'
import {
  VIRTUAL_WIDTH,
  VIRTUAL_HEIGHT,
  COLLISION_RADIUS,
  WARNING_RADIUS,
  COLLISION_RADIUS_HELICOPTER,
  WARNING_RADIUS_HELICOPTER,
  BASE_SPAWN_INTERVAL,
  MIN_SPAWN_INTERVAL,
  DIFFICULTY_INCREASE_INTERVAL,
  FUEL_RATE_PARKED,
  FUEL_RATE_FLYING,
  FUEL_RATE_APPROACHING,
  FUEL_RATE_HOLDING,
  FUEL_WARNING_THRESHOLD,
  FUEL_CRITICAL_THRESHOLD,
  SCORE_TAKEOFF,
  SCORE_LANDING,
  SCORE_EMERGENCY,
  SCORE_EMERGENCY_PRIORITY_LAND,
  SCORE_WEATHER_DIVERSION,
  STREAK_BONUS,
  RUNWAY_LANDING_TOLERANCE,
  SCREEN_EDGE_TOLERANCE,
  TRAIL_MAX_LENGTH,
  TRAIL_SAMPLE_INTERVAL,
  AIRCRAFT_CONFIGS,
  AIRPORT_DEFINITIONS,
  RUNWAY_DEFINITIONS,
  PARKING_DEFINITIONS,
  SPAWN_EDGES,
  TIME_SCALES,
  LEADERBOARD_KEY,
  LEADERBOARD_MAX,
  WEATHER_CHANGE_INTERVAL,
  WEATHER_ZONE_SPAWN_CHANCE,
  WEATHER_ZONE_MAX,
  EMERGENCY_MECHANICAL_CHANCE,
  HOLD_PATTERN_RADIUS,
  HOLD_PATTERN_SPEED,
  CALLSIGN_PREFIXES,
  SPACING_MULTIPLIER_FOG,
  SPACING_MULTIPLIER_RAIN,
  VISIBILITY_CLEAR,
  VISIBILITY_RAIN,
  VISIBILITY_FOG,
  VISIBILITY_THUNDERSTORM,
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
  private _weatherCounter: number = 0
  private _emergencyCounter: number = 0

  constructor() {
    const highScore = this._loadHighScore()
    const leaderboard = this._loadLeaderboard()
    this.state = this._createInitialState(highScore, leaderboard)
  }

  private _createInitialState(highScore: number, leaderboard: GameState['leaderboard']): GameState {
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
      timeScale: 1,
      aircrafts: [],
      runways: RUNWAY_DEFINITIONS.map((r) => ({
        id: r.id,
        airportId: r.airportId,
        name: r.name,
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
        airportId: p.airportId,
        x: p.x,
        y: p.y,
        occupied: false,
        aircraftId: null,
      })),
      airports: AIRPORT_DEFINITIONS.map((a) => ({
        id: a.id,
        name: a.name,
        code: a.code,
        x: a.x,
        y: a.y,
        towerRadius: a.towerRadius,
        approachRadius: a.approachRadius,
        areaRadius: a.areaRadius,
        runwayIds: RUNWAY_DEFINITIONS.filter((r) => r.airportId === a.id).map((r) => r.id),
        parkingIds: PARKING_DEFINITIONS.filter((p) => p.airportId === a.id).map((p) => p.id),
      })),
      weatherZones: [],
      emergencyEvents: [],
      selectedAircraftId: null,
      dragPath: [],
      warnings: [],
      highScore,
      leaderboard,
      visibility: VISIBILITY_CLEAR,
      windDirection: Math.random() * 360,
      windSpeed: 0,
      globalWeather: 'clear',
      weatherTimer: 0,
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
    } catch { /* ignore */ }
  }

  private _loadLeaderboard(): GameState['leaderboard'] {
    try {
      const stored = localStorage.getItem(LEADERBOARD_KEY)
      return stored ? JSON.parse(stored) : []
    } catch {
      return []
    }
  }

  private _saveLeaderboard(): void {
    try {
      localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(this.state.leaderboard))
    } catch { /* ignore */ }
  }

  private _addToLeaderboard(): void {
    const entry = {
      score: this.state.score,
      date: new Date().toLocaleDateString('zh-CN'),
      difficulty: this.state.difficulty,
      dispatched: this.state.totalDispatched,
      airport: 'PEK+PKX',
    }
    this.state.leaderboard.push(entry)
    this.state.leaderboard.sort((a, b) => b.score - a.score)
    if (this.state.leaderboard.length > LEADERBOARD_MAX) {
      this.state.leaderboard = this.state.leaderboard.slice(0, LEADERBOARD_MAX)
    }
    this._saveLeaderboard()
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
    const leaderboard = this.state.leaderboard
    this.state = this._createInitialState(highScore, leaderboard)
    this._aircraftCounter = 0
    this._timeSinceLastSpawn = 0
    this._timeSinceDifficultyIncrease = 0
    this._frameCount = 0
    this._weatherCounter = 0
    this._emergencyCounter = 0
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

    const rawDt = Math.min((timestamp - this._lastTimestamp) / 1000, 0.1)
    this._lastTimestamp = timestamp
    const dt = rawDt * this.state.timeScale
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

    this._updateWeather(dt)
    this._updateEmergencyEvents(dt)

    const aircraftToRemove: string[] = []

    for (const aircraft of this.state.aircrafts) {
      this._updateControlZone(aircraft)
      this._checkWeatherImpact(aircraft, dt)
      this.updateAircraft(aircraft, dt)
      this.consumeFuel(aircraft, dt)

      if (aircraft.status === 'completed' || aircraft.status === 'emergency') {
        aircraftToRemove.push(aircraft.id)
        this._resolveEmergenciesFor(aircraft.id)
      }
    }

    for (const id of aircraftToRemove) {
      this._removeAircraft(id)
    }

    this.checkCollisions()
    this._checkCollisionRiskEmergencies()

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
    const types: AircraftType[] = ['small_passenger', 'large_passenger', 'cargo', 'helicopter']
    const weights = [0.3, 0.3, 0.25, 0.15]
    let r = Math.random()
    let type: AircraftType = 'small_passenger'
    for (let i = 0; i < types.length; i++) {
      r -= weights[i]
      if (r <= 0) { type = types[i]; break }
    }

    const config = AIRCRAFT_CONFIGS[type]
    this._aircraftCounter++
    const prefix = CALLSIGN_PREFIXES[Math.floor(Math.random() * CALLSIGN_PREFIXES.length)]
    const num = String(Math.floor(Math.random() * 9000) + 1000)
    const callsign = `${prefix}${num}`
    const id = `AC-${String(this._aircraftCounter).padStart(3, '0')}`

    const targetAirport = this.state.airports[Math.floor(Math.random() * this.state.airports.length)]
    const intent = Math.random() < 0.55 ? 'land' : 'takeoff'

    if (intent === 'takeoff') {
      const spot = this.state.parkingSpots.find(
        (s) => !s.occupied && s.airportId === targetAirport.id
      )
      if (!spot) return

      const aircraft: AircraftData = {
        id,
        callsign,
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
        airportId: targetAirport.id,
        controlZone: 'tower',
        isEmergency: false,
        emergencyType: 'none',
        priority: config.priority,
        holdTimer: 0,
      }

      spot.occupied = true
      spot.aircraftId = id
      this.state.aircrafts.push(aircraft)
    } else {
      const edge = SPAWN_EDGES[Math.floor(Math.random() * SPAWN_EDGES.length)]
      const spawnX = edge.getX()
      const spawnY = edge.getY()
      const angleToAirport = Math.atan2(targetAirport.y - spawnY, targetAirport.x - spawnX)

      const aircraft: AircraftData = {
        id,
        callsign,
        type,
        status: 'approaching',
        intent: 'land',
        x: spawnX,
        y: spawnY,
        angle: angleToAirport,
        speed: config.maxSpeed * 0.5,
        maxSpeed: config.maxSpeed,
        fuel: config.maxFuel * (0.4 + Math.random() * 0.6),
        maxFuel: config.maxFuel,
        fuelRate: config.fuelRate,
        path: [],
        pathIndex: 0,
        trail: [],
        warningLevel: 'none',
        runwayId: null,
        airportId: targetAirport.id,
        controlZone: 'area',
        isEmergency: false,
        emergencyType: 'none',
        priority: config.priority,
        holdTimer: 0,
      }

      this.state.aircrafts.push(aircraft)
    }
  }

  private _updateControlZone(aircraft: AircraftData): void {
    const airport = this.state.airports.find((a) => a.id === aircraft.airportId)
    if (!airport) return

    const dist = distance({ x: aircraft.x, y: aircraft.y }, { x: airport.x, y: airport.y })

    let newZone: ControlZone
    if (dist <= airport.towerRadius) {
      newZone = 'tower'
    } else if (dist <= airport.approachRadius) {
      newZone = 'approach'
    } else if (dist <= airport.areaRadius) {
      newZone = 'area'
    } else {
      newZone = 'area'
    }

    if (newZone !== aircraft.controlZone) {
      aircraft.controlZone = newZone
    }
  }

  private _checkWeatherImpact(aircraft: AircraftData, _dt: number): void {
    for (const zone of this.state.weatherZones) {
      if (zone.type !== 'thunderstorm') continue
      const dist = distance({ x: aircraft.x, y: aircraft.y }, { x: zone.x, y: zone.y })
      if (dist < zone.radius + 20 && aircraft.status !== 'parked') {
        if (!aircraft.isEmergency && aircraft.emergencyType === 'none') {
          this._createEmergency(aircraft, 'weather_diversion',
            `${aircraft.callsign} 遭遇雷暴需改航！`)
          aircraft.status = 'approaching'
          aircraft.path = []
          aircraft.pathIndex = 0
          this.state.score += SCORE_WEATHER_DIVERSION
        }
      }
    }
  }

  private _updateWeather(dt: number): void {
    this.state.weatherTimer += dt * 1000

    if (this.state.weatherTimer >= WEATHER_CHANGE_INTERVAL) {
      this.state.weatherTimer = 0
      this._changeGlobalWeather()
    }

    for (let i = this.state.weatherZones.length - 1; i >= 0; i--) {
      const zone = this.state.weatherZones[i]
      zone.lifetime -= dt * 1000
      zone.x += Math.cos(zone.driftAngle) * zone.driftSpeed * dt * 60
      zone.y += Math.sin(zone.driftAngle) * zone.driftSpeed * dt * 60

      if (zone.lifetime <= 0) {
        this.state.weatherZones.splice(i, 1)
      }
    }

    if (Math.random() < WEATHER_ZONE_SPAWN_CHANCE * dt &&
        this.state.weatherZones.length < WEATHER_ZONE_MAX &&
        this.state.globalWeather !== 'clear') {
      this._spawnWeatherZone()
    }

    this._updateVisibility()
  }

  private _changeGlobalWeather(): void {
    const weathers: WeatherType[] = ['clear', 'clear', 'rain', 'fog', 'wind', 'thunderstorm']
    const weights = [0.3, 0.2, 0.2, 0.1, 0.1, 0.1]
    let r = Math.random()
    let w: WeatherType = 'clear'
    for (let i = 0; i < weathers.length; i++) {
      r -= weights[i]
      if (r <= 0) { w = weathers[i]; break }
    }
    this.state.globalWeather = w
    this.state.windDirection = (this.state.windDirection + (Math.random() - 0.5) * 60) % 360
    this.state.windSpeed = w === 'wind' ? 3 + Math.random() * 4 : w === 'clear' ? 0 : 1 + Math.random() * 2
  }

  private _spawnWeatherZone(): void {
    this._weatherCounter++
    const type = this.state.globalWeather === 'thunderstorm' ? 'thunderstorm' as WeatherType
      : this.state.globalWeather === 'rain' ? 'rain' as WeatherType
      : this.state.globalWeather === 'fog' ? 'fog' as WeatherType
      : 'rain' as WeatherType

    const zone: WeatherZone = {
      id: this._weatherCounter,
      type,
      x: 200 + Math.random() * (VIRTUAL_WIDTH - 400),
      y: 100 + Math.random() * (VIRTUAL_HEIGHT - 200),
      radius: 60 + Math.random() * 80,
      intensity: 0.5 + Math.random() * 0.5,
      lifetime: 20000 + Math.random() * 25000,
      maxLifetime: 45000,
      driftAngle: Math.random() * Math.PI * 2,
      driftSpeed: 0.1 + Math.random() * 0.3,
    }
    this.state.weatherZones.push(zone)
  }

  private _updateVisibility(): void {
    let vis: number
    switch (this.state.globalWeather) {
      case 'fog': vis = VISIBILITY_FOG; break
      case 'rain': vis = VISIBILITY_RAIN; break
      case 'thunderstorm': vis = VISIBILITY_THUNDERSTORM; break
      default: vis = VISIBILITY_CLEAR; break
    }
    this.state.visibility = vis
  }

  getSpacingMultiplier(): number {
    if (this.state.globalWeather === 'fog') return SPACING_MULTIPLIER_FOG
    if (this.state.globalWeather === 'rain') return SPACING_MULTIPLIER_RAIN
    return 1.0
  }

  private _updateEmergencyEvents(_dt: number): void {
    for (const aircraft of this.state.aircrafts) {
      if (aircraft.isEmergency || aircraft.status === 'parked' || aircraft.status === 'completed') continue
      if (Math.random() < EMERGENCY_MECHANICAL_CHANCE * 0.001) {
        this._createEmergency(aircraft, 'mechanical',
          `${aircraft.callsign} 机械故障！请求优先降落！`)
      }
    }

    this.state.emergencyEvents = this.state.emergencyEvents.filter((e) => !e.resolved)
  }

  private _createEmergency(aircraft: AircraftData, type: EmergencyEvent['type'], message: string): void {
    this._emergencyCounter++
    aircraft.isEmergency = true
    aircraft.emergencyType = type
    aircraft.priority = 10

    const evt: EmergencyEvent = {
      id: `EM-${this._emergencyCounter}`,
      aircraftId: aircraft.id,
      type,
      message,
      timestamp: this.state.elapsedTime,
      resolved: false,
    }
    this.state.emergencyEvents.push(evt)
  }

  private _resolveEmergenciesFor(aircraftId: string): void {
    for (const evt of this.state.emergencyEvents) {
      if (evt.aircraftId === aircraftId) {
        evt.resolved = true
      }
    }
  }

  private _checkCollisionRiskEmergencies(): void {
    const aircrafts = this.state.aircrafts
    for (let i = 0; i < aircrafts.length; i++) {
      const a = aircrafts[i]
      if (a.status === 'parked' || a.status === 'completed' || a.status === 'emergency') continue
      for (let j = i + 1; j < aircrafts.length; j++) {
        const b = aircrafts[j]
        if (b.status === 'parked' || b.status === 'completed' || b.status === 'emergency') continue

        const dist = distance({ x: a.x, y: a.y }, { x: b.x, y: b.y })
        if (dist < WARNING_RADIUS * 0.8) {
          const angleDiff = Math.abs(a.angle - b.angle) * (180 / Math.PI)
          const converging = angleDiff > 150 || angleDiff < 30

          if (converging && !a.isEmergency && !b.isEmergency) {
            const target = a.fuel < b.fuel ? a : b
            if (!this.state.emergencyEvents.some(
              (e) => e.aircraftId === target.id && e.type === 'collision_risk' && !e.resolved
            )) {
              this._createEmergency(target, 'collision_risk',
                `${target.callsign} 碰撞风险警告！`)
            }
          }
        }
      }
    }
  }

  updateAircraft(aircraft: AircraftData, dt: number): void {
    if (aircraft.status === 'parked' || aircraft.status === 'completed' || aircraft.status === 'emergency') {
      return
    }

    if (aircraft.status === 'holding') {
      aircraft.holdTimer += dt * 60
      const airport = this.state.airports.find((a) => a.id === aircraft.airportId)
      if (airport) {
        const holdAngle = aircraft.holdTimer * HOLD_PATTERN_SPEED
        const offsetDist = aircraft.controlZone === 'approach' ? airport.approachRadius * 0.7 : airport.areaRadius * 0.5
        const holdCenterX = airport.x + Math.cos(Math.atan2(aircraft.y - airport.y, aircraft.x - airport.x)) * offsetDist
        const holdCenterY = airport.y + Math.sin(Math.atan2(aircraft.y - airport.y, aircraft.x - airport.x)) * offsetDist
        aircraft.x = holdCenterX + Math.cos(holdAngle) * HOLD_PATTERN_RADIUS
        aircraft.y = holdCenterY + Math.sin(holdAngle) * HOLD_PATTERN_RADIUS
        aircraft.angle = holdAngle + Math.PI / 2
      }
      return
    }

    if (aircraft.status === 'approaching' &&
        (aircraft.path.length === 0 || aircraft.pathIndex >= aircraft.path.length)) {
      const airport = this.state.airports.find((a) => a.id === aircraft.airportId)
      if (airport) {
        const dx = airport.x - aircraft.x
        const dy = airport.y - aircraft.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist > airport.approachRadius) {
          const driftSpeed = 0.3 * dt * 60
          aircraft.x += (dx / dist) * driftSpeed
          aircraft.y += (dy / dist) * driftSpeed
          aircraft.angle = Math.atan2(dy, dx)
        } else if (dist > airport.towerRadius) {
          const driftSpeed = 0.15 * dt * 60
          aircraft.x += (dx / dist) * driftSpeed
          aircraft.y += (dy / dist) * driftSpeed
          aircraft.angle = Math.atan2(dy, dx)
        }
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

    let speedMult = 1.0
    if (aircraft.isEmergency) speedMult = 1.3
    if (aircraft.type === 'helicopter') speedMult *= 1.0

    const moveAmount = aircraft.speed * speedMult * dt * 60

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
        const baseScore = aircraft.isEmergency ? SCORE_EMERGENCY_PRIORITY_LAND : SCORE_LANDING
        this.state.score += baseScore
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
    const spacingMult = this.getSpacingMultiplier()

    for (const ac of aircrafts) {
      ac.warningLevel = 'none'
    }

    for (let i = 0; i < aircrafts.length; i++) {
      const a = aircrafts[i]
      if (a.status === 'parked' || a.status === 'completed' || a.status === 'emergency' || a.status === 'holding') continue
      for (let j = i + 1; j < aircrafts.length; j++) {
        const b = aircrafts[j]
        if (b.status === 'parked' || b.status === 'completed' || b.status === 'emergency' || b.status === 'holding') continue

        const colRadius = (a.type === 'helicopter' ? COLLISION_RADIUS_HELICOPTER : COLLISION_RADIUS)
          + (b.type === 'helicopter' ? COLLISION_RADIUS_HELICOPTER : COLLISION_RADIUS)
        const warnRadius = (a.type === 'helicopter' ? WARNING_RADIUS_HELICOPTER : WARNING_RADIUS)
          + (b.type === 'helicopter' ? WARNING_RADIUS_HELICOPTER : WARNING_RADIUS)

        const effectiveColRadius = colRadius * 0.5
        const effectiveWarnRadius = warnRadius * spacingMult

        const dist = distance({ x: a.x, y: a.y }, { x: b.x, y: b.y })

        if (dist < effectiveColRadius) {
          this._gameOver()
          return
        }

        if (dist < effectiveWarnRadius) {
          const midX = (a.x + b.x) / 2
          const midY = (a.y + b.y) / 2
          const level: 'low' | 'critical' = dist < effectiveColRadius * 1.5 ? 'critical' : 'low'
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
      case 'holding':
        multiplier = FUEL_RATE_HOLDING
        break
      default:
        multiplier = FUEL_RATE_FLYING
        break
    }

    if (aircraft.isEmergency) {
      multiplier *= 1.5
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
    } else if (aircraft.status === 'approaching' || aircraft.status === 'holding') {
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

  setAircraftHold(id: string): void {
    const aircraft = this.state.aircrafts.find((a) => a.id === id)
    if (!aircraft) return
    if (aircraft.status !== 'approaching' && aircraft.status !== 'taxiing') return

    aircraft.status = 'holding'
    aircraft.holdTimer = 0
    aircraft.path = []
    aircraft.pathIndex = 0
    aircraft.speed = 0
    this._freeRunway(aircraft)
    this._notify()
  }

  setTimeScale(scale: number): void {
    this.state.timeScale = scale
    this._notify()
  }

  togglePause(): void {
    this.state.isPaused = !this.state.isPaused
    this._notify()
  }

  private _findBestRunwayForTakeoff(_aircraft: AircraftData) {
    const airportRunways = this.state.runways.filter((r) => r.airportId === _aircraft.airportId)
    return airportRunways.find((r) => r.status === 'idle') || null
  }

  private _findBestRunwayForLanding(aircraft: AircraftData) {
    const airportRunways = this.state.runways.filter((r) => r.airportId === aircraft.airportId && r.status === 'idle')
    if (airportRunways.length === 0) return null

    let best = airportRunways[0]
    let minDist = distance(
      { x: aircraft.x, y: aircraft.y },
      { x: best.startX, y: best.startY }
    )

    for (const r of airportRunways) {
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

  isPointInWeatherZone(point: Point): boolean {
    for (const zone of this.state.weatherZones) {
      if (zone.type !== 'thunderstorm') continue
      const dist = distance(point, { x: zone.x, y: zone.y })
      if (dist < zone.radius) return true
    }
    return false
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

    this._addToLeaderboard()

    if (this._animFrameId) {
      cancelAnimationFrame(this._animFrameId)
      this._animFrameId = 0
    }

    this._notify()
  }
}
