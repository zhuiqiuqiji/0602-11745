export const VIRTUAL_WIDTH = 1200
export const VIRTUAL_HEIGHT = 800

export const COLLISION_RADIUS = 28
export const WARNING_RADIUS = 55

export const BASE_SPAWN_INTERVAL = 6000
export const MIN_SPAWN_INTERVAL = 2500
export const DIFFICULTY_INCREASE_INTERVAL = 30000

export const FUEL_RATE_PARKED = 0.015
export const FUEL_RATE_FLYING = 0.008
export const FUEL_RATE_APPROACHING = 0.025
export const FUEL_WARNING_THRESHOLD = 30
export const FUEL_CRITICAL_THRESHOLD = 15

export const SCORE_TAKEOFF = 100
export const SCORE_LANDING = 150
export const SCORE_EMERGENCY = -50
export const STREAK_BONUS = 20

export const RUNWAY_LANDING_TOLERANCE = 60
export const SCREEN_EDGE_TOLERANCE = 80

export const TRAIL_MAX_LENGTH = 30
export const TRAIL_SAMPLE_INTERVAL = 3

export const PATH_SAMPLE_DISTANCE = 8

export const AIRCRAFT_CONFIGS = {
  commercial: { size: 22, color: '#00ddff', maxSpeed: 2.0, maxFuel: 100, fuelRate: 1.0, label: '客机' },
  cargo: { size: 20, color: '#ffaa00', maxSpeed: 1.6, maxFuel: 85, fuelRate: 1.2, label: '货机' },
  small: { size: 16, color: '#88ff44', maxSpeed: 2.4, maxFuel: 65, fuelRate: 1.4, label: '小型' },
} as const

export const RUNWAY_DEFINITIONS = [
  { id: 0, startX: 150, startY: 310, endX: 1050, endY: 310, width: 44 },
  { id: 1, startX: 280, startY: 530, endX: 920, endY: 530, width: 44 },
]

export const PARKING_DEFINITIONS = [
  { id: 0, x: 180, y: 680 },
  { id: 1, x: 380, y: 680 },
  { id: 2, x: 680, y: 680 },
  { id: 3, x: 880, y: 680 },
]

export const SPAWN_EDGES = [
  { side: 'top', getX: () => 200 + Math.random() * 800, getY: () => 40 },
  { side: 'bottom', getX: () => 200 + Math.random() * 800, getY: () => VIRTUAL_HEIGHT - 40 },
  { side: 'left', getX: () => 40, getY: () => 150 + Math.random() * 500 },
  { side: 'right', getX: () => VIRTUAL_WIDTH - 40, getY: () => 150 + Math.random() * 500 },
]
