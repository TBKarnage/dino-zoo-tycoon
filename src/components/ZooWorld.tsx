import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  drawBlockyDino,
  drawBlockyHuman,
  drawSpeckledEgg,
  fillRoundedBlock,
  getRenderOptionsForDino,
} from '../canvas/blockyRenderer'
import {
  DINO_BY_ID,
  EXHIBIT_PLOTS,
  HUNGER_FULL_THRESHOLD,
  NET_TIERS,
  RARITY_META,
} from '../data/dinos'
import {
  canDinoEatFood,
  canEnterEggArea,
  canFeedPit,
  generateRandomizedEggArea,
  generateWildEgg,
  getCatchChancePct,
  getDinoDiet,
  getDinoTicketValue,
  type FoodType,
  type RandomizedEggArea,
  type RandomizedEggSpot,
} from '../engine/progression'
import type { GameSaveState, HatchedDino, SpeckledEgg } from '../types/game'
import { soundEngine } from '../utils/sound'
import { VirtualJoystick } from './VirtualJoystick'

interface ZooWorldProps {
  save: GameSaveState
  anyModalOpen: boolean
  onPlaceEggInIncubator: (slotIndex: number) => void
  onBuyIncubatorQuick: (slotIndex: number, cost: number) => void
  onBuyExhibitPitQuick: (pitIndex: number, cost: number) => void
  onTriggerHatchCutscene: (slotIndex: number) => void
  onEggCaught: (egg: SpeckledEgg) => void
  onEarnMoneyAndXp: (
    moneyDelta: number,
    xpDelta: number,
    visitorServed?: boolean,
    vipServed?: boolean,
  ) => void
  onFeedPitResult: (pitIndex: number, success: boolean, amount?: number) => void
}

interface PitLayout {
  index: number
  section: 'herbivore' | 'carnivore'
  x: number
  y: number
  w: number
  h: number
  signX: number
  signY: number
  viewX: number
  viewY: number
}

// Spacious 2-Wing Dino Zoo + Dedicated Hatchery Lab + Randomized Wild Egg Grounds
const PARK_W = 1840
const PARK_H = 1180
const LAB_W = 1020
const LAB_H = 680
const EGG_AREA_W = 1060
const EGG_AREA_H = 720

const LAB_ENTRANCE = { x: 920, y: 175 }

const LAB_POD_POSITIONS = [
  { index: 0, x: 310, y: 245 },
  { index: 1, x: 510, y: 245 },
  { index: 2, x: 710, y: 245 },
  { index: 3, x: 310, y: 445 },
  { index: 4, x: 510, y: 445 },
  { index: 5, x: 710, y: 445 },
]

// 12 Spacious Exhibit Pits: 6 in West Wing (Herbivore Valley) + 6 in East Wing (Carnivore Canyon)
const PIT_LAYOUTS: PitLayout[] = [
  // WEST WING: HERBIVORE VALLEY (indices 0..5)
  { index: 0, section: 'herbivore', x: 525, y: 265, w: 260, h: 155, signX: 810, signY: 360, viewX: 842, viewY: 342 },
  { index: 1, section: 'herbivore', x: 525, y: 505, w: 260, h: 155, signX: 810, signY: 600, viewX: 842, viewY: 582 },
  { index: 2, section: 'herbivore', x: 525, y: 745, w: 260, h: 155, signX: 810, signY: 840, viewX: 842, viewY: 822 },
  { index: 3, section: 'herbivore', x: 115, y: 265, w: 260, h: 155, signX: 400, signY: 360, viewX: 432, viewY: 342 },
  { index: 4, section: 'herbivore', x: 115, y: 505, w: 260, h: 155, signX: 400, signY: 600, viewX: 432, viewY: 582 },
  { index: 5, section: 'herbivore', x: 115, y: 745, w: 260, h: 155, signX: 400, signY: 840, viewX: 432, viewY: 822 },

  // EAST WING: CARNIVORE CANYON (indices 6..11)
  { index: 6, section: 'carnivore', x: 1055, y: 265, w: 260, h: 155, signX: 1030, signY: 360, viewX: 998, viewY: 342 },
  { index: 7, section: 'carnivore', x: 1055, y: 505, w: 260, h: 155, signX: 1030, signY: 600, viewX: 998, viewY: 582 },
  { index: 8, section: 'carnivore', x: 1055, y: 745, w: 260, h: 155, signX: 1030, signY: 840, viewX: 998, viewY: 822 },
  { index: 9, section: 'carnivore', x: 1465, y: 265, w: 260, h: 155, signX: 1440, signY: 360, viewX: 1408, viewY: 342 },
  { index: 10, section: 'carnivore', x: 1465, y: 505, w: 260, h: 155, signX: 1440, signY: 600, viewX: 1408, viewY: 582 },
  { index: 11, section: 'carnivore', x: 1465, y: 745, w: 260, h: 155, signX: 1440, signY: 840, viewX: 1408, viewY: 822 },
]

const VISITOR_SHIRTS = ['#3b82f6', '#ec4899', '#10b981', '#8b5cf6', '#f97316', '#06b6d4']
const VISITOR_HAIRS = ['#1e293b', '#78350f', '#92400e', '#451a03', '#b45309']

interface VisitorEntity {
  id: string
  x: number
  y: number
  facing: 1 | -1
  walkPhase: number
  gender: 'boy' | 'girl'
  shirtColor: string
  hairColor: string
  hasFoodContainer: boolean
  isVip: boolean
  pitQueue: number[]
  pauseTimer: number
  leaving: boolean
  dropCashTimer: number
}

interface DroppedCash {
  id: string
  x: number
  y: number
  amount: number
  bornMs: number
}

interface FloatingText {
  id: string
  x: number
  y: number
  text: string
  color: string
  bornMs: number
  durationMs: number
}

interface TossedFoodArc {
  id: string
  food: FoodType
  startX: number
  startY: number
  endX: number
  endY: number
  bornMs: number
  durationMs: number
}

interface CatchSequenceState {
  eggNode: RandomizedEggSpot
  chancePct: number
  startedMs: number
  lastShakeStep: number
  resolved: boolean
  caught: boolean
}

