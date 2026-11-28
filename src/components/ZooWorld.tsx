import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  drawBlockyDino,
  drawBlockyHuman,
  drawExhibitDecoration,
  drawSpeckledEgg,
  fillRoundedBlock,
  getRenderOptionsForDino,
} from '../canvas/blockyRenderer'
import {
  CUSTOM_SHOWCASE_PIT_INDEX,
  DINO_BY_ID,
  EXHIBIT_PLOTS,
  HUNGER_FULL_THRESHOLD,
  MAX_DINOS_PER_PIT,
  NET_TIERS,
  RARITY_META,
  VISITOR_CHECK_INTERVAL_SECONDS,
} from '../data/dinos'
import {
  canDinoEatFood,
  canEnterEggArea,
  canFeedPit,
  generateRandomizedEggArea,
  generateWildEgg,
  getActiveAwakeDinos,
  getCatchChancePct,
  getDinoDiet,
  getDinoSellPrice,
  getDinoTicketValue,
  getVisitorSpawnChancePct,
  getVisitorWaveSize,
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
  onTriggerHatchCutscene: (slotIndex: number) => void
  onEggCaught: (egg: SpeckledEgg) => void
  onSellDinoFromPit: (pitIndex: number) => void
  onOpenDinoWardrobe: (dinoKey: string) => void
  onOpenPitDecor: (pitIndex: number, label: string) => void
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
  section: 'herbivore' | 'carnivore' | 'custom'
  x: number
  y: number
  w: number
  h: number
  signX: number
  signY: number
  viewX: number
  viewY: number
}

const PARK_W = 1920
const PARK_H = 1660
const LAB_W = 1020
const LAB_H = 680
const EGG_AREA_W = 1060
const EGG_AREA_H = 720

const LAB_POD_POSITIONS = [
  { index: 0, x: 310, y: 245 },
  { index: 1, x: 510, y: 245 },
  { index: 2, x: 710, y: 245 },
  { index: 3, x: 310, y: 445 },
  { index: 4, x: 510, y: 445 },
  { index: 5, x: 710, y: 445 },
]

const ROW_YS = [265, 510, 755, 1000, 1245]

