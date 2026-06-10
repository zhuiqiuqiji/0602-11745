export interface Point {
  x: number
  y: number
}

export type AircraftType = 'small_passenger' | 'large_passenger' | 'cargo' | 'helicopter'
export type AircraftStatus = 'parked' | 'taxiing' | 'approaching' | 'landing' | 'taking_off' | 'emergency' | 'holding' | 'completed'
export type AircraftIntent = 'land' | 'takeoff'
export type ControlZone = 'area' | 'approach' | 'tower'

export interface AircraftData {
  id: string
  callsign: string
  type: AircraftType
  status: AircraftStatus
  intent: AircraftIntent
  x: number
  y: number
  angle: number
  speed: number
  maxSpeed: number
  fuel: number
  maxFuel: number
  fuelRate: number
  path: Point[]
  pathIndex: number
  trail: Point[]
  warningLevel: 'none' | 'low' | 'critical'
  runwayId: number | null
  airportId: number
  controlZone: ControlZone
  isEmergency: boolean
  emergencyType: 'none' | 'mechanical' | 'weather_diversion' | 'collision_risk'
  priority: number
  holdTimer: number
}

export interface RunwayData {
  id: number
  airportId: number
  name: string
  startX: number
  startY: number
  endX: number
  endY: number
  width: number
  status: 'idle' | 'takeoff' | 'landing'
  assignedAircraftId: string | null
}

export interface ParkingSpot {
  id: number
  airportId: number
  x: number
  y: number
  occupied: boolean
  aircraftId: string | null
}

export interface AirportData {
  id: number
  name: string
  code: string
  x: number
  y: number
  towerRadius: number
  approachRadius: number
  areaRadius: number
  runwayIds: number[]
  parkingIds: number[]
}

export type WeatherType = 'clear' | 'rain' | 'thunderstorm' | 'fog' | 'wind'

export interface WeatherZone {
  id: number
  type: WeatherType
  x: number
  y: number
  radius: number
  intensity: number
  lifetime: number
  maxLifetime: number
  driftAngle: number
  driftSpeed: number
}

export interface EmergencyEvent {
  id: string
  aircraftId: string
  type: 'mechanical' | 'weather_diversion' | 'collision_risk'
  message: string
  timestamp: number
  resolved: boolean
}

export interface LeaderboardEntry {
  score: number
  date: string
  difficulty: number
  dispatched: number
  airport: string
}

export interface GameState {
  score: number
  totalDispatched: number
  maxStreak: number
  currentStreak: number
  difficulty: number
  isRunning: boolean
  isGameOver: boolean
  isPaused: boolean
  elapsedTime: number
  timeScale: number
  aircrafts: AircraftData[]
  runways: RunwayData[]
  parkingSpots: ParkingSpot[]
  airports: AirportData[]
  weatherZones: WeatherZone[]
  emergencyEvents: EmergencyEvent[]
  selectedAircraftId: string | null
  dragPath: Point[]
  warnings: { id: string; x: number; y: number; level: 'low' | 'critical' }[]
  highScore: number
  leaderboard: LeaderboardEntry[]
  visibility: number
  windDirection: number
  windSpeed: number
  globalWeather: WeatherType
  weatherTimer: number
}
