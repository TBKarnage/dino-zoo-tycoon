import {
  CUSTOM_SHOWCASE_PIT_INDEX,
  DEFAULT_EGG_SLOTS,
  DINO_BY_ID,
  DINO_SPECIES,
  EGG_SPECK_PALETTE,
  HAIR_COLORS,
  HUNGER_FULL_THRESHOLD,
  INITIAL_INCUBATORS,
  MAX_DINOS_PER_PIT,
  MAX_UPGRADEABLE_EGG_SLOTS,
  NET_TIERS,
  RARITY_META,
  SKIN_TONES,
  SPECIES_TO_PIT_INDEX,
} from '../data/dinos'
import type {
  DinoDiet,
  EggSpeck,
  ExhibitDecorId,
  GameSaveState,
  HatchedDino,
  RarityTier,
  SpeckledEgg,
} from '../types/game'

export type FoodType = 'veggie' | 'meat'

export interface RandomizedEggSpot {
  spotIndex: number
  x: number
  y: number
  egg: SpeckledEgg
}

export interface EggAreaProp {
  kind: 'tree' | 'rock' | 'fern' | 'puddle'
  x: number
  y: number
  scale: number
}

export interface RandomizedEggAreaBiome {
  name: string
  outerColor: string
  innerColor: string
  borderColor: string
  treeColor: string
}

export interface RandomizedEggArea {
  biome: RandomizedEggAreaBiome
  eggs: RandomizedEggSpot[]
  props: EggAreaProp[]
}

const EGG_AREA_BIOMES: RandomizedEggAreaBiome[] = [
  {
    name: 'Emerald Fern Clearing',
    outerColor: '#2d6a4f',
    innerColor: '#52b788',
    borderColor: '#081c15',
    treeColor: '#16a34a',
  },
  {
    name: 'Sunlit Amber Meadow',
    outerColor: '#3f6212',
    innerColor: '#84cc16',
    borderColor: '#1a2e05',
    treeColor: '#15803d',
  },
  {
    name: 'Misty Bamboo Grove',
    outerColor: '#115e59',
    innerColor: '#2dd4bf',
    borderColor: '#042f2e',
    treeColor: '#0d9488',
  },
  {
    name: 'Red-Rock Jungle Basin',
    outerColor: '#7c2d12',
    innerColor: '#65a30d',
    borderColor: '#431407',
    treeColor: '#22c55e',
  },
]

export function createInitialSaveState(): GameSaveState {
  return {
    hasChosenCharacter: false,
    playerGender: 'boy',
    skinTone: SKIN_TONES[1],
    hairColor: HAIR_COLORS[0],
    equippedHat: 'safari',
    equippedOutfit: 'khaki',
    equippedAccessory: 'none',
    unlockedHats: ['safari'],
    unlockedOutfits: ['khaki'],
    unlockedAccessories: ['none'],
    unlockedDinoOutfits: ['none'],
    dinoOutfitsBySpecies: {},
    unlockedExhibitDecor: [],
    exhibitDecorByPit: {},
    money: 45,
    xp: 0,
    level: 1,
    netLevel: 1,
    maxEggSlots: DEFAULT_EGG_SLOTS,
    eggInventory: [],
    incubators: INITIAL_INCUBATORS.map((slot) => ({ ...slot })),
    dinos: [],
    unlockedSpeciesIds: [],
    customDinos: [],
    totalVisitorsServed: 0,
    totalEggsCaught: 0,
    totalVipVisits: 0,
  }
}

export function getXpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level))
  return 65 + (safeLevel - 1) * 48
}

export function addPlayerXp(
  currentLevel: number,
  currentXp: number,
  gainedXp: number,
): { level: number; xp: number; leveledUp: boolean } {
  let level = Math.max(1, currentLevel)
  let xp = Math.max(0, currentXp) + Math.max(0, gainedXp)
  let leveledUp = false

  while (xp >= getXpForNextLevel(level)) {
    xp -= getXpForNextLevel(level)
    level += 1
    leveledUp = true
  }

  return { level, xp, leveledUp }
}

/**
 * Every 10 seconds, there is a 10% base chance at Level 1 for a visitor wave to arrive,
 * increasing by +2% on every player level up!
 */
export function getVisitorSpawnChancePct(level: number): number {
  const lv = Math.max(1, Math.floor(level))
  return Math.min(95, 10 + (lv - 1) * 2)
}