const PIT_LAYOUTS: PitLayout[] = [
  // WEST WING Inner Column (0..4)
  ...ROW_YS.map((y, r) => ({
    index: r,
    section: 'herbivore' as const,
    x: 545,
    y,
    w: 260,
    h: 155,
    signX: 830,
    signY: y + 95,
    viewX: 865,
    viewY: y + 78,
  })),
  // WEST WING Outer Column (5..9)
  ...ROW_YS.map((y, r) => ({
    index: 5 + r,
    section: 'herbivore' as const,
    x: 125,
    y,
    w: 260,
    h: 155,
    signX: 410,
    signY: y + 95,
    viewX: 445,
    viewY: y + 78,
  })),
  // EAST WING Inner Column (10..14)
  ...ROW_YS.map((y, r) => ({
    index: 10 + r,
    section: 'carnivore' as const,
    x: 1115,
    y,
    w: 260,
    h: 155,
    signX: 1090,
    signY: y + 95,
    viewX: 1055,
    viewY: y + 78,
  })),
  // EAST WING Outer Column (15..19)
  ...ROW_YS.map((y, r) => ({
    index: 15 + r,
    section: 'carnivore' as const,
    x: 1535,
    y,
    w: 260,
    h: 155,
    signX: 1510,
    signY: y + 95,
    viewX: 1475,
    viewY: y + 78,
  })),
  // NORTH PLAZA: Custom Dino Showcase (index 20)
  {
    index: CUSTOM_SHOWCASE_PIT_INDEX,
    section: 'custom' as const,
    x: 830,
    y: 66,
    w: 260,
    h: 132,
    signX: 960,
    signY: 222,
    viewX: 960,
    viewY: 252,
  },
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
  onTriggerHatchCutscene,
  onEggCaught,
  onSellDinoFromPit,
  onOpenDinoWardrobe,
  onOpenPitDecor,
  onEarnMoneyAndXp,
  onFeedPitResult,
}) => {
  const [area, setArea] = useState<'park' | 'lab' | 'egg_area'>('park')
  const [nearbyIncubatorIdx, setNearbyIncubatorIdx] = useState<number | null>(null)
  const [nearbyPitIdx, setNearbyPitIdx] = useState<number | null>(null)
  const [nearbyWildEggIdx, setNearbyWildEggIdx] = useState<number | null>(null)
  const [catchBanner, setCatchBanner] = useState<{ text: string; success: boolean } | null>(null)
  const [vipBanner, setVipBanner] = useState<string | null>(null)
  const [activeCatchChance, setActiveCatchChance] = useState<number | null>(null)
  const [isCatching, setIsCatching] = useState<boolean>(false)
  const [confirmSellPit, setConfirmSellPit] = useState<number | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const saveRef = useRef<GameSaveState>(save)
  const areaRef = useRef<'park' | 'lab' | 'egg_area'>(area)
  const modalOpenRef = useRef<boolean>(anyModalOpen)

  // Proximity refs so the main loop NEVER resets when walking near pits/pods/eggs!
  const nearbyIncubatorIdxRef = useRef<number | null>(null)
  const nearbyPitIdxRef = useRef<number | null>(null)
  const nearbyWildEggIdxRef = useRef<number | null>(null)

  // Persistent 10-second visitor probability check timer (never resets while doing things!)
  const visitorCheckAccumRef = useRef<number>(0)
  const pendingWaveSpawnsRef = useRef<number>(0)
  const pendingSpawnDelayRef = useRef<number>(0)

  const playerRef = useRef({
    x: 960,
    y: 345,
    facing: 1 as 1 | -1,
    walkPhase: 0,
    targetX: null as number | null,
    targetY: null as number | null,
  })
  const joystickVecRef = useRef({ dx: 0, dy: 0 })
  const keysDownRef = useRef<Set<string>>(new Set())

  const visitorsRef = useRef<VisitorEntity[]>([])
  const droppedCashRef = useRef<DroppedCash[]>([])
  const floatTextsRef = useRef<FloatingText[]>([])
  const foodArcsRef = useRef<TossedFoodArc[]>([])
  const wildAreaRef = useRef<RandomizedEggArea>(
    generateRandomizedEggArea(EGG_AREA_W, EGG_AREA_H, 1),
  )
  const catchSeqRef = useRef<CatchSequenceState | null>(null)
  const hatchTriggeredCooldownRef = useRef<number>(0)
  const cameraRef = useRef({ x: 960, y: 380 })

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
    wildAreaRef.current = generateRandomizedEggArea(
      EGG_AREA_W,
      EGG_AREA_H,
      saveRef.current.level,
    )
    catchSeqRef.current = null
    floatTextsRef.current = []
    foodArcsRef.current = []
    setIsCatching(false)
    setCatchBanner(null)
    setActiveCatchChance(null)
    setConfirmSellPit(null)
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
    floatTextsRef.current = []
    foodArcsRef.current = []
    setIsCatching(false)
    setCatchBanner(null)
    setActiveCatchChance(null)
    setConfirmSellPit(null)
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
    floatTextsRef.current = []
    foodArcsRef.current = []
    setIsCatching(false)
    setCatchBanner(null)
    setActiveCatchChance(null)
    setConfirmSellPit(null)
    playerRef.current.x = 960
    playerRef.current.y = 345
    playerRef.current.targetX = null
    playerRef.current.targetY = null
    cameraRef.current = { x: 960, y: 380 }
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

      if (!canFeedPit(dinosInPit)) {
        soundEngine.playFeedWrong()
        pushFloatingText(pit.x + pit.w / 2, pit.y + 40, '😋 Dinos are already full!', '#fde047')
        return
      }

      const diet = getDinoDiet(dinosInPit[0])
      const hadFainted = dinosInPit.some((d) => d.fainted)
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
            hadFainted
              ? '💖 Feeding fainted dino...'
              : food === 'meat'
                ? '🥩 Yum! +10 XP'
                : '🌿 Crunch! +10 XP',
            hadFainted ? '#fde047' : '#4ade80',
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

  // Single persistent simulation & render loop (NEVER resets when walking near pits/pods/eggs!)
  useEffect(() => {
    let raf = 0
    let lastMs = performance.now()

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
              const speed = 280
              let nextX = playerRef.current.x + vx * speed * dt
              let nextY = playerRef.current.y + vy * speed * dt
              nextX = Math.max(48, Math.min(worldW - 48, nextX))
              nextY = Math.max(82, Math.min(worldH - 44, nextY))

              if (curArea === 'park') {
                for (const pit of PIT_LAYOUTS) {
                  if (
                    pit.index === CUSTOM_SHOWCASE_PIT_INDEX &&
                    curSave.dinos.every((d) => d.pitIndex !== CUSTOM_SHOWCASE_PIT_INDEX)
                  ) {
                    continue
                  }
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

          // 2. Persistent Visitor Check (Every 10s: 10% base + 2% per player level!)
          //    Runs continuously even while doing things; ONLY counts awake (non-fainted) dinos!
          const awakeDinos = getActiveAwakeDinos(curSave.dinos)
          const awakePitIndices = Array.from(new Set(awakeDinos.map((d) => d.pitIndex)))

          if (awakePitIndices.length > 0) {
            visitorCheckAccumRef.current += dt
            if (visitorCheckAccumRef.current >= VISITOR_CHECK_INTERVAL_SECONDS) {
              visitorCheckAccumRef.current -= VISITOR_CHECK_INTERVAL_SECONDS
              const chancePct = getVisitorSpawnChancePct(curSave.level)
              if (Math.random() * 100 < chancePct) {
                const waveSize = getVisitorWaveSize(
                  curSave.unlockedSpeciesIds.length,
                  awakePitIndices.length > 0,
                )
                pendingWaveSpawnsRef.current = Math.min(8, pendingWaveSpawnsRef.current + waveSize)
              }
            }

            // Stagger spawned guests walking in at the South Entrance
            if (pendingWaveSpawnsRef.current > 0) {
              pendingSpawnDelayRef.current -= dt
              if (pendingSpawnDelayRef.current <= 0) {
                pendingWaveSpawnsRef.current -= 1
                pendingSpawnDelayRef.current = 0.65

                const isVip = Math.random() < 0.06
                const hasFoodContainer = !isVip && Math.random() < 0.28
                const shuffled = [...awakePitIndices].sort(() => Math.random() - 0.5)
                const visitCount = Math.min(shuffled.length, 1 + Math.floor(Math.random() * 2))
                const queue = shuffled.slice(0, visitCount)

                visitorsRef.current.push({
                  id: `vis_${Date.now()}_${Math.random()}`,
                  x: 920 + Math.random() * 80,
                  y: PARK_H - 34,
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
                  dropCashTimer: 2.4,
                })

                if (isVip && curArea === 'park') {
                  soundEngine.playVipArrive()
                  setVipBanner('✨ VIP HIGH ROLLER arrived! Pick up the cash falling from their pocket!')
                  setTimeout(() => setVipBanner(null), 4500)
                }
              }
            }
          } else {
            // No awake dinos in the park -> no visitors pending
            pendingWaveSpawnsRef.current = 0
          }

          // Update active visitors (always keep walking even if you visit the Lab or Egg Area!)
          const keptVisitors: VisitorEntity[] = []
          for (const v of visitorsRef.current) {
            if (v.isVip && v.pauseTimer <= 0 && curArea === 'park') {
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

            // Skip any queued pit whose dinos all fainted!
            while (
              !v.leaving &&
              v.pitQueue.length > 0 &&
              !awakePitIndices.includes(v.pitQueue[0])
            ) {
              v.pitQueue.shift()
            }

            let goalX = 960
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
              if (v.leaving) continue
              const visitedPitIndex = v.pitQueue.shift()!
              const awakePitDinos = curSave.dinos.filter(
                (d) => d.pitIndex === visitedPitIndex && !d.fainted,
              )
              if (awakePitDinos.length > 0) {
                const baseSum = awakePitDinos.reduce(
                  (sum, d) => sum + getDinoTicketValue(d, Date.now()),
                  0,
                )
                const mult = v.isVip ? 2.8 : v.hasFoodContainer ? 1.45 : 1.0
                const earned = Math.max(3, Math.round(baseSum * mult))
                const xpGain = v.isVip ? 14 : v.hasFoodContainer ? 7 : 4

                if (curArea === 'park') soundEngine.playCoin(v.isVip)
                callbacksRef.current.onEarnMoneyAndXp(earned, xpGain, true, v.isVip)

                if (v.hasFoodContainer && canFeedPit(awakePitDinos)) {
                  const pit = PIT_LAYOUTS[visitedPitIndex]
                  const dDiet = getDinoDiet(awakePitDinos[0])
                  if (curArea === 'park') {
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
                    pushFloatingText(v.x, v.y - 42, `+$${earned} (Fed Dino!)`, '#34d399')
                  }
                  callbacksRef.current.onFeedPitResult(visitedPitIndex, true, 14)
                } else if (curArea === 'park') {
                  if (v.isVip) {
                    pushFloatingText(v.x, v.y - 54, `💎 VIP +$${earned}!`, '#fde047')
                  } else {
                    pushFloatingText(v.x, v.y - 38, `+$${earned}`, '#86efac')
                  }
                }
              }
              v.facing = PIT_LAYOUTS[visitedPitIndex].section === 'herbivore' ? -1 : 1
              v.pauseTimer = 2.6
              if (v.pitQueue.length === 0) {
                v.leaving = true
              }
              keptVisitors.push(v)
            } else {
              const vSpeed = v.isVip ? 105 : 92
              v.x += (dx / dist) * vSpeed * dt
              v.y += (dy / dist) * vSpeed * dt
              v.facing = dx >= 0 ? 1 : -1
              v.walkPhase += dt * 7.5
              keptVisitors.push(v)
            }
          }
          visitorsRef.current = keptVisitors

          // 3. Area-specific proximity checks
          if (curArea === 'park') {
            if (nearbyIncubatorIdxRef.current !== null) {
              nearbyIncubatorIdxRef.current = null
              setNearbyIncubatorIdx(null)
            }

            let foundPit: number | null = null
            let bestPitDist = 112
            for (const pit of PIT_LAYOUTS) {
              if (
                pit.index === CUSTOM_SHOWCASE_PIT_INDEX &&
                curSave.dinos.every((d) => d.pitIndex !== CUSTOM_SHOWCASE_PIT_INDEX)
              ) {
                continue
              }
              const dSign = Math.hypot(
                pit.signX - playerRef.current.x,
                pit.signY - playerRef.current.y,
              )
              const cx = Math.max(pit.x, Math.min(pit.x + pit.w, playerRef.current.x))
              const cy = Math.max(pit.y, Math.min(pit.y + pit.h, playerRef.current.y))
              const dEdge = Math.hypot(cx - playerRef.current.x, cy - playerRef.current.y)
              const dist = Math.min(dSign, dEdge)
              if (dist < bestPitDist) {
                bestPitDist = dist
                foundPit = pit.index
              }
            }
            if (nearbyPitIdxRef.current !== foundPit) {
              nearbyPitIdxRef.current = foundPit
              setConfirmSellPit(null)
              setNearbyPitIdx(foundPit)
            }

            // Pick up dropped VIP pocket cash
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
            if (nearbyPitIdxRef.current !== null) {
              nearbyPitIdxRef.current = null
              setNearbyPitIdx(null)
            }

            let foundInc: number | null = null
            let bestIncDist = 92
            for (const incPos of LAB_POD_POSITIONS) {
              const d = Math.hypot(
                incPos.x - playerRef.current.x,
                incPos.y + 24 - playerRef.current.y,
              )
              if (d < bestIncDist) {
                bestIncDist = d
                foundInc = incPos.index
              }
            }
            if (nearbyIncubatorIdxRef.current !== foundInc) {
              nearbyIncubatorIdxRef.current = foundInc
              setNearbyIncubatorIdx(foundInc)
            }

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
            // WILD EGG AREA
            if (nearbyPitIdxRef.current !== null) {
              nearbyPitIdxRef.current = null
              setNearbyPitIdx(null)
            }
            if (nearbyIncubatorIdxRef.current !== null) {
              nearbyIncubatorIdxRef.current = null
              setNearbyIncubatorIdx(null)
            }

            let closestEggIdx: number | null = null
            let bestEggDist = 104
            for (const node of wildAreaRef.current.eggs) {
              const d = Math.hypot(node.x - playerRef.current.x, node.y - playerRef.current.y)
              if (d < bestEggDist) {
                bestEggDist = d
                closestEggIdx = node.spotIndex
              }
            }
            if (nearbyWildEggIdxRef.current !== closestEggIdx) {
              nearbyWildEggIdxRef.current = closestEggIdx
              setNearbyWildEggIdx(closestEggIdx)
              if (closestEggIdx !== null && !catchSeqRef.current) {
                const node = wildAreaRef.current.eggs.find((n) => n.spotIndex === closestEggIdx)
                setActiveCatchChance(
                  node ? getCatchChancePct(node.egg.hiddenSpeciesId, curSave.netLevel) : null,
                )
              } else if (!catchSeqRef.current) {
                setActiveCatchChance(null)
              }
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
                  setCatchBanner({ text: 'You got it, congratulations!', success: true })
                  callbacksRef.current.onEggCaught(seq.eggNode.egg)
                  setTimeout(() => {
                    catchSeqRef.current = null
                    setIsCatching(false)
                    setCatchBanner(null)
                    setActiveCatchChance(null)
                    playerRef.current.x = 960
                    playerRef.current.y = 345
                    playerRef.current.targetX = null
                    playerRef.current.targetY = null
                    cameraRef.current = { x: 960, y: 380 }
                    setArea('park')
                  }, 1450)
                } else {
                  soundEngine.playCatchFail()
                  setCatchBanner({ text: "Oops! You didn't catch it!", success: false })
                  const nx = Math.round(135 + Math.random() * (EGG_AREA_W - 270))
                  const ny = Math.round(125 + Math.random() * (EGG_AREA_H - 295))
                  wildAreaRef.current = {
                    ...wildAreaRef.current,
                    eggs: wildAreaRef.current.eggs.map((n) =>
                      n.spotIndex === seq.eggNode.spotIndex
                        ? { ...n, x: nx, y: ny, egg: generateWildEgg(curSave.level) }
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

          // 4. Smooth camera follow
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

          // 5. Render World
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
              nearbyPitIdxRef.current,
            )
          } else if (curArea === 'lab') {
            drawHatcheryLabWorld(
              ctx,
              nowMs,
              curSave,
              playerRef.current,
              nearbyIncubatorIdxRef.current,
            )
          } else {
            drawEggAreaWorld(
              ctx,
              nowMs,
              curSave,
              playerRef.current,
              wildAreaRef.current,
              catchSeqRef.current,
              nearbyWildEggIdxRef.current,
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
  }, [pushFloatingText])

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

  const readySlot = useMemo(
    () => save.incubators.find((s) => s.unlocked && s.egg && s.ready) ?? null,
    [save.incubators],
  )

  const nearbyIncubator =
    area === 'lab' && nearbyIncubatorIdx !== null ? save.incubators[nearbyIncubatorIdx] : null

  const nearbyPlotConfig =
    area === 'park' && nearbyPitIdx !== null ? EXHIBIT_PLOTS[nearbyPitIdx] : null

  const nearbyPitDinos: HatchedDino[] = useMemo(() => {
    if (area !== 'park' || nearbyPitIdx === null) return []
    return save.dinos.filter((d) => d.pitIndex === nearbyPitIdx)
  }, [area, nearbyPitIdx, save.dinos])

  const nearbyPitCanFeed = useMemo(() => canFeedPit(nearbyPitDinos), [nearbyPitDinos])
  const nearbyPitHasFainted = useMemo(
    () => nearbyPitDinos.some((d) => d.fainted),
    [nearbyPitDinos],
  )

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
        dinoKey: signLeadDino.customConfig.id,
        name: signLeadDino.customConfig.name,
        fact: signLeadDino.customConfig.fact,
        diet: signLeadDino.customConfig.diet,
        rarityLabel: 'Custom Lab Star',
        stars: 5,
        color: '#f59e0b',
        sellPrice: getDinoSellPrice(signLeadDino.speciesId, signLeadDino.customConfig.ticketValue),
      }
    }
    const sp = DINO_BY_ID[signLeadDino.speciesId]
    if (!sp) return null
    return {
      dinoKey: sp.id,
      name: sp.name,
      fact: sp.fact,
      diet: sp.diet,
      rarityLabel: RARITY_META[sp.rarity].label,
      stars: sp.stars,
      color: RARITY_META[sp.rarity].color,
      sellPrice: getDinoSellPrice(sp.id),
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
          🥚🔔 <strong>EGG READY TO HATCH!</strong> Tap to go to Hatchery Lab Pod #
          {readySlot.index + 1}!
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

      {/* Exhibit Sign Popup — Shows Dino Info + Fainted/Hunger Meter OR "Sorry, we haven't found this dino yet!" */}
      {area === 'park' && nearbyPlotConfig && (
        <div className="exhibit-sign-popup" id="exhibit-sign-card">
          <div className="sign-header-row">
            <span className="sign-wood-tag">🪧 {nearbyPlotConfig.name.toUpperCase()}</span>
            {signInfo ? (
              <span className="sign-stars" style={{ color: signInfo.color }}>
                {'★'.repeat(signInfo.stars)} {signInfo.rarityLabel}
              </span>
            ) : (
              <span className="sign-stars" style={{ color: '#64748b' }}>
                0/{MAX_DINOS_PER_PIT}
              </span>
            )}
          </div>

          {signInfo ? (
            <>
              <div className="sign-dino-name">
                {signInfo.name}{' '}
                <span className="sign-diet-pill">
                  {signInfo.diet === 'herbivore' ? '🌿 Herbivore' : '🥩 Carnivore'} •{' '}
                  {nearbyPitDinos.length}/{MAX_DINOS_PER_PIT}
                </span>
              </div>
              <div className="sign-hunger-row" id="exhibit-hunger-readout">
                <span
                  className="hunger-label"
                  style={nearbyPitHasFainted ? { color: '#be123c' } : undefined}
                >
                  {nearbyPitHasFainted
                    ? `😵 FAINTED! Feed to 100% (${avgHunger}%)`
                    : avgHunger >= HUNGER_FULL_THRESHOLD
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
                      backgroundColor: nearbyPitHasFainted
                        ? '#e11d48'
                        : avgHunger >= 70
                          ? '#22c55e'
                          : avgHunger >= 35
                            ? '#f59e0b'
                            : '#ef4444',
                    }}
                  />
                </div>
              </div>
              <p className="sign-dino-fact">{signInfo.fact}</p>
            </>
          ) : (
            <p className="sign-empty-msg" id="sign-unfound-message">
              Sorry, we haven&apos;t found this dino yet!
            </p>
          )}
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
          {/* Park: Occupied Exhibit Actions (Decorate + Dress Dino + Sell + Feed) */}
          {area === 'park' && nearbyPitDinos.length > 0 && signInfo && nearbyPitIdx !== null && (
            <>
              <div className="feed-btn-pair">
                <button
                  id="btn-decorate-pit"
                  type="button"
                  className="world-action-btn veggie"
                  onClick={() => {
                    soundEngine.playTap()
                    onOpenPitDecor(nearbyPitIdx, signInfo.name)
                  }}
                >
                  🌴 Decorate
                </button>
                <button
                  id="btn-dress-pit-dino"
                  type="button"
                  className="world-action-btn primary"
                  onClick={() => {
                    soundEngine.playTap()
                    onOpenDinoWardrobe(signInfo.dinoKey)
                  }}
                >
                  🎀 Dress
                </button>
                <button
                  id="btn-sell-pit-dino"
                  type="button"
                  className={`world-action-btn ${confirmSellPit === nearbyPitIdx ? 'meat' : 'gold'}`}
                  onClick={() => {
                    if (confirmSellPit === nearbyPitIdx) {
                      soundEngine.playCoin()
                      onSellDinoFromPit(nearbyPitIdx)
                      setConfirmSellPit(null)
                    } else {
                      soundEngine.playTap()
                      setConfirmSellPit(nearbyPitIdx)
                    }
                  }}
                >
                  {confirmSellPit === nearbyPitIdx
                    ? `⚠️ Confirm (+$${signInfo.sellPrice})`
                    : `💰 Sell (+$${signInfo.sellPrice})`}
                </button>
              </div>

              <div className="feed-btn-pair">
                {nearbyPitCanFeed ? (
                  <>
                    <button
                      id="btn-feed-veggie"
                      type="button"
                      className="world-action-btn veggie"
                      onClick={() => handleFeedNearbyPit('veggie')}
                    >
                      🌿 {nearbyPitHasFainted ? 'Revive (Veggies)' : 'Toss Veggies'}
                    </button>
                    <button
                      id="btn-feed-meat"
                      type="button"
                      className="world-action-btn meat"
                      onClick={() => handleFeedNearbyPit('meat')}
                    >
                      🥩 {nearbyPitHasFainted ? 'Revive (Meat)' : 'Toss Meat'}
                    </button>
                  </>
                ) : (
                  <button id="btn-feed-full" type="button" className="world-action-btn" disabled>
                    ✓ Dinos Are Full!
                  </button>
                )}
              </div>
            </>
          )}

          {/* Off-Site Hatchery Lab: Incubator Pod Actions */}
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

          {/* Travel Buttons */}
          <div className="travel-btn-row">
            {area !== 'lab' && (
              <button
                id="btn-go-lab"
                type="button"
                className={`world-travel-btn lab ${readySlot ? 'pulse' : ''}`}
                onClick={() => enterHatcheryLab(readySlot?.index)}
              >
                🧪 Go to Hatchery Lab{readySlot ? '!' : ''}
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
                    ? `All ${save.maxEggSlots} egg slots are full! Go to Hatchery Lab first.`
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
): void {
  // Base Zoo Border
  fillRoundedBlock(ctx, 18, 18, PARK_W - 36, PARK_H - 36, 40, '#2d6a4f', {
    stroke: '#0b1911',
    lineWidth: 6,
  })

  // WEST WING ground (clean visual theme, no wing title text!)
  fillRoundedBlock(ctx, 42, 195, 822, 1345, 34, '#40916c', {
    stroke: '#1b4332',
    lineWidth: 4,
  })

  // EAST WING ground (clean visual theme, no wing title text!)
  fillRoundedBlock(ctx, 1056, 195, 822, 1345, 34, '#b45309', {
    stroke: '#78350f',
    lineWidth: 4,
  })

  // Grand Stone Pathways & Central Boulevard
  fillRoundedBlock(ctx, 872, 200, 176, PARK_H - 226, 26, '#f5f5f4')
  fillRoundedBlock(ctx, 405, 260, 120, 1185, 22, '#e7e5e4')
  fillRoundedBlock(ctx, 415, 1430, 475, 76, 22, '#e7e5e4')
  fillRoundedBlock(ctx, 1395, 260, 120, 1185, 22, '#fde68a')
  fillRoundedBlock(ctx, 1030, 1430, 475, 76, 22, '#fde68a')

  // North Welcome Fountain Plaza (no guide text!)
  const hasCustomDinos = save.dinos.some((d) => d.pitIndex === CUSTOM_SHOWCASE_PIT_INDEX)
  if (!hasCustomDinos) {
    fillRoundedBlock(ctx, 795, 58, 330, 136, 30, '#e2e8f0', {
      bevelTop: '#ffffff',
      stroke: '#94a3b8',
      lineWidth: 3,
    })
    fillRoundedBlock(ctx, 878, 86, 164, 72, 24, '#38bdf8', {
      stroke: '#0284c7',
      lineWidth: 3,
    })
    fillRoundedBlock(ctx, 934, 102, 52, 40, 16, '#bae6fd')
  }

  // Park Welcome Arch at South Entrance
  fillRoundedBlock(ctx, 865, PARK_H - 50, 190, 28, 12, '#92400e', { bevelTop: '#b45309' })
  ctx.fillStyle = '#fef3c7'
  ctx.font = '800 12px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🦕 DINO ZOO ENTRANCE 🎟️', 960, PARK_H - 32)

  // Draw all 20 Enclosures (+ Custom Showcase if occupied) with FULL 4-SIDED FENCES!
  for (const pit of PIT_LAYOUTS) {
    if (pit.index === CUSTOM_SHOWCASE_PIT_INDEX && !hasCustomDinos) {
      continue
    }

    const pitDinos = save.dinos.filter((d) => d.pitIndex === pit.index)
    const isNear = nearbyPitIdx === pit.index
    const isHerb = pit.section === 'herbivore'
    const isCustom = pit.section === 'custom'

    // Outer Fence Rim
    fillRoundedBlock(
      ctx,
      pit.x - 6,
      pit.y - 6,
      pit.w + 12,
      pit.h + 12,
      24,
      isCustom ? '#7c3aed' : isHerb ? '#78350f' : '#334155',
    )
    // Sunken Earth Cliff Wall
    fillRoundedBlock(
      ctx,
      pit.x,
      pit.y,
      pit.w,
      pit.h,
      20,
      isCustom ? '#5b21b6' : isHerb ? '#92400e' : '#7c2d12',
    )
    // Recessed Pit Floor
    fillRoundedBlock(
      ctx,
      pit.x + 8,
      pit.y + 18,
      pit.w - 16,
      pit.h - 24,
      15,
      isCustom ? '#38bdf8' : isHerb ? '#65a30d' : '#d97706',
    )

    // Watering Pond inside Pit
    fillRoundedBlock(ctx, pit.x + pit.w - 64, pit.y + pit.h - 42, 44, 24, 10, '#38bdf8', {
      bevelTop: 'rgba(255,255,255,0.35)',
    })

    // Draw Placed Exhibit Decorations inside the pit!
    const placedDecor = save.exhibitDecorByPit[pit.index] ?? []
    const decorAnchors = [
      [pit.x + 38, pit.y + 44],
      [pit.x + pit.w - 42, pit.y + 44],
      [pit.x + 38, pit.y + pit.h - 28],
      [pit.x + pit.w / 2, pit.y + 40],
    ]
    placedDecor.slice(0, 4).forEach((decorId, dIdx) => {
      const [dx, dy] = decorAnchors[dIdx]
      drawExhibitDecoration(ctx, dx, dy, decorId, nowMs)
    })

    // Draw Dinosaurs (up to 3) roaming or FAINTED inside the enclosure!
    pitDinos.forEach((dino, idx) => {
      const phase = nowMs * 0.0015 + idx * 2.1 + pit.index
      const baseX = pit.x + 58 + ((idx + 0.5) * (pit.w - 115)) / Math.max(1, pitDinos.length)
      const baseY = pit.y + 76 + (idx % 2) * 24
      const roamX = dino.fainted ? baseX : baseX + Math.sin(phase) * 18
      const roamY = dino.fainted ? baseY : baseY + Math.cos(phase * 1.3) * 9
      const facing: 1 | -1 = dino.fainted ? 1 : Math.cos(phase) >= 0 ? 1 : -1
      const isHappy = !dino.fainted && dino.happyUntilMs > Date.now()
      const outfitKey = dino.customConfig ? dino.customConfig.id : dino.speciesId
      const dinoOutfit =
        save.dinoOutfitsBySpecies[outfitKey] ??
        (dino.customConfig ? save.dinoOutfitsBySpecies.custom : undefined) ??
        'none'
      const rOpts = getRenderOptionsForDino(dino.speciesId, dino.customConfig, dinoOutfit)

      drawBlockyDino(ctx, roamX, roamY, {
        ...rOpts,
        scale: (rOpts.scale ?? 1) * 0.9,
        facing,
        walkPhase: nowMs * 0.006 + idx,
        happyBounce: isHappy ? Math.abs(Math.sin(nowMs * 0.01)) * 6 : 0,
        fainted: dino.fainted,
      })

      // Hunger / Revival Progress Bar
      const barW = 36
      const barX = roamX - barW / 2
      const barY = roamY - 42
      const hPct = Math.max(0, Math.min(1, dino.hunger / 100))
      fillRoundedBlock(ctx, barX, barY, barW, 6, 3, 'rgba(15,23,42,0.75)')
      fillRoundedBlock(
        ctx,
        barX + 1,
        barY + 1,
        Math.max(3, (barW - 2) * hPct),
        4,
        2,
        dino.fainted
          ? '#fb7185'
          : hPct >= 0.7
            ? '#4ade80'
            : hPct >= 0.35
              ? '#fbbf24'
              : '#ef4444',
      )

      if (dino.fainted) {
        const bob = Math.sin(nowMs * 0.008) * 2
        ctx.font = '900 12px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillStyle = '#fef08a'
        ctx.strokeStyle = '#881337'
        ctx.lineWidth = 3
        ctx.strokeText('💫 FAINTED', roamX, barY - 5 + bob)
        ctx.fillText('💫 FAINTED', roamX, barY - 5 + bob)
      } else if (dino.hunger < 38) {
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

    // FULL 4-SIDED ROUNDED FENCES (Top, Bottom, Left, AND Right!)
    const postColor = isCustom ? '#f59e0b' : isHerb ? '#d97706' : '#64748b'
    const railColor = isCustom ? '#fde047' : isHerb ? '#fbbf24' : '#cbd5e1'

    // Horizontal top & bottom rails
    fillRoundedBlock(ctx, pit.x - 2, pit.y - 5, pit.w + 4, 5, 2.5, railColor)
    fillRoundedBlock(ctx, pit.x - 2, pit.y + pit.h - 1, pit.w + 4, 5, 2.5, railColor)
    // Vertical left & right rails
    fillRoundedBlock(ctx, pit.x - 5, pit.y - 4, 5, pit.h + 8, 2.5, railColor)
    fillRoundedBlock(ctx, pit.x + pit.w, pit.y - 4, 5, pit.h + 8, 2.5, railColor)

    // Top & bottom fence posts
    for (let px = pit.x - 4; px <= pit.x + pit.w - 4; px += 44) {
      fillRoundedBlock(ctx, px, pit.y - 10, 10, 16, 4, postColor, {
        stroke: '#1e293b',
        lineWidth: 1.4,
      })
      fillRoundedBlock(ctx, px, pit.y + pit.h - 7, 10, 16, 4, postColor, {
        stroke: '#1e293b',
        lineWidth: 1.4,
      })
    }
    // Left & right vertical fence posts
    for (let py = pit.y + 28; py <= pit.y + pit.h - 32; py += 42) {
      fillRoundedBlock(ctx, pit.x - 8, py, 10, 14, 4, postColor, {
        stroke: '#1e293b',
        lineWidth: 1.4,
      })
      fillRoundedBlock(ctx, pit.x + pit.w - 2, py, 10, 14, 4, postColor, {
        stroke: '#1e293b',
        lineWidth: 1.4,
      })
    }

    // Exhibit Signpost
    fillRoundedBlock(ctx, pit.signX - 3, pit.signY - 4, 6, 18, 3, '#78350f')
    fillRoundedBlock(ctx, pit.signX - 16, pit.signY - 22, 32, 20, 6, '#fef3c7', {
      stroke: isNear ? '#f59e0b' : '#92400e',
      lineWidth: isNear ? 3 : 2,
    })
    ctx.fillStyle = '#78350f'
    ctx.font = '800 10px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(pitDinos.length > 0 ? 'INFO' : '?', pit.signX, pit.signY - 9)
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
  fillRoundedBlock(ctx, 24, 24, LAB_W - 48, LAB_H - 48, 36, '#e2e8f0', {
    stroke: '#334155',
    lineWidth: 6,
  })
  fillRoundedBlock(ctx, 56, 118, LAB_W - 112, LAB_H - 164, 24, '#f8fafc')

  for (let gx = 80; gx < LAB_W - 100; gx += 76) {
    for (let gy = 140; gy < LAB_H - 80; gy += 76) {
      if (((gx + gy) / 76) % 2 < 1) {
        fillRoundedBlock(ctx, gx, gy, 62, 62, 12, 'rgba(186, 230, 253, 0.28)')
      }
    }
  }

  // Clean Science Console Wall (visual DNA bars & amber cylinders, zero top title text!)
  fillRoundedBlock(ctx, 56, 42, LAB_W - 112, 86, 18, '#1e293b', { bevelBottom: '#0f172a' })
  const pulse = 0.78 + Math.sin(nowMs * 0.004) * 0.22
  for (const cx of [140, 880]) {
    fillRoundedBlock(ctx, cx - 26, 52, 52, 68, 16, `rgba(251, 191, 36, ${pulse})`, {
      stroke: '#38bdf8',
      lineWidth: 3,
    })
  }

  // Animated DNA Waveform Monitor (clean visual graphic, no text!)
  fillRoundedBlock(ctx, 315, 54, 390, 56, 14, '#0f172a', { stroke: '#38bdf8', lineWidth: 2.5 })
  for (let i = 0; i < 16; i++) {
    const barH = 12 + Math.abs(Math.sin(nowMs * 0.004 + i * 0.55)) * 28
    fillRoundedBlock(
      ctx,
      336 + i * 22,
      82 - barH / 2,
      12,
      barH,
      5,
      i % 2 === 0 ? '#38bdf8' : '#34d399',
    )
  }

  for (const wx of [84, 886]) {
    fillRoundedBlock(ctx, wx - 16, 255, 50, 175, 14, '#cbd5e1', { stroke: '#64748b', lineWidth: 2 })
    fillRoundedBlock(ctx, wx - 4, 280, 20, 24, 7, '#34d399')
    fillRoundedBlock(ctx, wx - 4, 326, 20, 24, 7, '#f472b6')
    fillRoundedBlock(ctx, wx - 4, 372, 20, 24, 7, '#fbbf24')
  }

  for (const pos of LAB_POD_POSITIONS) {
    const slot = save.incubators[pos.index]
    const isNear = nearbyIncubatorIdx === pos.index
    const x = pos.x
    const y = pos.y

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

    fillRoundedBlock(ctx, x - 44, y + 16, 88, 30, 12, '#1e293b', { bevelTop: '#475569' })
    fillRoundedBlock(
      ctx,
      x - 36,
      y - 26,
      72,
      48,
      22,
      slot.ready ? 'rgba(253, 224, 71, 0.45)' : 'rgba(125, 211, 252, 0.42)',
      { stroke: slot.ready ? '#f59e0b' : '#0284c7', lineWidth: 3 },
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

  // Clean Wild Clearing (no top title text!)
  fillRoundedBlock(ctx, 20, 20, EGG_AREA_W - 40, EGG_AREA_H - 40, 38, biome.outerColor, {
    stroke: biome.borderColor,
    lineWidth: 6,
  })
  fillRoundedBlock(ctx, 68, 68, EGG_AREA_W - 136, EGG_AREA_H - 136, 32, biome.innerColor)

  for (const prop of props) {
    if (prop.kind === 'puddle') {
      fillRoundedBlock(
        ctx,
        prop.x - 28 * prop.scale,
        prop.y - 14 * prop.scale,
        56 * prop.scale,
        28 * prop.scale,
        12,
        '#38bdf8',
        { bevelTop: 'rgba(255,255,255,0.35)' },
      )
    } else if (prop.kind === 'fern') {
      fillRoundedBlock(
        ctx,
        prop.x - 18 * prop.scale,
        prop.y - 10 * prop.scale,
        36 * prop.scale,
        20 * prop.scale,
        9,
        '#15803d',
      )
      fillRoundedBlock(
        ctx,
        prop.x - 10 * prop.scale,
        prop.y - 14 * prop.scale,
        20 * prop.scale,
        14 * prop.scale,
        7,
        '#4ade80',
      )
    } else if (prop.kind === 'rock') {
      fillRoundedBlock(
        ctx,
        prop.x - 18 * prop.scale,
        prop.y - 11 * prop.scale,
        36 * prop.scale,
        22 * prop.scale,
        9,
        '#64748b',
        { bevelTop: '#94a3b8' },
      )
      fillRoundedBlock(
        ctx,
        prop.x - 10 * prop.scale,
        prop.y - 13 * prop.scale,
        18 * prop.scale,
        7 * prop.scale,
        3.5,
        '#22c55e',
      )
    } else {
      fillRoundedBlock(ctx, prop.x - 7, prop.y - 4, 14, 20, 5, '#78350f')
      fillRoundedBlock(
        ctx,
        prop.x - 22 * prop.scale,
        prop.y - 34 * prop.scale,
        44 * prop.scale,
        32 * prop.scale,
        14,
        biome.treeColor,
        { bevelTop: 'rgba(255,255,255,0.24)', bevelBottom: 'rgba(0,0,0,0.18)' },
      )
    }
  }

  const netTier = NET_TIERS.find((n) => n.level === save.netLevel) ?? NET_TIERS[0]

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
