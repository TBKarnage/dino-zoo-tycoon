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
  EXHIBIT_PIT_COUNT,
  MAX_EGG_INVENTORY,
  NET_TIERS,
  RARITY_META,
} from '../data/dinos'
import {
  canDinoEatFood,
  canEnterEggArea,
  generateWildEgg,
  getCatchChancePct,
  getDinoTicketValue,
  type FoodType,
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
  onEarnMoneyAndXp: (moneyDelta: number, xpDelta: number, visitorServed?: boolean, vipServed?: boolean) => void
  onFeedPitResult: (pitIndex: number, success: boolean) => void
}

interface PitLayout {
  index: number
  x: number
  y: number
  w: number
  h: number
  signX: number
  signY: number
  viewX: number
  viewY: number
}

const PARK_W = 1200
const PARK_H = 820
const EGG_AREA_W = 900
const EGG_AREA_H = 620

const INCUBATOR_POSITIONS = [
  { index: 0, x: 435, y: 128 },
  { index: 1, x: 545, y: 128 },
  { index: 2, x: 655, y: 128 },
  { index: 3, x: 765, y: 128 },
]

const PIT_LAYOUTS: PitLayout[] = [
  { index: 0, x: 85, y: 215, w: 255, h: 145, signX: 364, signY: 305, viewX: 392, viewY: 288 },
  { index: 1, x: 85, y: 405, w: 255, h: 145, signX: 364, signY: 495, viewX: 392, viewY: 478 },
  { index: 2, x: 85, y: 595, w: 255, h: 145, signX: 364, signY: 685, viewX: 392, viewY: 668 },
  { index: 3, x: 860, y: 215, w: 255, h: 145, signX: 836, signY: 305, viewX: 808, viewY: 288 },
  { index: 4, x: 860, y: 405, w: 255, h: 145, signX: 836, signY: 495, viewX: 808, viewY: 478 },
  { index: 5, x: 860, y: 595, w: 255, h: 145, signX: 836, signY: 685, viewX: 808, viewY: 668 },
]