export const ZooWorld: React.FC<ZooWorldProps> = ({
  save,
  anyModalOpen,
  onPlaceEggInIncubator,
  onBuyIncubatorQuick,
  onBuyExhibitPitQuick,
  onTriggerHatchCutscene,
  onEggCaught,
  onEarnMoneyAndXp,
  onFeedPitResult,
}) => {
  const [area, setArea] = useState<'park' | 'lab' | 'egg_area'>('park')
  const [nearbyIncubatorIdx, setNearbyIncubatorIdx] = useState<number | null>(null)
  const [nearbyPitIdx, setNearbyPitIdx] = useState<number | null>(null)
  const [nearLabDoor, setNearLabDoor] = useState<boolean>(false)
  const [nearbyWildEggIdx, setNearbyWildEggIdx] = useState<number | null>(null)
  const [catchBanner, setCatchBanner] = useState<{ text: string; success: boolean } | null>(null)
  const [vipBanner, setVipBanner] = useState<string | null>(null)
  const [activeCatchChance, setActiveCatchChance] = useState<number | null>(null)
  const [isCatching, setIsCatching] = useState<boolean>(false)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const saveRef = useRef<GameSaveState>(save)
  const areaRef = useRef<'park' | 'lab' | 'egg_area'>(area)
  const modalOpenRef = useRef<boolean>(anyModalOpen)

  // Player physics state (starts in center plaza between Herbivore Valley & Carnivore Canyon)
  const playerRef = useRef({
    x: 920,
    y: 350,
    facing: 1 as 1 | -1,
    walkPhase: 0,
    targetX: null as number | null,
    targetY: null as number | null,
  })
  const joystickVecRef = useRef({ dx: 0, dy: 0 })
  const keysDownRef = useRef<Set<string>>(new Set())

  // World entities
  const visitorsRef = useRef<VisitorEntity[]>([])
  const droppedCashRef = useRef<DroppedCash[]>([])
  const floatTextsRef = useRef<FloatingText[]>([])
  const foodArcsRef = useRef<TossedFoodArc[]>([])
  const wildAreaRef = useRef<RandomizedEggArea>(
    generateRandomizedEggArea(EGG_AREA_W, EGG_AREA_H, 1),
  )
  const catchSeqRef = useRef<CatchSequenceState | null>(null)
  const hatchTriggeredCooldownRef = useRef<number>(0)
  const cameraRef = useRef({ x: 920, y: 380 })

  const callbacksRef = useRef({
    onTriggerHatchCutscene,
    onEggCaught,
    onEarnMoneyAndXp,
    onFeedPitResult,
  })

  useEffect(() => {
    saveRef.current = save
    areaRef.current = area
    modalOpenRef.current = anyModalOpen
    callbacksRef.current = {
      onTriggerHatchCutscene,
      onEggCaught,
      onEarnMoneyAndXp,
      onFeedPitResult,
    }
  }, [
    save,
    area,
    anyModalOpen,
    onTriggerHatchCutscene,
    onEggCaught,
    onEarnMoneyAndXp,
    onFeedPitResult,
  ])

  const pushFloatingText = useCallback(
    (x: number, y: number, text: string, color = '#fef08a', durationMs = 1550) => {
      floatTextsRef.current.push({
        id: `ft_${Date.now()}_${Math.random()}`,
        x,
        y,
        text,
        color,
        bornMs: performance.now(),
        durationMs,
      })
    },
    [],
  )

  const enterEggArea = useCallback(() => {
    if (!canEnterEggArea(saveRef.current.eggInventory.length, saveRef.current.maxEggSlots)) return
    soundEngine.unlock()
    soundEngine.playTap()
    // Procedurally generate a brand-new randomized layout EVERY time you enter!
    wildAreaRef.current = generateRandomizedEggArea(
      EGG_AREA_W,
      EGG_AREA_H,
      saveRef.current.level,
    )
    catchSeqRef.current = null
    setIsCatching(false)
    setCatchBanner(null)
    setActiveCatchChance(null)
    playerRef.current.x = EGG_AREA_W / 2
    playerRef.current.y = EGG_AREA_H - 95
    playerRef.current.targetX = null
    playerRef.current.targetY = null
    cameraRef.current = { x: EGG_AREA_W / 2, y: EGG_AREA_H / 2 }
    setArea('egg_area')
  }, [])

  const enterHatcheryLab = useCallback((walkToPodIndex?: number) => {
    soundEngine.unlock()
    soundEngine.playTap()
    catchSeqRef.current = null
    setIsCatching(false)
    setCatchBanner(null)
    setActiveCatchChance(null)
    playerRef.current.x = LAB_W / 2
    playerRef.current.y = LAB_H - 92
    if (walkToPodIndex !== undefined && LAB_POD_POSITIONS[walkToPodIndex]) {
      const targetPod = LAB_POD_POSITIONS[walkToPodIndex]
      playerRef.current.targetX = targetPod.x
      playerRef.current.targetY = targetPod.y + 42
    } else {
      playerRef.current.targetX = null
      playerRef.current.targetY = null
    }
    cameraRef.current = { x: LAB_W / 2, y: LAB_H / 2 }
    setArea('lab')
  }, [])

  const returnToPark = useCallback(() => {
    soundEngine.playTap()
    catchSeqRef.current = null
    setIsCatching(false)
    setCatchBanner(null)
    setActiveCatchChance(null)
    playerRef.current.x = 920
    playerRef.current.y = 260
    playerRef.current.targetX = null
    playerRef.current.targetY = null
    cameraRef.current = { x: 920, y: 340 }
    setArea('park')
  }, [])

  const swingNetAtNearbyEgg = useCallback(() => {
    if (areaRef.current !== 'egg_area' || catchSeqRef.current) return
    const p = playerRef.current
    let closest: RandomizedEggSpot | null = null
    let bestDist = 105
    for (const node of wildAreaRef.current.eggs) {
      const d = Math.hypot(node.x - p.x, node.y - p.y)
      if (d < bestDist) {
        bestDist = d
        closest = node
      }
    }
    if (!closest) return

    soundEngine.unlock()
    soundEngine.playNetSwing()
    const chancePct = getCatchChancePct(closest.egg.hiddenSpeciesId, saveRef.current.netLevel)
    const caught = Math.random() * 100 < chancePct
    setActiveCatchChance(chancePct)
    setCatchBanner(null)
    setIsCatching(true)
    catchSeqRef.current = {
      eggNode: closest,
      chancePct,
      startedMs: performance.now(),
      lastShakeStep: -1,
      resolved: false,
      caught,
    }
  }, [])

  const handleFeedNearbyPit = useCallback(
    (food: FoodType) => {
      if (nearbyPitIdx === null) return
      const pit = PIT_LAYOUTS[nearbyPitIdx]
      const dinosInPit = saveRef.current.dinos.filter((d) => d.pitIndex === nearbyPitIdx)
      if (dinosInPit.length === 0) return

      // Block feeding completely if all dinos in this pit are already full!
      if (!canFeedPit(dinosInPit)) {
        soundEngine.playFeedWrong()
        pushFloatingText(pit.x + pit.w / 2, pit.y + 40, '😋 Dinos are already full!', '#fde047')
        return
      }

      const diet = getDinoDiet(dinosInPit[0])
      const p = playerRef.current
      const targetX = pit.x + pit.w / 2
      const targetY = pit.y + pit.h / 2

      foodArcsRef.current.push({
        id: `food_${Date.now()}_${Math.random()}`,
        food,
        startX: p.x,
        startY: p.y - 18,
        endX: targetX,
        endY: targetY,
        bornMs: performance.now(),
        durationMs: 440,
      })

      const likesFood = canDinoEatFood(diet, food)
      setTimeout(() => {
        if (likesFood) {
          soundEngine.playFeedHappy(diet === 'carnivore')
          pushFloatingText(
            targetX,
            targetY - 28,
            food === 'meat' ? '🥩 Yum! Full & Happy! +10 XP' : '🌿 Crunch! Yum! +10 XP',
            '#4ade80',
          )
          callbacksRef.current.onFeedPitResult(nearbyPitIdx, true, 48)
        } else {
          soundEngine.playFeedWrong()
          const msg =
            diet === 'herbivore'
              ? '🙅‍♂️ Herbivores don’t eat meat!'
              : '🙅‍♂️ Carnivores only eat meat!'
          pushFloatingText(targetX, targetY - 28, msg, '#fca5a5', 2000)
          callbacksRef.current.onFeedPitResult(nearbyPitIdx, false)
        }
      }, 420)
    },
    [nearbyPitIdx, pushFloatingText],
  )

  // Keyboard listeners (WASD / Arrow keys + Space/E)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modalOpenRef.current) return
      const key = e.key.toLowerCase()
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        keysDownRef.current.add(key)
        playerRef.current.targetX = null
        playerRef.current.targetY = null
      }
      if (key === ' ' || key === 'e') {
        if (areaRef.current === 'egg_area') {
          e.preventDefault()
          swingNetAtNearbyEgg()
        }
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current.delete(e.key.toLowerCase())
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [swingNetAtNearbyEgg])

  // Main simulation & rounded-blocky 2.5D render loop
  useEffect(() => {
    let raf = 0
    let lastMs = performance.now()
    // Visitors arrive much less frequently so the economy feels balanced!
    let visitorSpawnTimer = 5.5

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, (nowMs - lastMs) / 1000)
      lastMs = nowMs

      const canvas = canvasRef.current
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const rect = canvas.getBoundingClientRect()
        const cssW = Math.max(300, Math.floor(rect.width))
        const cssH = Math.max(300, Math.floor(rect.height))
        if (canvas.width !== cssW * dpr || canvas.height !== cssH * dpr) {
          canvas.width = cssW * dpr
          canvas.height = cssH * dpr
        }

        const ctx = canvas.getContext('2d')
        if (ctx) {
          const curSave = saveRef.current
          const curArea = areaRef.current
          const worldW = curArea === 'park' ? PARK_W : curArea === 'lab' ? LAB_W : EGG_AREA_W
          const worldH = curArea === 'park' ? PARK_H : curArea === 'lab' ? LAB_H : EGG_AREA_H

          // 1. Update player movement
          if (!modalOpenRef.current && !catchSeqRef.current) {
            let vx = joystickVecRef.current.dx
            let vy = joystickVecRef.current.dy

            const keys = keysDownRef.current
            if (keys.has('a') || keys.has('arrowleft')) vx -= 1
            if (keys.has('d') || keys.has('arrowright')) vx += 1
            if (keys.has('w') || keys.has('arrowup')) vy -= 1
            if (keys.has('s') || keys.has('arrowdown')) vy += 1

            const keyMag = Math.hypot(vx, vy)
            if (keyMag > 0.05) {
              if (keyMag > 1) {
                vx /= keyMag
                vy /= keyMag
              }
              playerRef.current.targetX = null
              playerRef.current.targetY = null
            } else if (playerRef.current.targetX !== null && playerRef.current.targetY !== null) {
              const dx = playerRef.current.targetX - playerRef.current.x
              const dy = playerRef.current.targetY - playerRef.current.y
              const dist = Math.hypot(dx, dy)
              if (dist > 8) {
                vx = dx / dist
                vy = dy / dist
              } else {
                playerRef.current.targetX = null
                playerRef.current.targetY = null
              }
            }

            if (Math.hypot(vx, vy) > 0.04) {
              const speed = 265
              let nextX = playerRef.current.x + vx * speed * dt
              let nextY = playerRef.current.y + vy * speed * dt
              nextX = Math.max(48, Math.min(worldW - 48, nextX))
              nextY = Math.max(82, Math.min(worldH - 44, nextY))

              // Keep player out of sunken exhibit pits in the Park!
              if (curArea === 'park') {
                for (const pit of PIT_LAYOUTS) {
                  const pad = 14
                  if (
                    nextX > pit.x - pad &&
                    nextX < pit.x + pit.w + pad &&
                    nextY > pit.y - pad &&
                    nextY < pit.y + pit.h + pad
                  ) {
                    const prevInX =
                      playerRef.current.x > pit.x - pad && playerRef.current.x < pit.x + pit.w + pad
                    const prevInY =
                      playerRef.current.y > pit.y - pad && playerRef.current.y < pit.y + pit.h + pad
                    if (!prevInX) nextX = playerRef.current.x
                    if (!prevInY) nextY = playerRef.current.y
                  }
                }
              }

              playerRef.current.x = nextX
              playerRef.current.y = nextY
              if (Math.abs(vx) > 0.08) {
                playerRef.current.facing = vx >= 0 ? 1 : -1
              }
              playerRef.current.walkPhase += dt * 11.5
            }
          }

          // 2. Area-specific simulation & proximity checks
          if (curArea === 'park') {
            setNearbyIncubatorIdx((prev) => (prev === null ? prev : null))

            // Check Hatchery Lab entrance building proximity
            const labDist = Math.hypot(
              LAB_ENTRANCE.x - playerRef.current.x,
              LAB_ENTRANCE.y - playerRef.current.y,
            )
            const isNearLab = labDist < 105
            setNearLabDoor((prev) => (prev === isNearLab ? prev : isNearLab))

            // Check nearby exhibit pit / construction plot
            let foundPit: number | null = null
            let bestPitDist = 112
            for (const pit of PIT_LAYOUTS) {
              const dSign = Math.hypot(pit.signX - playerRef.current.x, pit.signY - playerRef.current.y)
              const cx = Math.max(pit.x, Math.min(pit.x + pit.w, playerRef.current.x))
              const cy = Math.max(pit.y, Math.min(pit.y + pit.h, playerRef.current.y))
              const dEdge = Math.hypot(cx - playerRef.current.x, cy - playerRef.current.y)
              const dist = Math.min(dSign, dEdge)
              if (dist < bestPitDist) {
                bestPitDist = dist
                foundPit = pit.index
              }
            }
            setNearbyPitIdx((prev) => (prev === foundPit ? prev : foundPit))

            // Spawn & move Park Visitors + VIP High Rollers (less frequently & balanced income!)
            const occupiedPitIndices = Array.from(new Set(curSave.dinos.map((d) => d.pitIndex)))
            if (occupiedPitIndices.length > 0 && !modalOpenRef.current) {
              visitorSpawnTimer -= dt
              const maxVisitors = Math.min(6, 1 + Math.ceil(occupiedPitIndices.length * 0.85))
              if (visitorSpawnTimer <= 0 && visitorsRef.current.length < maxVisitors) {
                visitorSpawnTimer = Math.max(7.2, 12.2 - occupiedPitIndices.length * 0.5)

                // Rare VIP High Roller (~5% chance)
                const isVip = Math.random() < 0.05
                const hasFoodContainer = !isVip && Math.random() < 0.28

                const shuffled = [...occupiedPitIndices].sort(() => Math.random() - 0.5)
                const visitCount = Math.min(shuffled.length, 1 + Math.floor(Math.random() * 2))
                const queue = shuffled.slice(0, visitCount)

                visitorsRef.current.push({
                  id: `vis_${Date.now()}_${Math.random()}`,
                  x: 880 + Math.random() * 80,
                  y: PARK_H - 30,
                  facing: 1,
                  walkPhase: Math.random() * 6,
                  gender: Math.random() < 0.5 ? 'boy' : 'girl',
                  shirtColor: VISITOR_SHIRTS[Math.floor(Math.random() * VISITOR_SHIRTS.length)],
                  hairColor: VISITOR_HAIRS[Math.floor(Math.random() * VISITOR_HAIRS.length)],
                  hasFoodContainer,
                  isVip,
                  pitQueue: queue,
                  pauseTimer: 0,
                  leaving: false,
                  dropCashTimer: 2.2,
                })

                if (isVip) {
                  soundEngine.playVipArrive()
                  setVipBanner('✨ VIP HIGH ROLLER entered the zoo! Pick up the cash falling from their pocket!')
                  setTimeout(() => setVipBanner(null), 4500)
                }
              }
            }

            // Update active visitors
            const keptVisitors: VisitorEntity[] = []
            for (const v of visitorsRef.current) {
              if (v.isVip && v.pauseTimer <= 0) {
                v.dropCashTimer -= dt
                if (v.dropCashTimer <= 0 && droppedCashRef.current.length < 12) {
                  v.dropCashTimer = 2.6 + Math.random() * 1.3
                  const billAmount = 8 + Math.floor(Math.random() * 3) * 5
                  droppedCashRef.current.push({
                    id: `cash_${Date.now()}_${Math.random()}`,
                    x: v.x + (Math.random() - 0.5) * 18,
                    y: v.y + 8,
                    amount: billAmount,
                    bornMs: nowMs,
                  })
                }
              }

              if (v.pauseTimer > 0) {
                v.pauseTimer -= dt
                keptVisitors.push(v)
                continue
              }

              let goalX = 920
              let goalY = PARK_H + 34
              if (!v.leaving && v.pitQueue.length > 0) {
                const targetPit = PIT_LAYOUTS[v.pitQueue[0]]
                goalX = targetPit.viewX
                goalY = targetPit.viewY
              } else {
                v.leaving = true
              }

              const dx = goalX - v.x
              const dy = goalY - v.y
              const dist = Math.hypot(dx, dy)
              if (dist < 16) {
                if (v.leaving) {
                  continue
                }
                const visitedPitIndex = v.pitQueue.shift()!
                const pitDinos = curSave.dinos.filter((d) => d.pitIndex === visitedPitIndex)
                if (pitDinos.length > 0) {
                  const baseSum = pitDinos.reduce(
                    (sum, d) => sum + getDinoTicketValue(d, Date.now()),
                    0,
                  )
                  const mult = v.isVip ? 2.8 : v.hasFoodContainer ? 1.45 : 1.0
                  const earned = Math.max(3, Math.round(baseSum * mult))
                  const xpGain = v.isVip ? 14 : v.hasFoodContainer ? 7 : 4

                  soundEngine.playCoin(v.isVip)
                  callbacksRef.current.onEarnMoneyAndXp(earned, xpGain, true, v.isVip)

                  if (v.hasFoodContainer && canFeedPit(pitDinos)) {
                    const pit = PIT_LAYOUTS[visitedPitIndex]
                    const dDiet = getDinoDiet(pitDinos[0])
                    foodArcsRef.current.push({
                      id: `vfood_${Date.now()}_${Math.random()}`,
                      food: dDiet === 'carnivore' ? 'meat' : 'veggie',
                      startX: v.x,
                      startY: v.y - 12,
                      endX: pit.x + pit.w / 2,
                      endY: pit.y + pit.h / 2,
                      bornMs: nowMs,
                      durationMs: 420,
                    })
                    callbacksRef.current.onFeedPitResult(visitedPitIndex, true, 14)
                    pushFloatingText(v.x, v.y - 42, `+$${earned} (Fed Dino!)`, '#34d399')
                  } else if (v.isVip) {
                    pushFloatingText(v.x, v.y - 54, `💎 VIP +$${earned}!`, '#fde047')
                  } else {
                    pushFloatingText(v.x, v.y - 38, `+$${earned}`, '#86efac')
                  }
                }
                v.facing = PIT_LAYOUTS[visitedPitIndex].section === 'herbivore' ? -1 : 1
                v.pauseTimer = 2.6
                if (v.pitQueue.length === 0) {
                  v.leaving = true
                }
                keptVisitors.push(v)
              } else {
                const vSpeed = v.isVip ? 96 : 82
                v.x += (dx / dist) * vSpeed * dt
                v.y += (dy / dist) * vSpeed * dt
                v.facing = dx >= 0 ? 1 : -1
                v.walkPhase += dt * 7.2
                keptVisitors.push(v)
              }
            }
            visitorsRef.current = keptVisitors

            // Player picking up dropped VIP cash
            const remainingCash: DroppedCash[] = []
            for (const bill of droppedCashRef.current) {
              const d = Math.hypot(bill.x - playerRef.current.x, bill.y - playerRef.current.y)
              if (d < 46) {
                soundEngine.playCoin(true)
                callbacksRef.current.onEarnMoneyAndXp(bill.amount, 8, false, false)
                pushFloatingText(bill.x, bill.y - 20, `💵 VIP Drop +$${bill.amount}!`, '#fde047')
              } else if (nowMs - bill.bornMs < 25000) {
                remainingCash.push(bill)
              }
            }
            droppedCashRef.current = remainingCash
          } else if (curArea === 'lab') {
            setNearbyPitIdx((prev) => (prev === null ? prev : null))
            setNearLabDoor((prev) => (prev ? false : prev))

            // Check nearby Lab Incubator Pod
            let foundInc: number | null = null
            let bestIncDist = 92
            for (const incPos of LAB_POD_POSITIONS) {
              const d = Math.hypot(incPos.x - playerRef.current.x, incPos.y + 24 - playerRef.current.y)
              if (d < bestIncDist) {
                bestIncDist = d
                foundInc = incPos.index
              }
            }
            setNearbyIncubatorIdx((prev) => (prev === foundInc ? prev : foundInc))

            // Auto-trigger Hatching Wheel Cutscene when walking up to a READY incubator pod in the Lab!
            if (
              foundInc !== null &&
              !modalOpenRef.current &&
              nowMs > hatchTriggeredCooldownRef.current
            ) {
              const slot = curSave.incubators[foundInc]
              if (slot && slot.unlocked && slot.egg && slot.ready) {
                hatchTriggeredCooldownRef.current = nowMs + 1500
                callbacksRef.current.onTriggerHatchCutscene(foundInc)
              }
            }
          } else {
            // WILD EGG AREA logic (with procedurally randomized spots!)
            setNearbyPitIdx((prev) => (prev === null ? prev : null))
            setNearbyIncubatorIdx((prev) => (prev === null ? prev : null))
            setNearLabDoor((prev) => (prev ? false : prev))

            let closestEggIdx: number | null = null
            let bestEggDist = 104
            for (const node of wildAreaRef.current.eggs) {
              const d = Math.hypot(node.x - playerRef.current.x, node.y - playerRef.current.y)
              if (d < bestEggDist) {
                bestEggDist = d
                closestEggIdx = node.spotIndex
              }
            }
            setNearbyWildEggIdx((prev) => (prev === closestEggIdx ? prev : closestEggIdx))
            if (closestEggIdx !== null && !catchSeqRef.current) {
              const node = wildAreaRef.current.eggs.find((n) => n.spotIndex === closestEggIdx)
              if (node) {
                setActiveCatchChance(getCatchChancePct(node.egg.hiddenSpeciesId, curSave.netLevel))
              }
            } else if (!catchSeqRef.current) {
              setActiveCatchChance(null)
            }

            const seq = catchSeqRef.current
            if (seq && !seq.resolved) {
              const elapsed = nowMs - seq.startedMs
              const shakeStep = Math.floor(elapsed / 420)
              if (shakeStep > seq.lastShakeStep && shakeStep < 3) {
                seq.lastShakeStep = shakeStep
                soundEngine.playEggShake(shakeStep)
              }
              if (elapsed >= 1350) {
                seq.resolved = true
                if (seq.caught) {
                  soundEngine.playCatchSuccess()
                  setCatchBanner({
                    text: 'You got it, congratulations!',
                    success: true,
                  })
                  callbacksRef.current.onEggCaught(seq.eggNode.egg)
                  setTimeout(() => {
                    catchSeqRef.current = null
                    setIsCatching(false)
                    setCatchBanner(null)
                    setActiveCatchChance(null)
                    playerRef.current.x = 920
                    playerRef.current.y = 260
                    playerRef.current.targetX = null
                    playerRef.current.targetY = null
                    cameraRef.current = { x: 920, y: 340 }
                    setArea('park')
                  }, 1450)
                } else {
                  soundEngine.playCatchFail()
                  setCatchBanner({
                    text: "Oops! You didn't catch it!",
                    success: false,
                  })
                  // Respawn escaped egg in a brand-new random spot in the clearing!
                  const nx = Math.round(135 + Math.random() * (EGG_AREA_W - 270))
                  const ny = Math.round(125 + Math.random() * (EGG_AREA_H - 295))
                  wildAreaRef.current = {
                    ...wildAreaRef.current,
                    eggs: wildAreaRef.current.eggs.map((n) =>
                      n.spotIndex === seq.eggNode.spotIndex
                        ? {
                            ...n,
                            x: nx,
                            y: ny,
                            egg: generateWildEgg(curSave.level),
                          }
                        : n,
                    ),
                  }
                  setTimeout(() => {
                    catchSeqRef.current = null
                    setIsCatching(false)
                    setCatchBanner(null)
                  }, 1450)
                }
              }
            }
          }

          // 3. Smooth camera follow
          const halfViewW = cssW / 2
          const halfViewH = cssH / 2
          let desiredCamX = playerRef.current.x
          let desiredCamY = playerRef.current.y
          if (worldW <= cssW) {
            desiredCamX = worldW / 2
          } else {
            desiredCamX = Math.max(halfViewW, Math.min(worldW - halfViewW, desiredCamX))
          }
          if (worldH <= cssH) {
            desiredCamY = worldH / 2
          } else {
            desiredCamY = Math.max(halfViewH, Math.min(worldH - halfViewH, desiredCamY))
          }
          cameraRef.current.x += (desiredCamX - cameraRef.current.x) * Math.min(1, dt * 8)
          cameraRef.current.y += (desiredCamY - cameraRef.current.y) * Math.min(1, dt * 8)

          const camLeft = cameraRef.current.x - halfViewW
          const camTop = cameraRef.current.y - halfViewH

          // 4. Render World!
          ctx.save()
          ctx.scale(dpr, dpr)
          ctx.fillStyle =
            curArea === 'lab'
              ? '#0f172a'
              : curArea === 'park'
                ? '#1b4332'
                : wildAreaRef.current.biome.borderColor
          ctx.fillRect(0, 0, cssW, cssH)

          ctx.translate(-camLeft, -camTop)

          if (curArea === 'park') {
            drawParkWorld(
              ctx,
              nowMs,
              curSave,
              playerRef.current,
              visitorsRef.current,
              droppedCashRef.current,
              nearbyPitIdx,
              nearLabDoor,
            )
          } else if (curArea === 'lab') {
            drawHatcheryLabWorld(
              ctx,
              nowMs,
              curSave,
              playerRef.current,
              nearbyIncubatorIdx,
            )
          } else {
            drawEggAreaWorld(
              ctx,
              nowMs,
              curSave,
              playerRef.current,
              wildAreaRef.current,
              catchSeqRef.current,
              nearbyWildEggIdx,
            )
          }

          // Tossed food arcs
          const activeArcs: TossedFoodArc[] = []
          for (const arc of foodArcsRef.current) {
            const p = (nowMs - arc.bornMs) / arc.durationMs
            if (p < 1) {
              activeArcs.push(arc)
              const x = arc.startX + (arc.endX - arc.startX) * p
              const y = arc.startY + (arc.endY - arc.startY) * p - Math.sin(p * Math.PI) * 58
              fillRoundedBlock(
                ctx,
                x - 11,
                y - 11,
                22,
                22,
                8,
                arc.food === 'meat' ? '#ef4444' : '#22c55e',
                { stroke: '#ffffff', lineWidth: 2 },
              )
            }
          }
          foodArcsRef.current = activeArcs

          // Floating texts
          const activeFloats: FloatingText[] = []
          for (const ft of floatTextsRef.current) {
            const p = (nowMs - ft.bornMs) / ft.durationMs
            if (p < 1) {
              activeFloats.push(ft)
              ctx.save()
              ctx.globalAlpha = 1 - Math.pow(p, 2)
              ctx.font = '800 14px system-ui, -apple-system, sans-serif'
              ctx.textAlign = 'center'
              ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)'
              ctx.lineWidth = 4
              ctx.strokeText(ft.text, ft.x, ft.y - p * 34)
              ctx.fillStyle = ft.color
              ctx.fillText(ft.text, ft.x, ft.y - p * 34)
              ctx.restore()
            }
          }
          floatTextsRef.current = activeFloats

          ctx.restore()
        }
      }

      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [nearbyIncubatorIdx, nearbyPitIdx, nearLabDoor, nearbyWildEggIdx, pushFloatingText])

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (modalOpenRef.current || catchSeqRef.current) return
    soundEngine.unlock()
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const clickX = e.clientX - rect.left
    const clickY = e.clientY - rect.top
    const worldX = clickX + (cameraRef.current.x - rect.width / 2)
    const worldY = clickY + (cameraRef.current.y - rect.height / 2)
    playerRef.current.targetX = worldX
    playerRef.current.targetY = worldY
  }

  // Derived HUD states
  const readySlot = useMemo(
    () => save.incubators.find((s) => s.unlocked && s.egg && s.ready) ?? null,
    [save.incubators],
  )

  const nearbyIncubator =
    area === 'lab' && nearbyIncubatorIdx !== null ? save.incubators[nearbyIncubatorIdx] : null

  const nearbyPlotConfig =
    area === 'park' && nearbyPitIdx !== null ? EXHIBIT_PLOTS[nearbyPitIdx] : null
  const nearbyPitUnlocked =
    nearbyPlotConfig !== null && save.unlockedPits.includes(nearbyPlotConfig.index)

  const nearbyPitDinos: HatchedDino[] = useMemo(() => {
    if (area !== 'park' || nearbyPitIdx === null || !nearbyPitUnlocked) return []
    return save.dinos.filter((d) => d.pitIndex === nearbyPitIdx)
  }, [area, nearbyPitIdx, nearbyPitUnlocked, save.dinos])

  const nearbyPitCanFeed = useMemo(() => canFeedPit(nearbyPitDinos), [nearbyPitDinos])

  const avgHunger = useMemo(() => {
    if (nearbyPitDinos.length === 0) return 100
    const sum = nearbyPitDinos.reduce((acc, d) => acc + d.hunger, 0)
    return Math.round(sum / nearbyPitDinos.length)
  }, [nearbyPitDinos])

  const signLeadDino = nearbyPitDinos[0] ?? null
  const signInfo = useMemo(() => {
    if (!signLeadDino) return null
    if (signLeadDino.customConfig) {
      return {
        name: signLeadDino.customConfig.name,
        fact: signLeadDino.customConfig.fact,
        diet: signLeadDino.customConfig.diet,
        rarityLabel: 'Custom Lab Star',
        stars: 5,
        color: '#f59e0b',
      }
    }
    const sp = DINO_BY_ID[signLeadDino.speciesId]
    if (!sp) return null
    return {
      name: sp.name,
      fact: sp.fact,
      diet: sp.diet,
      rarityLabel: RARITY_META[sp.rarity].label,
      stars: sp.stars,
      color: RARITY_META[sp.rarity].color,
    }
  }, [signLeadDino])

  const eggSlotsFull = !canEnterEggArea(save.eggInventory.length, save.maxEggSlots)

  return (
    <div className="zoo-world-container">
      <canvas
        id="zoo-world-canvas"
        ref={canvasRef}
        className="zoo-canvas"
        onPointerDown={handleCanvasPointerDown}
      />

      {/* Area Pill Indicator (top-left of stage) */}
      <div className="area-badge-pill" id="current-area-badge">
        {area === 'park'
          ? '🏞️ Dino Zoo (West: Herbivores | East: Carnivores)'
          : area === 'lab'
            ? '🧪 Hatchery Incubator Lab'
            : `🌿 Wild Egg Grounds`}
      </div>

      {/* TOP ALERT: Egg Ready to Hatch! */}
      {readySlot && (
        <div
          id="hatch-ready-alert"
          className="top-alert-banner hatch-alert"
          onClick={() => {
            if (area !== 'lab') {
              enterHatcheryLab(readySlot.index)
            } else {
              const pos = LAB_POD_POSITIONS[readySlot.index]
              playerRef.current.targetX = pos.x
              playerRef.current.targetY = pos.y + 42
            }
          }}
        >
          🥚🔔 <strong>EGG READY TO HATCH!</strong> Go to Hatchery Lab Pod #{readySlot.index + 1}!
        </div>
      )}

      {/* VIP Arrival Banner */}
      {vipBanner && !readySlot && (
        <div className="top-alert-banner vip-alert" id="vip-arrival-banner">
          {vipBanner}
        </div>
      )}

      {/* Egg Catch Result Overlay */}
      {catchBanner && (
        <div
          id="egg-catch-result"
          className={`catch-result-toast ${catchBanner.success ? 'success' : 'fail'}`}
        >
          {catchBanner.success ? '🎉 ' : '💨 '}
          {catchBanner.text}
        </div>
      )}

      {/* Exhibit Sign Popup with Live Hunger Meter */}
      {area === 'park' && signInfo && nearbyPlotConfig && (
        <div className="exhibit-sign-popup" id="exhibit-sign-card">
          <div className="sign-header-row">
            <span className="sign-wood-tag">
              🪧 {nearbyPlotConfig.name.toUpperCase()}
            </span>
            <span className="sign-stars" style={{ color: signInfo.color }}>
              {'★'.repeat(signInfo.stars)} {signInfo.rarityLabel}
            </span>
          </div>
          <div className="sign-dino-name">
            {signInfo.name}{' '}
            <span className="sign-diet-pill">
              {signInfo.diet === 'herbivore' ? '🌿 Herbivore' : '🥩 Carnivore'}
            </span>
          </div>
          <div className="sign-hunger-row" id="exhibit-hunger-readout">
            <span className="hunger-label">
              {avgHunger >= HUNGER_FULL_THRESHOLD
                ? '😋 Full (100%)'
                : avgHunger < 35
                  ? `🍽️ Hungry! (${avgHunger}%)`
                  : `🍽️ Hunger (${avgHunger}%)`}
            </span>
            <div className="hunger-bar-track">
              <div
                className="hunger-bar-fill"
                style={{
                  width: `${Math.min(100, Math.max(4, avgHunger))}%`,
                  backgroundColor:
                    avgHunger >= 70 ? '#22c55e' : avgHunger >= 35 ? '#f59e0b' : '#ef4444',
                }}
              />
            </div>
          </div>
          <p className="sign-dino-fact">{signInfo.fact}</p>
        </div>
      )}

      {/* Bottom Controls Overlay */}
      <div className="world-bottom-hud">
        <VirtualJoystick
          onMove={(dx, dy) => {
            joystickVecRef.current = { dx, dy }
          }}
        />

        <div className="action-cluster-right">
          {/* Park: Enter Hatchery Lab when standing at Lab Building doors */}
          {area === 'park' && nearLabDoor && (
            <button
              id="btn-enter-lab-door"
              type="button"
              className="world-action-btn primary pulse"
              onClick={() => enterHatcheryLab()}
            >
              🧪 Enter Hatchery Lab
            </button>
          )}

          {/* Park: Buy Locked Exhibit Pit directly when walking up to it! */}
          {area === 'park' && nearbyPlotConfig && !nearbyPitUnlocked && (
            <button
              id="btn-buy-pit-world"
              type="button"
              className="world-action-btn gold"
              disabled={save.money < nearbyPlotConfig.buyCost}
              onClick={() =>
                onBuyExhibitPitQuick(nearbyPlotConfig.index, nearbyPlotConfig.buyCost)
              }
            >
              🔓 Buy {nearbyPlotConfig.name} (${nearbyPlotConfig.buyCost})
            </button>
          )}

          {/* Park: Exhibit Feeding Buttons (Disabled when dinos are FULL!) */}
          {area === 'park' && nearbyPitDinos.length > 0 && (
            <div className="feed-btn-pair">
              {nearbyPitCanFeed ? (
                <>
                  <button
                    id="btn-feed-veggie"
                    type="button"
                    className="world-action-btn veggie"
                    onClick={() => handleFeedNearbyPit('veggie')}
                  >
                    🌿 Toss Veggies
                  </button>
                  <button
                    id="btn-feed-meat"
                    type="button"
                    className="world-action-btn meat"
                    onClick={() => handleFeedNearbyPit('meat')}
                  >
                    🥩 Toss Meat
                  </button>
                </>
              ) : (
                <button
                  id="btn-feed-full"
                  type="button"
                  className="world-action-btn"
                  disabled
                >
                  ✓ Dinos Are Full!
                </button>
              )}
            </div>
          )}

          {/* Hatchery Lab: Incubator Pod Contextual Actions */}
          {area === 'lab' && nearbyIncubator && (
            <>
              {!nearbyIncubator.unlocked && (
                <button
                  id="btn-buy-incubator-world"
                  type="button"
                  className="world-action-btn gold"
                  disabled={save.money < nearbyIncubator.buyCost}
                  onClick={() =>
                    onBuyIncubatorQuick(nearbyIncubator.index, nearbyIncubator.buyCost)
                  }
                >
                  🔓 Buy Lab Pod #{nearbyIncubator.index + 1} (${nearbyIncubator.buyCost})
                </button>
              )}
              {nearbyIncubator.unlocked && !nearbyIncubator.egg && save.eggInventory.length > 0 && (
                <button
                  id="btn-place-egg"
                  type="button"
                  className="world-action-btn primary"
                  onClick={() => {
                    soundEngine.playTap()
                    onPlaceEggInIncubator(nearbyIncubator.index)
                  }}
                >
                  🥚 Put Egg in Pod #{nearbyIncubator.index + 1}
                </button>
              )}
              {nearbyIncubator.unlocked && nearbyIncubator.egg && nearbyIncubator.ready && (
                <button
                  id="btn-hatch-now"
                  type="button"
                  className="world-action-btn gold pulse"
                  onClick={() => onTriggerHatchCutscene(nearbyIncubator.index)}
                >
                  🎡 Hatch Ready Egg!
                </button>
              )}
            </>
          )}

          {/* Wild Egg Area: Swing Net */}
          {area === 'egg_area' && nearbyWildEggIdx !== null && !isCatching && (
            <button
              id="btn-swing-net"
              type="button"
              className="world-action-btn gold pulse"
              onClick={swingNetAtNearbyEgg}
            >
              🕸️ Swing Net! ({activeCatchChance ?? 50}% Chance)
            </button>
          )}

          {/* Travel Buttons Row */}
          <div className="travel-btn-row">
            {area !== 'lab' && (
              <button
                id="btn-go-lab"
                type="button"
                className={`world-travel-btn lab ${readySlot ? 'pulse' : ''}`}
                onClick={() => enterHatcheryLab(readySlot?.index)}
              >
                🧪 Hatchery Lab{readySlot ? '!' : ''}
              </button>
            )}

            {area === 'park' ? (
              <button
                id="btn-go-egg-area"
                type="button"
                className={`world-travel-btn ${eggSlotsFull ? 'locked' : ''}`}
                disabled={eggSlotsFull}
                onClick={enterEggArea}
                title={
                  eggSlotsFull
                    ? `All ${save.maxEggSlots} egg slots are full! Place eggs in your Hatchery Lab first.`
                    : 'Travel to a newly randomized Wild Egg Area!'
                }
              >
                {eggSlotsFull
                  ? `🔒 Bag Full (${save.eggInventory.length}/${save.maxEggSlots})`
                  : '🌿 Go to Egg Area'}
              </button>
            ) : (
              <button
                id="btn-back-to-park"
                type="button"
                className="world-travel-btn back"
                onClick={returnToPark}
              >
                🏡 Back to Zoo
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function drawParkWorld(
  ctx: CanvasRenderingContext2D,
  nowMs: number,
  save: GameSaveState,
  player: { x: number; y: number; facing: 1 | -1; walkPhase: number },
  visitors: VisitorEntity[],
  droppedCash: DroppedCash[],
  nearbyPitIdx: number | null,
  nearLabDoor: boolean,
): void {
  // Base Zoo Border
  fillRoundedBlock(ctx, 18, 18, PARK_W - 36, PARK_H - 36, 40, '#2d6a4f', {
    stroke: '#0b1911',
    lineWidth: 6,
  })

  // WEST WING: HERBIVORE VALLEY (Lush Emerald Meadow)
  fillRoundedBlock(ctx, 42, 195, 795, 890, 34, '#40916c', {
    stroke: '#1b4332',
    lineWidth: 4,
  })
  fillRoundedBlock(ctx, 275, 212, 330, 34, 14, '#065f46', {
    stroke: '#6ee7b7',
    lineWidth: 2.5,
  })
  ctx.fillStyle = '#ecfdf5'
  ctx.font = '900 14px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🌿 WEST WING — HERBIVORE VALLEY', 440, 234)

  // EAST WING: CARNIVORE CANYON (Warm Terracotta Savanna)
  fillRoundedBlock(ctx, 1003, 195, 795, 890, 34, '#b45309', {
    stroke: '#78350f',
    lineWidth: 4,
  })
  fillRoundedBlock(ctx, 1235, 212, 330, 34, 14, '#7f1d1d', {
    stroke: '#fca5a5',
    lineWidth: 2.5,
  })
  ctx.fillStyle = '#fef2f2'
  ctx.font = '900 14px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🥩 EAST WING — CARNIVORE CANYON', 1400, 234)

  // Grand Stone Pathways & Central Boulevard
  fillRoundedBlock(ctx, 838, 170, 164, PARK_H - 196, 26, '#f5f5f4')
  // West Wing Walkways
  fillRoundedBlock(ctx, 392, 265, 118, 695, 22, '#e7e5e4')
  fillRoundedBlock(ctx, 410, 920, 445, 72, 22, '#e7e5e4')
  // East Wing Walkways
  fillRoundedBlock(ctx, 1330, 265, 118, 695, 22, '#fde68a')
  fillRoundedBlock(ctx, 985, 920, 445, 72, 22, '#fde68a')

  // HATCHERY LAB BUILDING ENTRANCE at Top-Center!
  fillRoundedBlock(ctx, 735, 42, 370, 128, 24, '#e2e8f0', {
    bevelTop: '#ffffff',
    bevelBottom: '#94a3b8',
    stroke: nearLabDoor ? '#38bdf8' : '#334155',
    lineWidth: nearLabDoor ? 4.5 : 3,
  })
  // Lab Roof Dome & Windows
  fillRoundedBlock(ctx, 760, 56, 320, 32, 12, '#0284c7', { bevelTop: '#38bdf8' })
  ctx.fillStyle = '#ffffff'
  ctx.font = '900 14px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🧪 DINO HATCHERY LAB 🥚', 920, 77)
  // Glass Lab Sliding Doors
  fillRoundedBlock(ctx, 872, 102, 96, 66, 12, '#bae6fd', {
    stroke: '#0284c7',
    lineWidth: 3,
  })
  ctx.fillStyle = '#0369a1'
  ctx.font = '800 11px system-ui, sans-serif'
  ctx.fillText('ENTER LAB', 920, 140)

  // Central Wayfinding Signpost
  fillRoundedBlock(ctx, 856, 210, 128, 30, 10, '#fef3c7', { stroke: '#92400e', lineWidth: 2 })
  ctx.fillStyle = '#78350f'
  ctx.font = '800 11px system-ui, sans-serif'
  ctx.fillText('← 🌿 Herbs | Carns 🥩 →', 920, 229)

  // Decorative Trees (West) & Canyon Boulders (East)
  const westTrees = [
    [76, 240],
    [76, 620],
    [76, 1020],
    [660, 1035],
    [665, 115],
  ]
  for (const [tx, ty] of westTrees) {
    fillRoundedBlock(ctx, tx - 8, ty - 6, 16, 22, 6, '#78350f')
    fillRoundedBlock(ctx, tx - 24, ty - 38, 48, 36, 16, '#22c55e', {
      bevelTop: 'rgba(255,255,255,0.25)',
      bevelBottom: 'rgba(0,0,0,0.18)',
    })
  }
  const eastRocks = [
    [1760, 255],
    [1760, 635],
    [1760, 1025],
    [1180, 1035],
    [1175, 125],
  ]
  for (const [rx, ry] of eastRocks) {
    fillRoundedBlock(ctx, rx - 24, ry - 18, 48, 32, 13, '#9a3412', {
      bevelTop: '#ea580c',
      bevelBottom: '#431407',
    })
  }

  // Park Welcome Arch at South Entrance
  fillRoundedBlock(ctx, 825, PARK_H - 48, 190, 28, 12, '#92400e', { bevelTop: '#b45309' })
  ctx.fillStyle = '#fef3c7'
  ctx.font = '800 12px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🦕 DINO ZOO ENTRANCE 🎟️', 920, PARK_H - 30)

  // Draw all 12 Exhibit Pits (Unlocked Pits OR Purchasable For-Sale Plots!)
  for (const pit of PIT_LAYOUTS) {
    const plotCfg = EXHIBIT_PLOTS[pit.index]
    const unlocked = save.unlockedPits.includes(pit.index)
    const isNear = nearbyPitIdx === pit.index
    const isHerb = pit.section === 'herbivore'

    if (!unlocked) {
      // Locked "For Sale" Exhibit Plot
      fillRoundedBlock(ctx, pit.x, pit.y, pit.w, pit.h, 22, 'rgba(15, 23, 42, 0.25)', {
        stroke: isNear ? '#fde047' : 'rgba(255,255,255,0.4)',
        lineWidth: isNear ? 4 : 2.5,
      })
      fillRoundedBlock(ctx, pit.x + 42, pit.y + 44, pit.w - 84, 66, 16, '#fef3c7', {
        stroke: '#b45309',
        lineWidth: 2.5,
      })
      ctx.fillStyle = '#78350f'
      ctx.font = '900 13px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`🔒 ${plotCfg.name}`, pit.x + pit.w / 2, pit.y + 72)
      ctx.fillStyle = '#047857'
      ctx.font = '900 14px system-ui, sans-serif'
      ctx.fillText(`Buy for $${plotCfg.buyCost}`, pit.x + pit.w / 2, pit.y + 94)
      continue
    }

    const pitDinos = save.dinos.filter((d) => d.pitIndex === pit.index)

    // Outer Fence Rim
    fillRoundedBlock(
      ctx,
      pit.x - 6,
      pit.y - 6,
      pit.w + 12,
      pit.h + 12,
      24,
      isHerb ? '#78350f' : '#334155',
    )
    // Sunken Earth Cliff Wall
    fillRoundedBlock(ctx, pit.x, pit.y, pit.w, pit.h, 20, isHerb ? '#92400e' : '#7c2d12')
    // Recessed Pit Floor
    fillRoundedBlock(
      ctx,
      pit.x + 8,
      pit.y + 18,
      pit.w - 16,
      pit.h - 24,
      15,
      isHerb ? '#65a30d' : '#d97706',
    )

    // Watering Pond inside Pit
    fillRoundedBlock(ctx, pit.x + pit.w - 64, pit.y + pit.h - 42, 44, 24, 10, '#38bdf8', {
      bevelTop: 'rgba(255,255,255,0.35)',
    })

    // Dinosaurs roaming inside the pit + live Hunger Bar!
    pitDinos.forEach((dino, idx) => {
      const phase = nowMs * 0.0015 + idx * 2.1 + pit.index
      const roamX =
        pit.x +
        58 +
        ((idx + 0.5) * (pit.w - 115)) / Math.max(1, pitDinos.length) +
        Math.sin(phase) * 20
      const roamY = pit.y + 70 + (idx % 2) * 28 + Math.cos(phase * 1.3) * 10
      const facing: 1 | -1 = Math.cos(phase) >= 0 ? 1 : -1
      const isHappy = dino.happyUntilMs > Date.now()
      const rOpts = getRenderOptionsForDino(dino.speciesId, dino.customConfig)

      drawBlockyDino(ctx, roamX, roamY, {
        ...rOpts,
        scale: (rOpts.scale ?? 1) * 0.9,
        facing,
        walkPhase: nowMs * 0.006 + idx,
        happyBounce: isHappy ? Math.abs(Math.sin(nowMs * 0.01)) * 6 : 0,
      })

      // Mini Hunger Bar above each dinosaur!
      const barW = 34
      const barX = roamX - barW / 2
      const barY = roamY - 40
      const hPct = Math.max(0, Math.min(1, dino.hunger / 100))
      fillRoundedBlock(ctx, barX, barY, barW, 6, 3, 'rgba(15,23,42,0.7)')
      fillRoundedBlock(
        ctx,
        barX + 1,
        barY + 1,
        Math.max(3, (barW - 2) * hPct),
        4,
        2,
        hPct >= 0.7 ? '#4ade80' : hPct >= 0.35 ? '#fbbf24' : '#ef4444',
      )

      if (dino.hunger < 38) {
        const diet = getDinoDiet(dino)
        const bob = Math.sin(nowMs * 0.008) * 2.5
        ctx.font = '700 13px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(diet === 'carnivore' ? '🥩' : '🌿', roamX, barY - 4 + bob)
      } else if (isHappy) {
        ctx.fillStyle = '#f43f5e'
        ctx.font = '700 13px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('♥', roamX, barY - 4)
      }
    })

    if (pitDinos.length === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.65)'
      ctx.font = '800 12px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`Open ${plotCfg.name}`, pit.x + pit.w / 2, pit.y + pit.h / 2 + 8)
    }

    // Rounded Fence Posts & Rails
    const postColor = isHerb ? '#d97706' : '#64748b'
    const railColor = isHerb ? '#fbbf24' : '#cbd5e1'
    for (let px = pit.x + 6; px <= pit.x + pit.w - 14; px += 46) {
      fillRoundedBlock(ctx, px, pit.y - 10, 10, 16, 4, postColor, { stroke: '#1e293b', lineWidth: 1.4 })
      fillRoundedBlock(ctx, px, pit.y + pit.h - 8, 10, 16, 4, postColor, {
        stroke: '#1e293b',
        lineWidth: 1.4,
      })
    }
    fillRoundedBlock(ctx, pit.x + 4, pit.y - 5, pit.w - 8, 5, 2.5, railColor)
    fillRoundedBlock(ctx, pit.x + 4, pit.y + pit.h - 2, pit.w - 8, 5, 2.5, railColor)

    // Exhibit Signpost
    fillRoundedBlock(ctx, pit.signX - 3, pit.signY - 4, 6, 18, 3, '#78350f')
    fillRoundedBlock(ctx, pit.signX - 16, pit.signY - 22, 32, 20, 6, '#fef3c7', {
      stroke: isNear && pitDinos.length > 0 ? '#f59e0b' : '#92400e',
      lineWidth: isNear && pitDinos.length > 0 ? 3 : 2,
    })
    ctx.fillStyle = '#78350f'
    ctx.font = '800 10px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(pitDinos.length > 0 ? 'INFO' : isHerb ? '🌿' : '🥩', pit.signX, pit.signY - 9)
  }

  // Dropped VIP Cash Bills
  for (const bill of droppedCash) {
    const bob = Math.sin(nowMs * 0.008 + bill.x) * 2.5
    fillRoundedBlock(ctx, bill.x - 12, bill.y - 7 + bob, 24, 14, 5, '#22c55e', {
      stroke: '#fef08a',
      lineWidth: 2,
    })
    ctx.fillStyle = '#ffffff'
    ctx.font = '900 10px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('$', bill.x, bill.y + 3.5 + bob)
  }

  // Depth-sort Player & Visitors
  const drawables: { y: number; draw: () => void }[] = [
    {
      y: player.y,
      draw: () =>
        drawBlockyHuman(ctx, player.x, player.y, {
          gender: save.playerGender,
          skinTone: save.skinTone,
          hairColor: save.hairColor,
          hatId: save.equippedHat,
          outfitId: save.equippedOutfit,
          accessoryId: save.equippedAccessory,
          facing: player.facing,
          walkPhase: player.walkPhase,
          scale: 1.08,
        }),
    },
    ...visitors.map((v) => ({
      y: v.y,
      draw: () =>
        drawBlockyHuman(ctx, v.x, v.y, {
          gender: v.gender,
          shirtColor: v.shirtColor,
          hairColor: v.hairColor,
          facing: v.facing,
          walkPhase: v.walkPhase,
          hasFoodContainer: v.hasFoodContainer,
          isVip: v.isVip,
          scale: v.isVip ? 1.12 : 0.98,
        }),
    })),
  ]

  drawables.sort((a, b) => a.y - b.y)
  for (const item of drawables) {
    item.draw()
  }
}

