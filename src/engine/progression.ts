import {
  DEFAULT_EGG_SLOTS,
  DINO_BY_ID,
  DINO_SPECIES,
  EGG_SPECK_PALETTE,
  EXHIBIT_PLOTS,
  HAIR_COLORS,
  HUNGER_FULL_THRESHOLD,
  INITIAL_INCUBATORS,
  MAX_DINOS_PER_PIT,
  MAX_UPGRADEABLE_EGG_SLOTS,
  NET_TIERS,
  RARITY_META,
  SKIN_TONES,
} from '../data/dinos'
import type {
  DinoDiet,
  EggSpeck,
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
    money: 45,
    xp: 0,
    level: 1,
    netLevel: 1,
    maxEggSlots: DEFAULT_EGG_SLOTS,
    eggInventory: [],
    incubators: INITIAL_INCUBATORS.map((slot) => ({ ...slot })),
    unlockedPits: EXHIBIT_PLOTS.filter((p) => p.defaultUnlocked).map((p) => p.index),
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
 * Normalized probability weights across rarity tiers for a given player level.
 * - Level 1 cannot get high tier dinos (Epic, Legendary like T-Rex, Mythic = 0%).
 * - Higher player level -> lower chance to get Common eggs.
 * - Really high player level -> Rare eggs also become less common than at mid levels.
 */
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

/**
 * Procedurally generates a fresh randomized Wild Egg Area on every visit:
 * - Randomized biome theme
 * - 5 to 7 non-overlapping wild egg nests scattered anywhere in the clearing
 * - Randomized jungle trees, mossy boulders, ferns, and puddles
 */
export function generateRandomizedEggArea(
  worldW: number,
  worldH: number,
  playerLevel: number,
  rng: () => number = Math.random,
): RandomizedEggArea {
  const biome = EGG_AREA_BIOMES[Math.floor(rng() * EGG_AREA_BIOMES.length)]
  const eggCount = 5 + Math.floor(rng() * 3) // 5..7 eggs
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

export function isDinoFull(hunger: number): boolean {
  return hunger >= HUNGER_FULL_THRESHOLD
}

export function canFeedPit(dinosInPit: HatchedDino[]): boolean {
  if (dinosInPit.length === 0) return false
  return dinosInPit.some((d) => !isDinoFull(d.hunger))
}

export function drainDinoHunger(dinos: HatchedDino[], deltaSeconds: number): HatchedDino[] {
  if (dinos.length === 0 || deltaSeconds <= 0) return dinos
  const drain = deltaSeconds * 0.95
  return dinos.map((d) => ({
    ...d,
    hunger: Math.max(0, d.hunger - drain),
  }))
}

export function isCustomDinoLabUnlocked(
  unlockedSpeciesIds: string[],
  sandboxUnlockAll: boolean,
): boolean {
  if (sandboxUnlockAll) return true
  return DINO_SPECIES.every((species) => unlockedSpeciesIds.includes(species.id))
}

/**
 * Routes Herbivores into Herbivore Valley (pits 0..5) and Carnivores into Carnivore Canyon (pits 6..11),
 * choosing only among the player's unlocked exhibit pits for that section.
 */
export function choosePitForNewDino(
  existingDinos: HatchedDino[],
  unlockedPits: number[],
  diet: DinoDiet,
  speciesKey: string,
): number {
  const sectionPlots = EXHIBIT_PLOTS.filter((p) => p.section === diet)
  const unlockedSectionIndices = sectionPlots
    .filter((p) => unlockedPits.includes(p.index))
    .map((p) => p.index)

  const candidates =
    unlockedSectionIndices.length > 0 ? unlockedSectionIndices : [sectionPlots[0].index]

  // 1. Prefer a pit in this section that already houses the same species and has room
  for (const p of candidates) {
    const inPit = existingDinos.filter((d) => d.pitIndex === p)
    const sameSpecies = inPit.some(
      (d) => (d.customConfig ? d.customConfig.id : d.speciesId) === speciesKey,
    )
    if (sameSpecies && inPit.length < MAX_DINOS_PER_PIT) {
      return p
    }
  }

  // 2. Prefer an empty unlocked pit in this section
  for (const p of candidates) {
    const inPit = existingDinos.filter((d) => d.pitIndex === p)
    if (inPit.length === 0) {
      return p
    }
  }

  // 3. Prefer any unlocked pit in this section with capacity < MAX_DINOS_PER_PIT
  for (const p of candidates) {
    const inPit = existingDinos.filter((d) => d.pitIndex === p)
    if (inPit.length < MAX_DINOS_PER_PIT) {
      return p
    }
  }

  // 4. Fallback: least crowded unlocked pit in this section
  let bestPit = candidates[0]
  let bestCount = Infinity
  for (const p of candidates) {
    const count = existingDinos.filter((d) => d.pitIndex === p).length
    if (count < bestCount) {
      bestCount = count
      bestPit = p
    }
  }
  return bestPit
}

export function getDinoTicketValue(dino: HatchedDino, nowMs: number): number {
  const base = dino.customConfig
    ? dino.customConfig.ticketValue
    : (DINO_BY_ID[dino.speciesId]?.baseTicketValue ?? 6)

  if (dino.hunger < 25) {
    return Math.max(2, Math.round(base * 0.7))
  }
  const wellFedBoost = dino.hunger >= 75 || dino.happyUntilMs > nowMs ? 1.2 : 1.0
  return Math.max(3, Math.round(base * wellFedBoost))
}

export function normalizeSaveState(candidate: Partial<GameSaveState> | null | undefined): GameSaveState {
  const base = createInitialSaveState()
  if (!candidate) return base

  const maxEggSlots =
    typeof candidate.maxEggSlots === 'number'
      ? Math.max(DEFAULT_EGG_SLOTS, Math.min(MAX_UPGRADEABLE_EGG_SLOTS, Math.floor(candidate.maxEggSlots)))
      : base.maxEggSlots

  const unlockedPitsRaw = Array.isArray(candidate.unlockedPits)
    ? candidate.unlockedPits.filter((idx) => typeof idx === 'number' && idx >= 0 && idx < EXHIBIT_PLOTS.length)
    : base.unlockedPits
  const unlockedPitsSet = new Set<number>([0, 6, ...unlockedPitsRaw])
  const unlockedPits = Array.from(unlockedPitsSet).sort((a, b) => a - b)

  // Merge incubators cleanly even if migrating from 4 pods (v1.0.0) -> 6 lab pods (v1.1.0)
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

  // Migrate dinos to ensure hunger field exists and every dino lives in its proper diet wing
  const rawDinos = Array.isArray(candidate.dinos) ? candidate.dinos : []
  const dinos: HatchedDino[] = rawDinos.map((d) => {
    const diet = getDinoDiet(d)
    const plot = EXHIBIT_PLOTS[d.pitIndex]
    const validPit =
      plot && plot.section === diet && unlockedPits.includes(d.pitIndex)
        ? d.pitIndex
        : diet === 'herbivore'
          ? 0
          : 6
    return {
      ...d,
      pitIndex: validPit,
      hunger: typeof d.hunger === 'number' ? Math.max(0, Math.min(100, d.hunger)) : 75,
    }
  })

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
    maxEggSlots,
    eggInventory: Array.isArray(candidate.eggInventory)
      ? candidate.eggInventory.slice(0, maxEggSlots)
      : base.eggInventory,
    incubators,
    unlockedPits,
    dinos,
    unlockedSpeciesIds: Array.isArray(candidate.unlockedSpeciesIds)
      ? candidate.unlockedSpeciesIds
      : base.unlockedSpeciesIds,
    customDinos: Array.isArray(candidate.customDinos) ? candidate.customDinos : base.customDinos,
  }
}

export function encodeSaveBackup(state: GameSaveState): string {
  const json = JSON.stringify({ v: 2, state })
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