const WILD_EGG_SPOTS = [
  { x: 210, y: 185 },
  { x: 450, y: 155 },
  { x: 705, y: 195 },
  { x: 245, y: 435 },
  { x: 675, y: 440 },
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

interface WildEggNode {
  spotIndex: number
  x: number
  y: number
  egg: SpeckledEgg
}

interface CatchSequenceState {
  eggNode: WildEggNode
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
  onEarnMoneyAndXp,
  onFeedPitResult,
}) => {
  const [area, setArea] = useState<'park' | 'egg_area'>('park')
  const [nearbyIncubatorIdx, setNearbyIncubatorIdx] = useState<number | null>(null)
  const [nearbyPitIdx, setNearbyPitIdx] = useState<number | null>(null)
  const [nearbyWildEggIdx, setNearbyWildEggIdx] = useState<number | null>(null)
  const [catchBanner, setCatchBanner] = useState<{ text: string; success: boolean } | null>(null)
  const [vipBanner, setVipBanner] = useState<string | null>(null)
  const [activeCatchChance, setActiveCatchChance] = useState<number | null>(null)
  const [isCatching, setIsCatching] = useState<boolean>(false)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const saveRef = useRef<GameSaveState>(save)
  const areaRef = useRef<'park' | 'egg_area'>(area)
  const modalOpenRef = useRef<boolean>(anyModalOpen)

  // Player physics state
  const playerRef = useRef({
    x: 600,
    y: 340,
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
  const wildEggsRef = useRef<WildEggNode[]>([])
  const catchSeqRef = useRef<CatchSequenceState | null>(null)
  const hatchTriggeredCooldownRef = useRef<number>(0)
  const cameraRef = useRef({ x: 600, y: 380 })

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
    (x: number, y: number, text: string, color = '#fef08a', durationMs = 1500) => {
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

  const populateWildEggs = useCallback((playerLevel: number) => {
    wildEggsRef.current = WILD_EGG_SPOTS.map((spot, idx) => ({
      spotIndex: idx,
      x: spot.x + (Math.random() - 0.5) * 24,
      y: spot.y + (Math.random() - 0.5) * 20,
      egg: generateWildEgg(playerLevel),
    }))
  }, [])

  const enterEggArea = useCallback(() => {
    if (!canEnterEggArea(saveRef.current.eggInventory.length)) return
    soundEngine.unlock()
    soundEngine.playTap()
    populateWildEggs(saveRef.current.level)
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
  }, [populateWildEggs])

  const returnToPark = useCallback(() => {
    soundEngine.playTap()
    catchSeqRef.current = null
    setIsCatching(false)
    setCatchBanner(null)
    setActiveCatchChance(null)
    playerRef.current.x = 600
    playerRef.current.y = 260
    playerRef.current.targetX = null
    playerRef.current.targetY = null
    cameraRef.current = { x: 600, y: 320 }
    setArea('park')
  }, [])

  const swingNetAtNearbyEgg = useCallback(() => {
    if (areaRef.current !== 'egg_area' || catchSeqRef.current) return
    const p = playerRef.current
    let closest: WildEggNode | null = null
    let bestDist = 105
    for (const node of wildEggsRef.current) {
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

      const leadDino = dinosInPit[0]
      const diet = leadDino.customConfig
        ? leadDino.customConfig.diet
        : (DINO_BY_ID[leadDino.speciesId]?.diet ?? 'herbivore')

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
        durationMs: 460,
      })

      const likesFood = canDinoEatFood(diet, food)
      setTimeout(() => {
        if (likesFood) {
          soundEngine.playFeedHappy(diet === 'carnivore')
          pushFloatingText(
            targetX,
            targetY - 28,
            food === 'meat' ? '🥩 Yum! Roar! ♥ +12 XP' : '🌿 Crunch! Yum! ♥ +12 XP',
            '#4ade80',
          )
          callbacksRef.current.onFeedPitResult(nearbyPitIdx, true)
        } else {
          soundEngine.playFeedWrong()
          const msg =
            diet === 'herbivore'
              ? '🙅‍♂️ Vegetarians don’t eat meat!'
              : '🙅‍♂️ Carnivores only eat meat!'
          pushFloatingText(targetX, targetY - 28, msg, '#fca5a5', 2000)
          callbacksRef.current.onFeedPitResult(nearbyPitIdx, false)
        }
      }, 440)
    },
    [nearbyPitIdx, pushFloatingText],
  )

  // Keyboard listeners (WASD / Arrow keys + Space/E to interact)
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
    let visitorSpawnTimer = 1.8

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
          const worldW = curArea === 'park' ? PARK_W : EGG_AREA_W
          const worldH = curArea === 'park' ? PARK_H : EGG_AREA_H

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
              const speed = 235
              let nextX = playerRef.current.x + vx * speed * dt
              let nextY = playerRef.current.y + vy * speed * dt
              nextX = Math.max(46, Math.min(worldW - 46, nextX))
              nextY = Math.max(76, Math.min(worldH - 42, nextY))

              // Keep player out of sunken exhibit pits!
              if (curArea === 'park') {
                for (const pit of PIT_LAYOUTS) {
                  const pad = 14
                  if (
                    nextX > pit.x - pad &&
                    nextX < pit.x + pit.w + pad &&
                    nextY > pit.y - pad &&
                    nextY < pit.y + pit.h + pad
                  ) {
                    // Slide smoothly along fence edge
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
              playerRef.current.walkPhase += dt * 11
            }
          }

          // 2. Proximity detection & Park visitor / VIP simulation
          if (curArea === 'park') {
            // Check nearby incubator
            let foundInc: number | null = null
            let bestIncDist = 86
            for (const incPos of INCUBATOR_POSITIONS) {
              const d = Math.hypot(incPos.x - playerRef.current.x, incPos.y + 28 - playerRef.current.y)
              if (d < bestIncDist) {
                bestIncDist = d
                foundInc = incPos.index
              }
            }
            setNearbyIncubatorIdx((prev) => (prev === foundInc ? prev : foundInc))

            // Auto-trigger Hatching Wheel Cutscene when walking up to a READY incubator!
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

            // Check nearby exhibit pit / sign
            let foundPit: number | null = null
            let bestPitDist = 115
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

            // Spawn & move Park Visitors + VIP High Rollers when at least 1 dino is in an exhibit!
            const occupiedPitIndices = Array.from(new Set(curSave.dinos.map((d) => d.pitIndex)))
            if (occupiedPitIndices.length > 0 && !modalOpenRef.current) {
              visitorSpawnTimer -= dt
              const maxVisitors = Math.min(10, 2 + curSave.dinos.length * 2)
              if (visitorSpawnTimer <= 0 && visitorsRef.current.length < maxVisitors) {
                visitorSpawnTimer = Math.max(2.2, 5.2 - occupiedPitIndices.length * 0.45)

                // Rare VIP High Roller (~5.5% chance)
                const isVip = Math.random() < 0.055
                const hasFoodContainer = !isVip && Math.random() < 0.3

                // Shuffle occupied pits so visitor walks between multiple exhibits
                const shuffled = [...occupiedPitIndices].sort(() => Math.random() - 0.5)
                const visitCount = Math.min(shuffled.length, 1 + Math.floor(Math.random() * 3))
                const queue = shuffled.slice(0, visitCount)

                visitorsRef.current.push({
                  id: `vis_${Date.now()}_${Math.random()}`,
                  x: 560 + Math.random() * 80,
                  y: PARK_H - 28,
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
                  dropCashTimer: 1.1,
                })

                if (isVip) {
                  soundEngine.playVipArrive()
                  setVipBanner('✨ VIP HIGH ROLLER entered the park! Grab the cash falling from their pocket!')
                  setTimeout(() => setVipBanner(null), 4500)
                }
              }
            }

            // Update active visitors
            const keptVisitors: VisitorEntity[] = []
            for (const v of visitorsRef.current) {
              // VIP High Rollers drop cash out of their pockets as they walk!
              if (v.isVip && v.pauseTimer <= 0) {
                v.dropCashTimer -= dt
                if (v.dropCashTimer <= 0 && droppedCashRef.current.length < 18) {
                  v.dropCashTimer = 1.35 + Math.random() * 0.8
                  const billAmount = 25 + Math.floor(Math.random() * 4) * 10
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

              let goalX = 600
              let goalY = PARK_H + 30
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
              if (dist < 14) {
                if (v.leaving) {
                  // Visitor exits park
                  continue
                }
                // Arrived at an exhibit! Earn money for every dino in this pit!
                const visitedPitIndex = v.pitQueue.shift()!
                const pitDinos = curSave.dinos.filter((d) => d.pitIndex === visitedPitIndex)
                if (pitDinos.length > 0) {
                  const baseSum = pitDinos.reduce(
                    (sum, d) => sum + getDinoTicketValue(d, Date.now()),
                    0,
                  )
                  const mult = v.isVip ? 4.0 : v.hasFoodContainer ? 1.75 : 1.0
                  const earned = Math.max(5, Math.round(baseSum * mult))
                  const xpGain = v.isVip ? 16 : v.hasFoodContainer ? 8 : 5

                  soundEngine.playCoin(v.isVip)
                  callbacksRef.current.onEarnMoneyAndXp(earned, xpGain, true, v.isVip)

                  if (v.hasFoodContainer) {
                    const pit = PIT_LAYOUTS[visitedPitIndex]
                    const lead = pitDinos[0]
                    const dDiet = lead.customConfig
                      ? lead.customConfig.diet
                      : (DINO_BY_ID[lead.speciesId]?.diet ?? 'herbivore')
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
                  } else if (v.isVip) {
                    pushFloatingText(v.x, v.y - 54, `💎 VIP +$${earned}!`, '#fde047')
                  } else {
                    pushFloatingText(v.x, v.y - 38, `+$${earned}`, '#86efac')
                  }
                }
                v.facing = visitedPitIndex < 3 ? -1 : 1
                v.pauseTimer = 2.1
                if (v.pitQueue.length === 0) {
                  v.leaving = true
                }
                keptVisitors.push(v)
              } else {
                const vSpeed = v.isVip ? 96 : 84
                v.x += (dx / dist) * vSpeed * dt
                v.y += (dy / dist) * vSpeed * dt
                v.facing = dx >= 0 ? 1 : -1
                v.walkPhase += dt * 7.5
                keptVisitors.push(v)
              }
            }
            visitorsRef.current = keptVisitors

            // Player picking up dropped VIP pocket cash!
            const remainingCash: DroppedCash[] = []
            for (const bill of droppedCashRef.current) {
              const d = Math.hypot(bill.x - playerRef.current.x, bill.y - playerRef.current.y)
              if (d < 46) {
                soundEngine.playCoin(true)
                callbacksRef.current.onEarnMoneyAndXp(bill.amount, 10, false, false)
                pushFloatingText(bill.x, bill.y - 20, `💵 VIP Drop +$${bill.amount}!`, '#fde047')
              } else if (nowMs - bill.bornMs < 25000) {
                remainingCash.push(bill)
              }
            }
            droppedCashRef.current = remainingCash
          } else {
            // EGG HUNT AREA logic
            let closestEggIdx: number | null = null
            let bestEggDist = 102
            for (const node of wildEggsRef.current) {
              const d = Math.hypot(node.x - playerRef.current.x, node.y - playerRef.current.y)
              if (d < bestEggDist) {
                bestEggDist = d
                closestEggIdx = node.spotIndex
              }
            }
            setNearbyWildEggIdx((prev) => (prev === closestEggIdx ? prev : closestEggIdx))
            if (closestEggIdx !== null && !catchSeqRef.current) {
              const node = wildEggsRef.current.find((n) => n.spotIndex === closestEggIdx)
              if (node) {
                setActiveCatchChance(
                  getCatchChancePct(node.egg.hiddenSpeciesId, curSave.netLevel),
                )
              }
            } else if (!catchSeqRef.current) {
              setActiveCatchChance(null)
            }

            // Update shaking net catch sequence!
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
                    playerRef.current.x = 600
                    playerRef.current.y = 260
                    playerRef.current.targetX = null
                    playerRef.current.targetY = null
                    setArea('park')
                  }, 1450)
                } else {
                  soundEngine.playCatchFail()
                  setCatchBanner({
                    text: "Oops! You didn't catch it!",
                    success: false,
                  })
                  // Replace escaped egg with a fresh wild egg at that spot
                  const spot = WILD_EGG_SPOTS[seq.eggNode.spotIndex] ?? { x: 450, y: 300 }
                  wildEggsRef.current = wildEggsRef.current.map((n) =>
                    n.spotIndex === seq.eggNode.spotIndex
                      ? {
                          ...n,
                          x: spot.x + (Math.random() - 0.5) * 28,
                          y: spot.y + (Math.random() - 0.5) * 24,
                          egg: generateWildEgg(curSave.level),
                        }
                      : n,
                  )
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
          ctx.fillStyle = curArea === 'park' ? '#2d6a4f' : '#1b4332'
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
              nearbyIncubatorIdx,
              nearbyPitIdx,
            )
          } else {
            drawEggAreaWorld(
              ctx,
              nowMs,
              curSave,
              playerRef.current,
              wildEggsRef.current,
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
              const y =
                arc.startY + (arc.endY - arc.startY) * p - Math.sin(p * Math.PI) * 58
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
  }, [nearbyIncubatorIdx, nearbyPitIdx, nearbyWildEggIdx, pushFloatingText])

  // Tap on canvas to walk toward tapped spot!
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

  // Derived HUD notifications & contextual panels
  const readyIncubatorCount = useMemo(
    () => save.incubators.filter((s) => s.unlocked && s.egg && s.ready).length,
    [save.incubators],
  )

  const nearbyIncubator =
    area === 'park' && nearbyIncubatorIdx !== null ? save.incubators[nearbyIncubatorIdx] : null

  const nearbyPitDinos: HatchedDino[] = useMemo(() => {
    if (area !== 'park' || nearbyPitIdx === null) return []
    return save.dinos.filter((d) => d.pitIndex === nearbyPitIdx)
  }, [area, nearbyPitIdx, save.dinos])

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

  const eggSlotsFull = !canEnterEggArea(save.eggInventory.length)

  return (
    <div className="zoo-world-container">
      <canvas
        id="zoo-world-canvas"
        ref={canvasRef}
        className="zoo-canvas"
        onPointerDown={handleCanvasPointerDown}
      />

      {/* TOP ALERT: Egg Ready to Hatch! */}
      {readyIncubatorCount > 0 && (
        <div
          id="hatch-ready-alert"
          className="top-alert-banner hatch-alert"
          onClick={() => {
            if (area !== 'park') {
              returnToPark()
            }
            const readySlot = save.incubators.find((s) => s.unlocked && s.egg && s.ready)
            if (readySlot) {
              const pos = INCUBATOR_POSITIONS[readySlot.index]
              playerRef.current.targetX = pos.x
              playerRef.current.targetY = pos.y + 42
            }
          }}
        >
          🥚🔔 <strong>EGG READY TO HATCH!</strong> Walk towards Incubator Pod #
          {(save.incubators.find((s) => s.unlocked && s.egg && s.ready)?.index ?? 0) + 1}!
        </div>
      )}

      {/* VIP Arrival Banner */}
      {vipBanner && readyIncubatorCount === 0 && (
        <div className="top-alert-banner vip-alert" id="vip-arrival-banner">
          {vipBanner}
        </div>
      )}

      {/* Egg Catch Result Overlay ("You got it, congratulations!" / "Oops! You didn't catch it!") */}
      {catchBanner && (
        <div
          id="egg-catch-result"
          className={`catch-result-toast ${catchBanner.success ? 'success' : 'fail'}`}
        >
          {catchBanner.success ? '🎉 ' : '💨 '}
          {catchBanner.text}
        </div>
      )}

      {/* Exhibit Sign Popup when walking up to an occupied Exhibit Pit */}
      {area === 'park' && signInfo && (
        <div className="exhibit-sign-popup" id="exhibit-sign-card">
          <div className="sign-header-row">
            <span className="sign-wood-tag">🪧 EXHIBIT #{(nearbyPitIdx ?? 0) + 1} SIGN</span>
            <span className="sign-stars" style={{ color: signInfo.color }}>
              {'★'.repeat(signInfo.stars)} {signInfo.rarityLabel}
            </span>
          </div>
          <div className="sign-dino-name">
            {signInfo.name}{' '}
            <span className="sign-diet-pill">
              {signInfo.diet === 'herbivore' ? '🌿 Vegetarian' : '🥩 Carnivore'}
            </span>
          </div>
          <p className="sign-dino-fact">{signInfo.fact}</p>
        </div>
      )}

      {/* Bottom Controls Overlay: Virtual Joystick (left) + Travel & Contextual Actions (right) */}
      <div className="world-bottom-hud">
        <VirtualJoystick
          onMove={(dx, dy) => {
            joystickVecRef.current = { dx, dy }
          }}
        />

        <div className="action-cluster-right">
          {/* Park Incubator Contextual Action */}
          {area === 'park' && nearbyIncubator && (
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
                  🔓 Buy Incubator #{nearbyIncubator.index + 1} (${nearbyIncubator.buyCost})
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
                  🥚 Put Egg in Incubator #{nearbyIncubator.index + 1}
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

          {/* Park Exhibit Feeding Buttons (Vegetarian vs Carnivore) */}
          {area === 'park' && nearbyPitDinos.length > 0 && (
            <div className="feed-btn-pair">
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
            </div>
          )}

          {/* Egg Hunt Area Net Swing Action */}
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

          {/* Area Travel Button (Locked when 3 Egg Inventory slots are full!) */}
          {area === 'park' ? (
            <button
              id="btn-go-egg-area"
              type="button"
              className={`world-travel-btn ${eggSlotsFull ? 'locked' : ''}`}
              disabled={eggSlotsFull}
              onClick={enterEggArea}
              title={
                eggSlotsFull
                  ? 'All 3 egg inventory slots are full! Put an egg in an incubator first.'
                  : 'Travel to the wild Dino Egg Area with your net!'
              }
            >
              {eggSlotsFull
                ? `🔒 Egg Slots Full (${save.eggInventory.length}/${MAX_EGG_INVENTORY})`
                : '🌿 Go to Egg Area'}
            </button>
          ) : (
            <button
              id="btn-back-to-park"
              type="button"
              className="world-travel-btn back"
              onClick={returnToPark}
            >
              🏡 Back to Dino Park
            </button>
          )}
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
  nearbyIncubatorIdx: number | null,
  nearbyPitIdx: number | null,
): void {
  // Sunny rounded-blocky park lawn
  fillRoundedBlock(ctx, 18, 18, PARK_W - 36, PARK_H - 36, 36, '#40916c', {
    stroke: '#1b4332',
    lineWidth: 6,
  })

  // Grand stone-and-sand pathways (all rounded corners!)
  fillRoundedBlock(ctx, 355, 76, 490, 128, 28, '#e7e5e4', { bevelBottom: '#d6d3d1' })
  fillRoundedBlock(ctx, 515, 190, 170, PARK_H - 208, 28, '#f5f5f4')
  // Side walkways in front of exhibit signs
  fillRoundedBlock(ctx, 358, 235, 175, 500, 26, '#e7e5e4')
  fillRoundedBlock(ctx, 667, 235, 175, 500, 26, '#e7e5e4')

  // Decorative rounded-blocky park trees
  const treeCoords = [
    [54, 96],
    [1146, 96],
    [54, 770],
    [1146, 770],
    [310, 120],
    [890, 120],
  ]
  for (const [tx, ty] of treeCoords) {
    fillRoundedBlock(ctx, tx - 8, ty - 6, 16, 22, 6, '#78350f')
    fillRoundedBlock(ctx, tx - 24, ty - 38, 48, 36, 16, '#22c55e', {
      bevelTop: 'rgba(255,255,255,0.25)',
      bevelBottom: 'rgba(0,0,0,0.18)',
    })
  }

  // Park Welcome Arch at Bottom Entrance
  fillRoundedBlock(ctx, 510, PARK_H - 46, 180, 26, 12, '#92400e', {
    bevelTop: '#b45309',
  })
  ctx.fillStyle = '#fef3c7'
  ctx.font = '800 12px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🦕 DINO ZOO ENTRANCE 🎟️', 600, PARK_H - 29)

  // Draw Incubator Station Header
  ctx.fillStyle = '#57534e'
  ctx.font = '800 12px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🥚 INCUBATOR HATCHERY LAB', 600, 94)

  // Draw 4 Incubator Pods
  for (const pos of INCUBATOR_POSITIONS) {
    const slot = save.incubators[pos.index]
    const isNear = nearbyIncubatorIdx === pos.index
    const x = pos.x
    const y = pos.y

    if (!slot.unlocked) {
      fillRoundedBlock(ctx, x - 38, y - 16, 76, 56, 16, '#cbd5e1', {
        stroke: isNear ? '#fbbf24' : '#94a3b8',
        lineWidth: isNear ? 3.5 : 2,
      })
      ctx.fillStyle = '#475569'
      ctx.font = '800 11px system-ui, sans-serif'
      ctx.fillText(`🔒 $${slot.buyCost}`, x, y + 16)
      continue
    }

    // Unlocked Incubator Base + Warm Glass Dome
    fillRoundedBlock(ctx, x - 40, y + 14, 80, 28, 12, '#334155', {
      bevelTop: '#64748b',
      stroke: isNear ? '#38bdf8' : undefined,
      lineWidth: 3,
    })

    // Dome
    fillRoundedBlock(
      ctx,
      x - 32,
      y - 24,
      64,
      44,
      20,
      slot.ready ? 'rgba(253, 224, 71, 0.42)' : 'rgba(186, 230, 253, 0.5)',
      {
        stroke: slot.ready ? '#f59e0b' : '#38bdf8',
        lineWidth: slot.ready ? 3 : 2,
      },
    )

    if (slot.egg) {
      const wobble = slot.ready ? Math.sin(nowMs * 0.015) * 0.18 : Math.sin(nowMs * 0.004) * 0.04
      drawSpeckledEgg(ctx, x, y - 1, 14, 18, slot.egg.specks, { wobbleRad: wobble })

      if (slot.ready) {
        const bounce = Math.sin(nowMs * 0.008) * 4
        fillRoundedBlock(ctx, x - 34, y - 48 + bounce, 68, 20, 8, '#f59e0b', {
          stroke: '#78350f',
          lineWidth: 2,
        })
        ctx.fillStyle = '#451a03'
        ctx.font = '900 11px system-ui, sans-serif'
        ctx.fillText('READY!', x, y - 35 + bounce)
      } else if (slot.startedAtMs) {
        const elapsed = Date.now() - slot.startedAtMs
        const pct = Math.min(1, Math.max(0, elapsed / slot.durationMs))
        const secsLeft = Math.max(1, Math.ceil((slot.durationMs - elapsed) / 1000))
        fillRoundedBlock(ctx, x - 30, y + 22, 60, 8, 4, '#0f172a')
        fillRoundedBlock(ctx, x - 29, y + 23, Math.max(6, 58 * pct), 6, 3, '#fbbf24')
        ctx.fillStyle = '#f8fafc'
        ctx.font = '700 10px system-ui, sans-serif'
        ctx.fillText(`${secsLeft}s`, x, y - 30)
      }
    } else {
      ctx.fillStyle = '#94a3b8'
      ctx.font = '700 10px system-ui, sans-serif'
      ctx.fillText('EMPTY', x, y + 2)
    }
  }

  // Draw the 6 Sunken Exhibit Pits with Rounded Fences, Dinosaurs & Signs!
  for (let i = 0; i < EXHIBIT_PIT_COUNT; i++) {
    const pit = PIT_LAYOUTS[i]
    const pitDinos = save.dinos.filter((d) => d.pitIndex === i)
    const isNear = nearbyPitIdx === i

    // Outer Fence Rim Shadow
    fillRoundedBlock(ctx, pit.x - 6, pit.y - 6, pit.w + 12, pit.h + 12, 24, '#78350f')
    // Sunken Earth Cliff Wall (gives genuine sunken pit depth!)
    fillRoundedBlock(ctx, pit.x, pit.y, pit.w, pit.h, 20, '#92400e')
    // Recessed Pit Floor (shifted down from top cliff wall!)
    fillRoundedBlock(ctx, pit.x + 8, pit.y + 18, pit.w - 16, pit.h - 24, 15, '#65a30d')

    // Water pond block inside pit
    fillRoundedBlock(ctx, pit.x + pit.w - 64, pit.y + pit.h - 42, 44, 24, 10, '#38bdf8', {
      bevelTop: 'rgba(255,255,255,0.35)',
    })

    // Draw Dinosaurs wandering happily inside the sunken pit!
    pitDinos.forEach((dino, idx) => {
      const phase = nowMs * 0.0016 + idx * 2.1 + i
      const roamX = pit.x + 56 + ((idx + 0.5) * (pit.w - 110)) / Math.max(1, pitDinos.length) + Math.sin(phase) * 22
      const roamY = pit.y + 66 + (idx % 2) * 28 + Math.cos(phase * 1.3) * 10
      const facing: 1 | -1 = Math.cos(phase) >= 0 ? 1 : -1
      const isHappy = dino.happyUntilMs > Date.now()
      const rOpts = getRenderOptionsForDino(dino.speciesId, dino.customConfig)

      drawBlockyDino(ctx, roamX, roamY, {
        ...rOpts,
        scale: (rOpts.scale ?? 1) * 0.92,
        facing,
        walkPhase: nowMs * 0.006 + idx,
        happyBounce: isHappy ? Math.abs(Math.sin(nowMs * 0.01)) * 7 : 0,
      })

      if (isHappy) {
        ctx.fillStyle = '#f43f5e'
        ctx.font = '700 13px system-ui, sans-serif'
        ctx.fillText('♥', roamX, roamY - 34)
      }
    })

    if (pitDinos.length === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      ctx.font = '700 12px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`Empty Pit #${i + 1}`, pit.x + pit.w / 2, pit.y + pit.h / 2 + 8)
    }

    // Rounded-blocky Fence Posts around the Pit Perimeter!
    const postColor = '#d97706'
    const postStroke = '#78350f'
    for (let px = pit.x + 6; px <= pit.x + pit.w - 14; px += 46) {
      fillRoundedBlock(ctx, px, pit.y - 10, 10, 16, 4, postColor, { stroke: postStroke, lineWidth: 1.5 })
      fillRoundedBlock(ctx, px, pit.y + pit.h - 8, 10, 16, 4, postColor, {
        stroke: postStroke,
        lineWidth: 1.5,
      })
    }
    // Fence top & bottom horizontal rounded rails
    fillRoundedBlock(ctx, pit.x + 4, pit.y - 5, pit.w - 8, 5, 2.5, '#fbbf24')
    fillRoundedBlock(ctx, pit.x + 4, pit.y + pit.h - 2, pit.w - 8, 5, 2.5, '#fbbf24')

    // Exhibit Signpost outside the Pit!
    fillRoundedBlock(ctx, pit.signX - 3, pit.signY - 4, 6, 18, 3, '#78350f')
    fillRoundedBlock(ctx, pit.signX - 15, pit.signY - 22, 30, 20, 6, '#fef3c7', {
      stroke: isNear && pitDinos.length > 0 ? '#f59e0b' : '#92400e',
      lineWidth: isNear && pitDinos.length > 0 ? 3 : 2,
    })
    ctx.fillStyle = '#78350f'
    ctx.font = '800 10px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(pitDinos.length > 0 ? 'INFO' : `#${i + 1}`, pit.signX, pit.signY - 9)
  }

  // Draw Dropped VIP Cash Bills on the Ground!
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

  // Depth-sort Player & Visitors by Y so characters overlap naturally!
  const drawables: { y: number; draw: () => void }[] = [
    {
      y: player.y,
      draw: () =>
        drawBlockyHuman(ctx, player.x, player.y, {
          gender: save.playerGender,
          hatId: save.equippedHat,
          outfitId: save.equippedOutfit,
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

function drawEggAreaWorld(
  ctx: CanvasRenderingContext2D,
  nowMs: number,
  save: GameSaveState,
  player: { x: number; y: number; facing: 1 | -1; walkPhase: number },
  wildEggs: WildEggNode[],
  catchSeq: CatchSequenceState | null,
  nearbyWildEggIdx: number | null,
): void {
  // Lush Wild Dino Nesting Clearing
  fillRoundedBlock(ctx, 20, 20, EGG_AREA_W - 40, EGG_AREA_H - 40, 38, '#2d6a4f', {
    stroke: '#081c15',
    lineWidth: 6,
  })
  fillRoundedBlock(ctx, 70, 70, EGG_AREA_W - 140, EGG_AREA_H - 140, 32, '#52b788')

  // Rounded-blocky jungle trees, mossy rocks & ferns for rich atmosphere
  const jungleTrees = [
    [105, 115],
    [795, 115],
    [105, 515],
    [795, 515],
    [450, 315],
  ]
  for (const [tx, ty] of jungleTrees) {
    fillRoundedBlock(ctx, tx - 7, ty - 4, 14, 20, 5, '#78350f')
    fillRoundedBlock(ctx, tx - 22, ty - 34, 44, 32, 14, '#16a34a', {
      bevelTop: 'rgba(255,255,255,0.24)',
      bevelBottom: 'rgba(0,0,0,0.18)',
    })
  }
  const mossyStones = [
    [330, 265],
    [575, 275],
    [355, 485],
    [555, 475],
  ]
  for (const [sx, sy] of mossyStones) {
    fillRoundedBlock(ctx, sx - 16, sy - 10, 32, 20, 9, '#64748b', {
      bevelTop: '#94a3b8',
    })
    fillRoundedBlock(ctx, sx - 10, sy - 12, 18, 7, 3.5, '#22c55e')
  }

  ctx.fillStyle = '#ecfdf5'
  ctx.font = '800 14px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🌿 WILD DINO EGG NESTING GROUNDS — Walk up & swing your net!', EGG_AREA_W / 2, 52)

  const netTier = NET_TIERS.find((n) => n.level === save.netLevel) ?? NET_TIERS[0]

  // Draw nests & mystery speckled white eggs!
  for (const node of wildEggs) {
    const isShakingThis = catchSeq?.eggNode.spotIndex === node.spotIndex
    const isNear = nearbyWildEggIdx === node.spotIndex

    // Rounded straw/fern nest cushion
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

  // Draw Zookeeper holding their upgradeable Net!
  const swingProgress = catchSeq
    ? Math.min(1, (nowMs - catchSeq.startedMs) / 220)
    : 0
  drawBlockyHuman(ctx, player.x, player.y, {
    gender: save.playerGender,
    hatId: save.equippedHat,
    outfitId: save.equippedOutfit,
    facing: player.facing,
    walkPhase: player.walkPhase,
    scale: 1.12,
    netLevel: save.netLevel,
    netSwingProgress: swingProgress,
  })
}