function drawHatcheryLabWorld(
  ctx: CanvasRenderingContext2D,
  nowMs: number,
  save: GameSaveState,
  player: { x: number; y: number; facing: 1 | -1; walkPhase: number },
  nearbyIncubatorIdx: number | null,
): void {
  // Clean Rounded Science Lab Shell
  fillRoundedBlock(ctx, 24, 24, LAB_W - 48, LAB_H - 48, 36, '#e2e8f0', {
    stroke: '#334155',
    lineWidth: 6,
  })
  // Interior Tiled Floor
  fillRoundedBlock(ctx, 56, 118, LAB_W - 112, LAB_H - 164, 24, '#f8fafc')

  // Subtle rounded lab floor tiles
  ctx.fillStyle = '#e0f2fe'
  for (let gx = 80; gx < LAB_W - 100; gx += 76) {
    for (let gy = 140; gy < LAB_H - 80; gy += 76) {
      if (((gx + gy) / 76) % 2 < 1) {
        fillRoundedBlock(ctx, gx, gy, 62, 62, 12, 'rgba(186, 230, 253, 0.28)')
      }
    }
  }

  // Back Lab Wall Console & Glowing DNA Screens
  fillRoundedBlock(ctx, 56, 42, LAB_W - 112, 86, 18, '#1e293b', {
    bevelBottom: '#0f172a',
  })
  // Left & Right Glowing Amber DNA Cylinders
  const pulse = 0.78 + Math.sin(nowMs * 0.004) * 0.22
  for (const cx of [140, 880]) {
    fillRoundedBlock(ctx, cx - 26, 52, 52, 68, 16, `rgba(251, 191, 36, ${pulse})`, {
      stroke: '#38bdf8',
      lineWidth: 3,
    })
    ctx.fillStyle = '#78350f'
    ctx.font = '900 18px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('🧬', cx, 92)
  }
  // Center Lab Digital Screen
  fillRoundedBlock(ctx, 315, 54, 390, 56, 14, '#0f172a', { stroke: '#38bdf8', lineWidth: 2.5 })
  ctx.fillStyle = '#38bdf8'
  ctx.font = '900 15px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🧪 DINO GENETICS & INCUBATOR LAB', LAB_W / 2, 79)
  ctx.fillStyle = '#94a3b8'
  ctx.font = '700 11px system-ui, sans-serif'
  ctx.fillText('Walk up to a glowing pod to place or hatch your speckled eggs!', LAB_W / 2, 98)

  // Side Science Workbenches with Colorful Beakers
  for (const wx of [84, 886]) {
    fillRoundedBlock(ctx, wx - 16, 255, 50, 175, 14, '#cbd5e1', { stroke: '#64748b', lineWidth: 2 })
    fillRoundedBlock(ctx, wx - 4, 280, 20, 24, 7, '#34d399')
    fillRoundedBlock(ctx, wx - 4, 326, 20, 24, 7, '#f472b6')
    fillRoundedBlock(ctx, wx - 4, 372, 20, 24, 7, '#fbbf24')
  }

  // Exit Mat at bottom
  fillRoundedBlock(ctx, LAB_W / 2 - 90, LAB_H - 70, 180, 28, 12, '#10b981', {
    stroke: '#047857',
    lineWidth: 2,
  })
  ctx.fillStyle = '#ffffff'
  ctx.font = '900 11px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🏡 EXIT TO DINO ZOO', LAB_W / 2, LAB_H - 52)

  // Draw all 6 High-Tech Lab Incubator Pods
  for (const pos of LAB_POD_POSITIONS) {
    const slot = save.incubators[pos.index]
    const isNear = nearbyIncubatorIdx === pos.index
    const x = pos.x
    const y = pos.y

    // Metallic Floor Pad
    fillRoundedBlock(ctx, x - 58, y - 34, 116, 90, 20, '#cbd5e1', {
      stroke: isNear ? '#0284c7' : '#94a3b8',
      lineWidth: isNear ? 3.5 : 2,
    })

    if (!slot.unlocked) {
      fillRoundedBlock(ctx, x - 44, y - 16, 88, 56, 16, '#e2e8f0', {
        stroke: isNear ? '#f59e0b' : '#94a3b8',
        lineWidth: 2.5,
      })
      ctx.fillStyle = '#475569'
      ctx.font = '800 12px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`Pod #${slot.index + 1}`, x, y + 6)
      ctx.fillStyle = '#b45309'
      ctx.font = '900 12px system-ui, sans-serif'
      ctx.fillText(`🔒 $${slot.buyCost}`, x, y + 24)
      continue
    }

    // Pod Pedestal + Warm Glass Incubator Chamber
    fillRoundedBlock(ctx, x - 44, y + 16, 88, 30, 12, '#1e293b', { bevelTop: '#475569' })
    fillRoundedBlock(
      ctx,
      x - 36,
      y - 26,
      72,
      48,
      22,
      slot.ready ? 'rgba(253, 224, 71, 0.45)' : 'rgba(125, 211, 252, 0.42)',
      {
        stroke: slot.ready ? '#f59e0b' : '#0284c7',
        lineWidth: 3,
      },
    )

    if (slot.egg) {
      const wobble = slot.ready ? Math.sin(nowMs * 0.015) * 0.18 : Math.sin(nowMs * 0.004) * 0.04
      drawSpeckledEgg(ctx, x, y - 2, 15, 19, slot.egg.specks, { wobbleRad: wobble })

      if (slot.ready) {
        const bounce = Math.sin(nowMs * 0.008) * 3.5
        fillRoundedBlock(ctx, x - 36, y - 54 + bounce, 72, 22, 8, '#f59e0b', {
          stroke: '#78350f',
          lineWidth: 2,
        })
        ctx.fillStyle = '#451a03'
        ctx.font = '900 11px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('READY!', x, y - 40 + bounce)
      } else if (slot.startedAtMs) {
        const elapsed = Date.now() - slot.startedAtMs
        const pct = Math.min(1, Math.max(0, elapsed / slot.durationMs))
        const secsLeft = Math.max(1, Math.ceil((slot.durationMs - elapsed) / 1000))
        fillRoundedBlock(ctx, x - 32, y + 26, 64, 8, 4, '#0f172a')
        fillRoundedBlock(ctx, x - 31, y + 27, Math.max(6, 62 * pct), 6, 3, '#38bdf8')
        ctx.fillStyle = '#0369a1'
        ctx.font = '800 11px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(`${secsLeft}s`, x, y - 34)
      }
    } else {
      ctx.fillStyle = '#475569'
      ctx.font = '800 10px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`POD #${slot.index + 1}`, x, y + 4)
    }
  }

  // Draw Zookeeper inside Lab!
  drawBlockyHuman(ctx, player.x, player.y, {
    gender: save.playerGender,
    skinTone: save.skinTone,
    hairColor: save.hairColor,
    hatId: save.equippedHat,
    outfitId: save.equippedOutfit,
    accessoryId: save.equippedAccessory,
    facing: player.facing,
    walkPhase: player.walkPhase,
    scale: 1.12,
  })
}