export function getTierProbabilitiesForLevel(level: number): Record<RarityTier, number> {
  const lv = Math.max(1, Math.floor(level))

  let raw: Record<RarityTier, number>
  if (lv === 1) {
    raw = { common: 85, rare: 15, epic: 0, legendary: 0, mythic: 0 }
  } else if (lv === 2) {
    raw = { common: 70, rare: 30, epic: 0, legendary: 0, mythic: 0 }
  } else if (lv === 3) {
    raw = { common: 54, rare: 34, epic: 12, legendary: 0, mythic: 0 }
  } else if (lv === 4) {
    raw = { common: 42, rare: 36, epic: 22, legendary: 0, mythic: 0 }
  } else if (lv === 5) {
    raw = { common: 30, rare: 32, epic: 26, legendary: 12, mythic: 0 }
  } else if (lv === 6) {
    raw = { common: 22, rare: 27, epic: 29, legendary: 22, mythic: 0 }
  } else if (lv === 7) {
    raw = { common: 15, rare: 21, epic: 30, legendary: 25, mythic: 9 }
  } else if (lv === 8) {
    raw = { common: 11, rare: 15, epic: 29, legendary: 28, mythic: 17 }
  } else if (lv === 9) {
    raw = { common: 8, rare: 11, epic: 27, legendary: 31, mythic: 23 }
  } else {
    raw = { common: 5, rare: 8, epic: 25, legendary: 34, mythic: 28 }
  }

  const tiers: RarityTier[] = ['common', 'rare', 'epic', 'legendary', 'mythic']
  for (const t of tiers) {
    const hasEligible = DINO_SPECIES.some((s) => s.rarity === t && s.minLevel <= lv)
    if (!hasEligible) {
      raw[t] = 0
    }
  }

  const total = tiers.reduce((acc, t) => acc + raw[t], 0) || 1
  return {
    common: raw.common / total,
    rare: raw.rare / total,
    epic: raw.epic / total,
    legendary: raw.legendary / total,
    mythic: raw.mythic / total,
  }
}

export function pickHiddenSpeciesForLevel(level: number, rng: () => number = Math.random): string {
  const lv = Math.max(1, Math.floor(level))
  const probs = getTierProbabilitiesForLevel(lv)
  const roll = rng()

  const tiers: RarityTier[] = ['common', 'rare', 'epic', 'legendary', 'mythic']
  let cumulative = 0
  let chosenTier: RarityTier = 'common'
  for (const tier of tiers) {
    cumulative += probs[tier]
    if (roll <= cumulative && probs[tier] > 0) {
      chosenTier = tier
      break
    }
  }

  const eligible = DINO_SPECIES.filter((s) => s.rarity === chosenTier && s.minLevel <= lv)
  const pool = eligible.length > 0 ? eligible : DINO_SPECIES.filter((s) => s.minLevel <= 1)
  const index = Math.min(pool.length - 1, Math.floor(rng() * pool.length))
  return pool[index].id
}

export function generateRandomEggSpecks(rng: () => number = Math.random): EggSpeck[] {
  const count = 6 + Math.floor(rng() * 5)
  const specks: EggSpeck[] = []
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2
    const dist = Math.sqrt(rng()) * 0.62
    const nx = Math.cos(angle) * dist * 0.85
    const ny = Math.sin(angle) * dist
    const r = 0.065 + rng() * 0.055
    const color = EGG_SPECK_PALETTE[Math.floor(rng() * EGG_SPECK_PALETTE.length)]
    specks.push({ nx, ny, r, color })
  }
  return specks
}

export function generateWildEgg(level: number, rng: () => number = Math.random): SpeckledEgg {
  const hiddenSpeciesId = pickHiddenSpeciesForLevel(level, rng)
  const specks = generateRandomEggSpecks(rng)
  const uid = `egg_${Date.now().toString(36)}_${Math.floor(rng() * 1e6).toString(36)}`
  return {
    id: uid,
    hiddenSpeciesId,
    specks,
    caughtAt: Date.now(),
  }
}

