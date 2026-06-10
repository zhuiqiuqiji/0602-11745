export const VIRTUAL_WIDTH = 1600
export const VIRTUAL_HEIGHT = 900

export const COLLISION_RADIUS = 26
export const WARNING_RADIUS = 52
export const COLLISION_RADIUS_HELICOPTER = 20
export const WARNING_RADIUS_HELICOPTER = 40

export const BASE_SPAWN_INTERVAL = 5500
export const MIN_SPAWN_INTERVAL = 2000
export const DIFFICULTY_INCREASE_INTERVAL = 30000

export const FUEL_RATE_PARKED = 0.012
export const FUEL_RATE_FLYING = 0.007
export const FUEL_RATE_APPROACHING = 0.022
export const FUEL_RATE_HOLDING = 0.018
export const FUEL_WARNING_THRESHOLD = 30
export const FUEL_CRITICAL_THRESHOLD = 15

export const SCORE_TAKEOFF = 100
export const SCORE_LANDING = 150
export const SCORE_EMERGENCY = -50
export const SCORE_EMERGENCY_PRIORITY_LAND = 200
export const SCORE_WEATHER_DIVERSION = -30
export const STREAK_BONUS = 20

export const RUNWAY_LANDING_TOLERANCE = 55
export const SCREEN_EDGE_TOLERANCE = 80

export const TRAIL_MAX_LENGTH = 30
export const TRAIL_SAMPLE_INTERVAL = 3
export const PATH_SAMPLE_DISTANCE = 8

export const VISIBILITY_CLEAR = 1.0
export const VISIBILITY_RAIN = 0.8
export const VISIBILITY_FOG = 0.4
export const VISIBILITY_THUNDERSTORM = 0.5
export const SPACING_MULTIPLIER_FOG = 1.8
export const SPACING_MULTIPLIER_RAIN = 1.3

export const WEATHER_CHANGE_INTERVAL = 45000
export const WEATHER_ZONE_SPAWN_CHANCE = 0.3
export const WEATHER_ZONE_MAX = 4

export const EMERGENCY_MECHANICAL_CHANCE = 0.04
export const EMERGENCY_COLLISION_RISK_ANGLE = 30

export const HOLD_PATTERN_RADIUS = 40
export const HOLD_PATTERN_SPEED = 0.6

export const CALLSIGN_PREFIXES = [
  'CCA', 'CSN', 'CUA', 'CHH', 'CSZ', 'CQH', 'CDG', 'CJX',
  'AAL', 'UAL', 'DAL', 'BAW', 'DLH', 'AFR', 'KLM', 'SIA',
  'CPA', 'JAL', 'ANA', 'KAL', 'THY', 'QFA', 'EZS', 'RYR',
]

export const AIRCRAFT_CONFIGS = {
  small_passenger: {
    size: 14,
    color: '#88ff44',
    maxSpeed: 2.4,
    maxFuel: 70,
    fuelRate: 1.3,
    label: '小型客机',
    shape: 'arrow' as const,
    priority: 1,
  },
  large_passenger: {
    size: 24,
    color: '#00ddff',
    maxSpeed: 1.8,
    maxFuel: 120,
    fuelRate: 0.9,
    label: '大型客机',
    shape: 'arrow' as const,
    priority: 2,
  },
  cargo: {
    size: 22,
    color: '#ffaa00',
    maxSpeed: 1.5,
    maxFuel: 100,
    fuelRate: 1.1,
    label: '货机',
    shape: 'arrow' as const,
    priority: 0,
  },
  helicopter: {
    size: 12,
    color: '#ff66cc',
    maxSpeed: 2.0,
    maxFuel: 50,
    fuelRate: 1.6,
    label: '直升机',
    shape: 'heli' as const,
    priority: 1,
  },
} as const

export const AIRPORT_DEFINITIONS = [
  {
    id: 0,
    name: '首都国际机场',
    code: 'PEK',
    x: 500,
    y: 400,
    towerRadius: 120,
    approachRadius: 250,
    areaRadius: 420,
  },
  {
    id: 1,
    name: '大兴国际机场',
    code: 'PKX',
    x: 1200,
    y: 550,
    towerRadius: 110,
    approachRadius: 230,
    areaRadius: 380,
  },
]

export const RUNWAY_DEFINITIONS = [
  { id: 0, airportId: 0, name: '01/19', startX: 320, startY: 290, endX: 680, endY: 290, width: 42 },
  { id: 1, airportId: 0, name: '18L/36R', startX: 380, startY: 480, endX: 620, endY: 480, width: 42 },
  { id: 2, airportId: 1, name: '08L/26R', startX: 1050, startY: 460, endX: 1350, endY: 460, width: 42 },
  { id: 3, airportId: 1, name: '08R/26L', startX: 1080, startY: 620, endX: 1320, endY: 620, width: 42 },
]

export const PARKING_DEFINITIONS = [
  { id: 0, airportId: 0, x: 360, y: 620 },
  { id: 1, airportId: 0, x: 460, y: 620 },
  { id: 2, airportId: 0, x: 560, y: 620 },
  { id: 3, airportId: 0, x: 660, y: 620 },
  { id: 4, airportId: 1, x: 1100, y: 740 },
  { id: 5, airportId: 1, x: 1200, y: 740 },
  { id: 6, airportId: 1, x: 1300, y: 740 },
]

export const BUILDING_DEFINITIONS = [
  { airportId: 0, x: 400, y: 370, w: 240, h: 55, label: 'T3 航站楼' },
  { airportId: 0, x: 530, y: 350, r: 16, label: '塔台' },
  { airportId: 1, x: 1120, y: 530, w: 220, h: 50, label: '航站楼' },
  { airportId: 1, x: 1230, y: 510, r: 14, label: '塔台' },
]

export const TAXIWAY_DEFINITIONS = [
  { airportId: 0, points: [{ x: 360, y: 620 }, { x: 360, y: 510 }] },
  { airportId: 0, points: [{ x: 460, y: 620 }, { x: 460, y: 510 }] },
  { airportId: 0, points: [{ x: 560, y: 620 }, { x: 560, y: 510 }] },
  { airportId: 0, points: [{ x: 660, y: 620 }, { x: 660, y: 510 }] },
  { airportId: 0, points: [{ x: 360, y: 510 }, { x: 660, y: 510 }] },
  { airportId: 1, points: [{ x: 1100, y: 740 }, { x: 1100, y: 650 }] },
  { airportId: 1, points: [{ x: 1200, y: 740 }, { x: 1200, y: 650 }] },
  { airportId: 1, points: [{ x: 1300, y: 740 }, { x: 1300, y: 650 }] },
  { airportId: 1, points: [{ x: 1100, y: 650 }, { x: 1300, y: 650 }] },
]

export const SPAWN_EDGES = [
  { side: 'top', getX: () => 100 + Math.random() * 1400, getY: () => 30 },
  { side: 'bottom', getX: () => 100 + Math.random() * 1400, getY: () => VIRTUAL_HEIGHT - 30 },
  { side: 'left', getX: () => 30, getY: () => 100 + Math.random() * 700 },
  { side: 'right', getX: () => VIRTUAL_WIDTH - 30, getY: () => 100 + Math.random() * 700 },
]

export const TIME_SCALES = [0.5, 1, 2, 4] as const

export const LEADERBOARD_KEY = 'atc_leaderboard'
export const LEADERBOARD_MAX = 10
