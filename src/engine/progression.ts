import {
  DINO_BY_ID,
  DINO_SPECIES,
  EGG_SPECK_PALETTE,
  INITIAL_INCUBATORS,
  MAX_DINOS_PER_PIT,
  MAX_EGG_INVENTORY,
  EXHIBIT_PIT_COUNT,
  NET_TIERS,
  RARITY_META,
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

export function createInitialSaveState(): GameSaveState {
  return {
    hasChosenCharacter: false,
    playerGender: 'boy',
    equippedHat: 'safari',
    equippedOutfit: 'khaki',
    unlockedHats: ['safari'],
    unlockedOutfits: ['khaki'],
    money: 60,
    xp: 0,
    level: 1,
    netLevel: 1,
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
  return 60 + (safeLevel - 1) * 45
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
 * Computes normalized probability weights (summing to 1) across rarity tiers for a given player level.
 * Rules from design spec:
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

  // Zero out any tier that has no eligible species at this level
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
  const count = 6 + Math.floor(rng() * 5) // 6..10 specks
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

export function getCatchChancePct(speciesId: string, netLevel: number): number {
  const species = DINO_BY_ID[speciesId]
  const rarity: RarityTier = species ? species.rarity : 'common'
  const base = RARITY_META[rarity].baseCatchPct
  const net = NET_TIERS.find((n) => n.level === netLevel) ?? NET_TIERS[0]
  return Math.min(98, Math.max(5, base + net.bonusCatchPct))
}

export function canEnterEggArea(eggInventoryCount: number): boolean {
  return eggInventoryCount < MAX_EGG_INVENTORY
}

export function canDinoEatFood(diet: DinoDiet, food: FoodType): boolean {
  if (diet === 'herbivore') return food === 'veggie'
  return food === 'meat'
}

export function isCustomDinoLabUnlocked(
  unlockedSpeciesIds: string[],
  sandboxUnlockAll: boolean,
): boolean {
  if (sandboxUnlockAll) return true
  return DINO_SPECIES.every((species) => unlockedSpeciesIds.includes(species.id))
}

export function choosePitForNewDino(
  existingDinos: HatchedDino[],
  speciesKey: string,
): number {
  // First prefer a pit that already houses the same species and has room
  for (let p = 0; p < EXHIBIT_PIT_COUNT; p++) {
    const inPit = existingDinos.filter((d) => d.pitIndex === p)
    const sameSpecies = inPit.some((d) => (d.customConfig ? d.customConfig.id : d.speciesId) === speciesKey)
    if (sameSpecies && inPit.length < MAX_DINOS_PER_PIT) {
      return p
    }
  }
  // Next prefer an empty pit
  for (let p = 0; p < EXHIBIT_PIT_COUNT; p++) {
    const inPit = existingDinos.filter((d) => d.pitIndex === p)
    if (inPit.length === 0) {
      return p
    }
  }
  // Next prefer any pit with capacity < MAX_DINOS_PER_PIT
  for (let p = 0; p < EXHIBIT_PIT_COUNT; p++) {
    const inPit = existingDinos.filter((d) => d.pitIndex === p)
    if (inPit.length < MAX_DINOS_PER_PIT) {
      return p
    }
  }
  // Fallback: least crowded pit
  let bestPit = 0
  let bestCount = Infinity
  for (let p = 0; p < EXHIBIT_PIT_COUNT; p++) {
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
    : (DINO_BY_ID[dino.speciesId]?.baseTicketValue ?? 15)
  const happyMultiplier = dino.happyUntilMs > nowMs ? 1.5 : 1.0
  return Math.round(base * happyMultiplier)
}

export function encodeSaveBackup(state: GameSaveState): string {
  const json = JSON.stringify({ v: 1, state })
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
    const base = createInitialSaveState()
    return {
      ...base,
      ...candidate,
      eggInventory: Array.isArray(candidate.eggInventory)
        ? candidate.eggInventory.slice(0, MAX_EGG_INVENTORY)
        : base.eggInventory,
      incubators: Array.isArray(candidate.incubators) && candidate.incubators.length === 4
        ? candidate.incubators
        : base.incubators,
      dinos: Array.isArray(candidate.dinos) ? candidate.dinos : base.dinos,
      unlockedSpeciesIds: Array.isArray(candidate.unlockedSpeciesIds)
        ? candidate.unlockedSpeciesIds
        : base.unlockedSpeciesIds,
      customDinos: Array.isArray(candidate.customDinos) ? candidate.customDinos : base.customDinos,
    }
  } catch {
    return null
  }
}

export function verifyParentPin(enteredPin: string, savedPin: string): boolean {
  return enteredPin.trim() === savedPin.trim()
}