export function generateRandomizedEggArea(
  worldW: number,
  worldH: number,
  playerLevel: number,
  rng: () => number = Math.random,
): RandomizedEggArea {
  const biome = EGG_AREA_BIOMES[Math.floor(rng() * EGG_AREA_BIOMES.length)]
  const eggCount = 5 + Math.floor(rng() * 3)
  const spawnX = worldW / 2
  const spawnY = worldH - 95

  const minX = 125
  const maxX = worldW - 125
  const minY = 120
  const maxY = worldH - 165

  const eggs: RandomizedEggSpot[] = []
  for (let i = 0; i < eggCount; i++) {
    let placedX = minX + rng() * (maxX - minX)
    let placedY = minY + rng() * (maxY - minY)

    for (let attempt = 0; attempt < 40; attempt++) {
      const cx = minX + rng() * (maxX - minX)
      const cy = minY + rng() * (maxY - minY)
      const farFromSpawn = Math.hypot(cx - spawnX, cy - spawnY) > 135
      const farFromOthers = eggs.every((e) => Math.hypot(cx - e.x, cy - e.y) > 135)
      if (farFromSpawn && farFromOthers) {
        placedX = cx
        placedY = cy
        break
      }
    }

    eggs.push({
      spotIndex: i,
      x: Math.round(placedX),
      y: Math.round(placedY),
      egg: generateWildEgg(playerLevel, rng),
    })
  }

  const props: EggAreaProp[] = []
  const propCount = 12 + Math.floor(rng() * 6)
  const kinds: EggAreaProp['kind'][] = ['tree', 'tree', 'rock', 'fern', 'fern', 'puddle']

  for (let i = 0; i < propCount; i++) {
    const kind = kinds[Math.floor(rng() * kinds.length)]
    for (let attempt = 0; attempt < 25; attempt++) {
      const px = 95 + rng() * (worldW - 190)
      const py = 100 + rng() * (worldH - 200)
      const farFromSpawn = Math.hypot(px - spawnX, py - spawnY) > 95
      const farFromEggs = eggs.every((e) => Math.hypot(px - e.x, py - e.y) > 85)
      const farFromProps = props.every((p) => Math.hypot(px - p.x, py - p.y) > 75)
      if (farFromSpawn && farFromEggs && farFromProps) {
        props.push({
          kind,
          x: Math.round(px),
          y: Math.round(py),
          scale: 0.85 + rng() * 0.35,
        })
        break
      }
    }
  }

  return { biome, eggs, props }
}

export function getCatchChancePct(speciesId: string, netLevel: number): number {
  const species = DINO_BY_ID[speciesId]
  const rarity: RarityTier = species ? species.rarity : 'common'
  const base = RARITY_META[rarity].baseCatchPct
  const net = NET_TIERS.find((n) => n.level === netLevel) ?? NET_TIERS[0]
  return Math.min(98, Math.max(5, base + net.bonusCatchPct))
}

export function canEnterEggArea(
  eggInventoryCount: number,
  maxEggSlots: number = DEFAULT_EGG_SLOTS,
): boolean {
  const cap = Math.max(DEFAULT_EGG_SLOTS, Math.min(MAX_UPGRADEABLE_EGG_SLOTS, maxEggSlots))
  return eggInventoryCount < cap
}

export function getDinoDiet(dino: HatchedDino): DinoDiet {
  if (dino.customConfig) return dino.customConfig.diet
  return DINO_BY_ID[dino.speciesId]?.diet ?? 'herbivore'
}

export function canDinoEatFood(diet: DinoDiet, food: FoodType): boolean {
  if (diet === 'herbivore') return food === 'veggie'
  return food === 'meat'
}

export function isDinoFull(hunger: number, fainted = false): boolean {
  if (fainted) return false
  return hunger >= HUNGER_FULL_THRESHOLD
}

export function canFeedPit(dinosInPit: HatchedDino[]): boolean {
  if (dinosInPit.length === 0) return false
  return dinosInPit.some((d) => d.fainted || !isDinoFull(d.hunger, d.fainted))
}

/**
 * Only non-fainted dinosaurs count as active dinos in the park for visitors!
 */
export function getActiveAwakeDinos(dinos: HatchedDino[]): HatchedDino[] {
  return dinos.filter((d) => !d.fainted)
}

/**
 * Relaxed hunger drain (~0.42/sec). When a dino's belly hits 0, it FAINTs!
 * While fainted, revival feed progress does not drain so the player can nurse it back to 100%.
 */