function drawEggAreaWorld(
  ctx: CanvasRenderingContext2D,
  nowMs: number,
  save: GameSaveState,
  player: { x: number; y: number; facing: 1 | -1; walkPhase: number },
  wildArea: RandomizedEggArea,
  catchSeq: CatchSequenceState | null,
  nearbyWildEggIdx: number | null,
): void {
  const { biome, eggs, props } = wildArea

  // Procedurally themed Wild Clearing
  fillRoundedBlock(ctx, 20, 20, EGG_AREA_W - 40, EGG_AREA_H - 40, 38, biome.outerColor, {
    stroke: biome.borderColor,
    lineWidth: 6,
  })
  fillRoundedBlock(ctx, 68, 68, EGG_AREA_W - 136, EGG_AREA_H - 136, 32, biome.innerColor)

  // Draw Randomized Props (puddles, ferns, mossy boulders, trees)
  for (const prop of props) {
    if (prop.kind === 'puddle') {
      fillRoundedBlock(ctx, prop.x - 28 * prop.scale, prop.y - 14 * prop.scale, 56 * prop.scale, 28 * prop.scale, 12, '#38bdf8', {
        bevelTop: 'rgba(255,255,255,0.35)',
      })
    } else if (prop.kind === 'fern') {
      fillRoundedBlock(ctx, prop.x - 18 * prop.scale, prop.y - 10 * prop.scale, 36 * prop.scale, 20 * prop.scale, 9, '#15803d')
      fillRoundedBlock(ctx, prop.x - 10 * prop.scale, prop.y - 14 * prop.scale, 20 * prop.scale, 14 * prop.scale, 7, '#4ade80')
    } else if (prop.kind === 'rock') {
      fillRoundedBlock(ctx, prop.x - 18 * prop.scale, prop.y - 11 * prop.scale, 36 * prop.scale, 22 * prop.scale, 9, '#64748b', {
        bevelTop: '#94a3b8',
      })
      fillRoundedBlock(ctx, prop.x - 10 * prop.scale, prop.y - 13 * prop.scale, 18 * prop.scale, 7 * prop.scale, 3.5, '#22c55e')
    } else {
      fillRoundedBlock(ctx, prop.x - 7, prop.y - 4, 14, 20, 5, '#78350f')
      fillRoundedBlock(ctx, prop.x - 22 * prop.scale, prop.y - 34 * prop.scale, 44 * prop.scale, 32 * prop.scale, 14, biome.treeColor, {
        bevelTop: 'rgba(255,255,255,0.24)',
        bevelBottom: 'rgba(0,0,0,0.18)',
      })
    }
  }

  ctx.fillStyle = '#ecfdf5'
  ctx.font = '800 14px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(`🌿 ${biome.name.toUpperCase()} — Randomized Wild Eggs!`, EGG_AREA_W / 2, 50)

  const netTier = NET_TIERS.find((n) => n.level === save.netLevel) ?? NET_TIERS[0]

  // Draw Randomly Scattered Nests & Speckled Eggs
  for (const node of eggs) {
    const isShakingThis = catchSeq?.eggNode.spotIndex === node.spotIndex
    const isNear = nearbyWildEggIdx === node.spotIndex

    fillRoundedBlock(ctx, node.x - 28, node.y + 4, 56, 22, 11, '#ca8a04', {
      bevelTop: '#eab308',
      stroke: isNear ? '#fef08a' : '#854d0e',
      lineWidth: isNear ? 3 : 2,
    })

    const shakeRad = isShakingThis
      ? Math.sin(nowMs * 0.045) * 0.32
      : isNear
        ? Math.sin(nowMs * 0.008) * 0.08
        : 0

    drawSpeckledEgg(ctx, node.x, node.y - 6, 18, 23, node.egg.specks, {
      wobbleRad: shakeRad,
      netOverlay: isShakingThis
        ? { rimColor: netTier.rimColor, meshColor: netTier.meshColor }
        : undefined,
    })

    if (isShakingThis && catchSeq) {
      fillRoundedBlock(ctx, node.x - 54, node.y - 54, 108, 22, 9, '#0f172a', {
        stroke: '#fbbf24',
        lineWidth: 2,
      })
      ctx.fillStyle = '#fef08a'
      ctx.font = '800 11px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`Catch: ${catchSeq.chancePct}%...`, node.x, node.y - 40)
    }
  }

  // Zookeeper holding Upgradeable Net!
  const swingProgress = catchSeq ? Math.min(1, (nowMs - catchSeq.startedMs) / 220) : 0
  drawBlockyHuman(ctx, player.x, player.y, {
    gender: save.playerGender,
    skinTone: save.skinTone,
    hairColor: save.hairColor,
    hatId: save.equippedHat,
    outfitId: save.equippedOutfit,
    accessoryId: save.equippedAccessory,
    facing: player.facing,
    walkPhase: player.walkPhase,
    scale: 1.12,
    netLevel: save.netLevel,
    netSwingProgress: swingProgress,
  })
}
