## 1. 架构设计

```mermaid
graph TB
    "前端 Vue3 + Vite" --> "Canvas 游戏渲染引擎"
    "Canvas 游戏渲染引擎" --> "游戏状态管理 (Pinia)"
    "游戏状态管理 Pinia" --> "飞机实体管理"
    "游戏状态管理 Pinia" --> "碰撞检测系统"
    "游戏状态管理 Pinia" --> "燃油系统"
    "游戏状态管理 Pinia" --> "计分系统"
    "Canvas 游戏渲染引擎" --> "交互层（拖拽/点击）"
    "交互层 拖拽/点击" --> "航线生成器"
```

## 2. 技术说明

- **前端框架**：Vue 3 + Composition API
- **构建工具**：Vite
- **状态管理**：Pinia
- **游戏渲染**：HTML5 Canvas 2D（不使用第三方游戏引擎，保持轻量）
- **样式方案**：原生 CSS + CSS Variables（无需 Tailwind，游戏UI更适合自定义样式）
- **字体**：Orbitron（显示字体）、Rajdhani（UI字体）
- **后端**：无（纯前端游戏）
- **数据库**：无（使用 localStorage 保存最高分）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 游戏主界面（机场画布 + 信息面板） |

## 4. 项目结构

```
src/
├── main.js                    # 入口文件
├── App.vue                    # 根组件
├── assets/
│   └── styles/
│       └── global.css         # 全局样式、CSS变量、字体引入
├── stores/
│   └── gameStore.js           # Pinia 游戏状态管理
├── game/
│   ├── GameEngine.js          # 游戏主循环（requestAnimationFrame）
│   ├── Aircraft.js            # 飞机实体类
│   ├── Airport.js             # 机场布局与跑道定义
│   ├── PathDrawer.js          # 航线绘制与解析
│   ├── CollisionDetector.js   # 碰撞检测
│   ├── FuelSystem.js          # 燃油消耗逻辑
│   ├── ScoreSystem.js         # 计分逻辑
│   └── Renderer.js            # Canvas 渲染器
├── components/
│   ├── GameCanvas.vue         # Canvas 游戏画布组件
│   ├── InfoPanel.vue          # 右侧信息面板
│   ├── AircraftCard.vue       # 单架飞机状态卡片
│   ├── ScoreBoard.vue         # 顶部计分板
│   └── GameOverModal.vue      # 游戏结束弹窗
```

## 5. 核心数据模型

### 5.1 飞机实体 (Aircraft)

```typescript
interface Aircraft {
  id: string
  type: 'commercial' | 'cargo' | 'small'  // 客机/货机/小型机
  status: 'parked' | 'taxiing' | 'taking_off' | 'approaching' | 'landing' | 'emergency'
  x: number
  y: number
  angle: number          // 朝向角度
  speed: number          // 当前速度
  maxSpeed: number       // 最大速度
  fuel: number           // 当前燃油 (0-100)
  fuelRate: number       // 燃油消耗速率
  path: Point[]          // 航线路径点数组
  pathIndex: number      // 当前路径点索引
  runwayId: number | null // 分配的跑道ID
  score: number          // 该飞机贡献的分数
}
```

### 5.2 跑道 (Runway)

```typescript
interface Runway {
  id: number
  startX: number
  startY: number
  endX: number
  endY: number
  status: 'idle' | 'takeoff' | 'landing'
  assignedAircraftId: string | null
}
```

### 5.3 游戏状态 (GameState)

```typescript
interface GameState {
  score: number
  totalDispatched: number
  collisions: number
  maxStreak: number
  currentStreak: number
  difficulty: number
  isRunning: boolean
  isGameOver: boolean
  elapsedTime: number
  aircrafts: Aircraft[]
  runways: Runway[]
}
```

## 6. 游戏核心逻辑

### 6.1 游戏循环

- 使用 `requestAnimationFrame` 驱动 60fps 游戏循环
- 每帧更新：飞机位置 → 碰撞检测 → 燃油消耗 → 状态判定 → 渲染绘制

### 6.2 飞机生成

- 每隔一定时间随机在进近区或停机坪生成新飞机
- 生成间隔随难度递减，燃油上限随难度降低
- 飞机类型随机：客机（大/中燃油）、货机（中燃油）、小型机（少燃油）

### 6.3 航线交互

- 鼠标按下飞机 → 进入拖拽模式
- 拖拽过程中实时绘制预览航线（虚线）
- 松开鼠标 → 生成最终航线路径点
- 飞机沿路径点依次移动，到达终点触发起降事件

### 6.4 碰撞检测

- 每帧计算所有飞机对之间的欧几里得距离
- 距离 < 警告阈值 → 显示警告圈
- 距离 < 碰撞阈值 → 碰撞发生，游戏结束

### 6.5 燃油系统

- 每帧按燃油消耗率减少燃油
- 燃油 < 30% → 琥珀色闪烁警告
- 燃油 = 0 → 自动紧急降落，扣除分数，飞机移除
- 等待中的飞机燃油消耗率高于飞行中（模拟盘旋等待）

### 6.6 计分规则

| 事件 | 分数 |
|------|------|
| 成功起飞 | +100 |
| 成功降落 | +150 |
| 紧急降落 | -50 |
| 碰撞 | 游戏结束 |
| 连续成功调度加成 | streak × 20 |