export function drainDinoHunger(dinos: HatchedDino[], deltaSeconds: number): HatchedDino[] {
  if (dinos.length === 0 || deltaSeconds <= 0) return dinos
  const drain = deltaSeconds * 0.42
  return dinos.map((d) => {
    if (d.fainted) return d
    const nextHunger = Math.max(0, d.hunger - drain)
    return {
      ...d,
      hunger: nextHunger,
      fainted: nextHunger <= 0,
    }
  })
}

/**
 * Feeds a single dino:
 * - Normal awake dino: gains `normalAmount` (default +48) up to 100.
 * - Fainted dino: requires EXTRA food (each feeding only restores ~45% of normal, i.e., +22 -> 5 feeds from 0% to 100%).
 *   Once it hits 100% full, `fainted` resets to `false` and returns to normal hunger & feeding levels!
 */
export function feedSingleDino(
  dino: HatchedDino,
  normalAmount = 48,
  nowMs = Date.now(),
): { dino: HatchedDino; revived: boolean } {
  if (dino.fainted) {
    const reviveGain = Math.max(10, Math.round(normalAmount * 0.45))
    const nextHunger = Math.min(100, dino.hunger + reviveGain)
    const revived = nextHunger >= 100
    return {
      revived,
      dino: {
        ...dino,
        hunger: nextHunger,
        fainted: !revived,
        happyUntilMs: revived ? nowMs + 28000 : dino.happyUntilMs,
      },
    }
  }

  return {
    revived: false,
    dino: {
      ...dino,
      hunger: Math.min(100, dino.hunger + normalAmount),
      happyUntilMs: nowMs + 24000,
    },
  }
}

export function isCustomDinoLabUnlocked(
  unlockedSpeciesIds: string[],
  sandboxUnlockAll: boolean,
): boolean {
  if (sandboxUnlockAll) return true
  return DINO_SPECIES.every((species) => unlockedSpeciesIds.includes(species.id))
}

export function getPitIndexForSpecies(speciesId: string, isCustom = false): number {
  if (isCustom) return CUSTOM_SHOWCASE_PIT_INDEX
  return SPECIES_TO_PIT_INDEX[speciesId] ?? 0
}

export function getEnclosureDinoCount(dinos: HatchedDino[], pitIndex: number): number {
  return dinos.filter((d) => d.pitIndex === pitIndex).length
}

export function isSpeciesEnclosureFull(
  dinos: HatchedDino[],
  speciesId: string,
  isCustom = false,
): boolean {
  const pitIdx = getPitIndexForSpecies(speciesId, isCustom)
  return getEnclosureDinoCount(dinos, pitIdx) >= MAX_DINOS_PER_PIT
}

export function getDinoSellPrice(speciesId: string, customTicketValue?: number): number {
  const base =
    typeof customTicketValue === 'number'
      ? customTicketValue
      : (DINO_BY_ID[speciesId]?.baseTicketValue ?? 6)
  return Math.max(15, Math.round(base * 4))
}

export function getVisitorWaveSize(
  unlockedSpeciesCount: number,
  hasAnyAwakeDinoInPark: boolean,
): number {
  if (!hasAnyAwakeDinoInPark) return 0
  const count = Math.max(1, unlockedSpeciesCount)
  if (count <= 2) return 1
  if (count <= 5) return 2
  if (count <= 9) return 3
  if (count <= 13) return 4
  if (count <= 17) return 5
  return 6
}

export function getDinoTicketValue(dino: HatchedDino, nowMs: number): number {
  if (dino.fainted) return 0
  const base = dino.customConfig
    ? dino.customConfig.ticketValue
    : (DINO_BY_ID[dino.speciesId]?.baseTicketValue ?? 6)

  if (dino.hunger < 25) {
    return Math.max(2, Math.round(base * 0.7))
  }
  const wellFedBoost = dino.hunger >= 75 || dino.happyUntilMs > nowMs ? 1.2 : 1.0
  return Math.max(3, Math.round(base * wellFedBoost))
}

