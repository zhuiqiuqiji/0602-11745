export interface Point {
  x: number
  y: number
}

export type AircraftType = 'commercial' | 'cargo' | 'small'
export type AircraftStatus = 'parked' | 'taxiing' | 'approaching' | 'landing' | 'taking_off' | 'emergency' | 'completed'
export type AircraftIntent = 'land' | 'takeoff'

export interface AircraftData {
  id: string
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
}

export interface RunwayData {
  id: number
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
  x: number
  y: number
  occupied: boolean
  aircraftId: string | null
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
  aircrafts: AircraftData[]
  runways: RunwayData[]
  parkingSpots: ParkingSpot[]
  selectedAircraftId: string | null
  dragPath: Point[]
  warnings: { id: string; x: number; y: number; level: 'low' | 'critical' }[]
  highScore: number
}