export function normalizeSaveState(
  candidate: Partial<GameSaveState> | null | undefined,
): GameSaveState {
  const base = createInitialSaveState()
  if (!candidate) return base

  const maxEggSlots =
    typeof candidate.maxEggSlots === 'number'
      ? Math.max(
          DEFAULT_EGG_SLOTS,
          Math.min(MAX_UPGRADEABLE_EGG_SLOTS, Math.floor(candidate.maxEggSlots)),
        )
      : base.maxEggSlots

  const incubators = INITIAL_INCUBATORS.map((defSlot, idx) => {
    const saved = Array.isArray(candidate.incubators) ? candidate.incubators[idx] : undefined
    if (!saved) return { ...defSlot }
    return {
      ...defSlot,
      ...saved,
      index: idx,
      buyCost: defSlot.buyCost,
    }
  })

  const rawDinos = Array.isArray(candidate.dinos) ? candidate.dinos : []
  const perPitCount = new Map<number, number>()
  const dinos: HatchedDino[] = []
  for (const d of rawDinos) {
    const pitIndex = getPitIndexForSpecies(d.speciesId, Boolean(d.customConfig))
    const currentCount = perPitCount.get(pitIndex) ?? 0
    if (currentCount >= MAX_DINOS_PER_PIT) continue
    perPitCount.set(pitIndex, currentCount + 1)
    const hunger = typeof d.hunger === 'number' ? Math.max(0, Math.min(100, d.hunger)) : 75
    dinos.push({
      ...d,
      pitIndex,
      hunger,
      fainted: typeof d.fainted === 'boolean' ? d.fainted : hunger <= 0,
    })
  }

  const rawDecorMap =
    candidate.exhibitDecorByPit && typeof candidate.exhibitDecorByPit === 'object'
      ? (candidate.exhibitDecorByPit as Record<number, ExhibitDecorId[]>)
      : {}

  return {
    ...base,
    ...candidate,
    skinTone: typeof candidate.skinTone === 'string' ? candidate.skinTone : base.skinTone,
    hairColor: typeof candidate.hairColor === 'string' ? candidate.hairColor : base.hairColor,
    equippedAccessory: candidate.equippedAccessory ?? base.equippedAccessory,
    unlockedHats: Array.isArray(candidate.unlockedHats) ? candidate.unlockedHats : base.unlockedHats,
    unlockedOutfits: Array.isArray(candidate.unlockedOutfits)
      ? candidate.unlockedOutfits
      : base.unlockedOutfits,
    unlockedAccessories: Array.isArray(candidate.unlockedAccessories)
      ? candidate.unlockedAccessories
      : base.unlockedAccessories,
    unlockedDinoOutfits: Array.isArray(candidate.unlockedDinoOutfits)
      ? candidate.unlockedDinoOutfits
      : base.unlockedDinoOutfits,
    dinoOutfitsBySpecies:
      candidate.dinoOutfitsBySpecies && typeof candidate.dinoOutfitsBySpecies === 'object'
        ? candidate.dinoOutfitsBySpecies
        : base.dinoOutfitsBySpecies,
    unlockedExhibitDecor: Array.isArray(candidate.unlockedExhibitDecor)
      ? candidate.unlockedExhibitDecor
      : base.unlockedExhibitDecor,
    exhibitDecorByPit: rawDecorMap,
    maxEggSlots,
    eggInventory: Array.isArray(candidate.eggInventory)
      ? candidate.eggInventory.slice(0, maxEggSlots)
      : base.eggInventory,
    incubators,
    dinos,
    unlockedSpeciesIds: Array.isArray(candidate.unlockedSpeciesIds)
      ? candidate.unlockedSpeciesIds
      : base.unlockedSpeciesIds,
    customDinos: Array.isArray(candidate.customDinos) ? candidate.customDinos : base.customDinos,
  }
}

export function encodeSaveBackup(state: GameSaveState): string {
  const json = JSON.stringify({ v: 4, state })
  const bytes = new TextEncoder().encode(json)
  let binary = ''
  for (const b of bytes) {
    binary += String.fromCharCode(b)
  }
  return btoa(binary)
}

export function decodeSaveBackup(code: string): GameSaveState | null {
  try {
    const trimmed = code.trim()
    if (!trimmed) return null
    const binary = atob(trimmed)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    const json = new TextDecoder().decode(bytes)
    const parsed = JSON.parse(json) as { v?: number; state?: Partial<GameSaveState> }
    const candidate = parsed?.state ?? (parsed as unknown as Partial<GameSaveState>)
    if (!candidate || typeof candidate.money !== 'number' || typeof candidate.level !== 'number') {
      return null
    }
    return normalizeSaveState(candidate)
  } catch {
    return null
  }
}

export function verifyParentPin(enteredPin: string, savedPin: string): boolean {
  return enteredPin.trim() === savedPin.trim()
}
