import { describe, expect, it } from 'vitest'
import { DINO_SPECIES, EXHIBIT_PLOTS, HUNGER_FULL_THRESHOLD } from '../data/dinos'
import {
  addPlayerXp,
  canDinoEatFood,
  canEnterEggArea,
  canFeedPit,
  choosePitForNewDino,
  createInitialSaveState,
  decodeSaveBackup,
  drainDinoHunger,
  encodeSaveBackup,
  generateRandomizedEggArea,
  generateWildEgg,
  getCatchChancePct,
  getDinoTicketValue,
  getTierProbabilitiesForLevel,
  isCustomDinoLabUnlocked,
  isDinoFull,
  pickHiddenSpeciesForLevel,
  verifyParentPin,
} from './progression'

describe('Dino Zoo Tycoon v1.1 progression & mechanics', () => {
  it('has 20 balanced species (10 Herbivores + 10 Carnivores)', () => {
    expect(DINO_SPECIES.length).toBe(20)
    expect(DINO_SPECIES.filter((s) => s.diet === 'herbivore').length).toBe(10)
    expect(DINO_SPECIES.filter((s) => s.diet === 'carnivore').length).toBe(10)
  })

  it('blocks high-tier dinosaurs like T-Rex at Level 1', () => {
    const lv1Probs = getTierProbabilitiesForLevel(1)
    expect(lv1Probs.epic).toBe(0)
    expect(lv1Probs.legendary).toBe(0)
    expect(lv1Probs.mythic).toBe(0)

    for (let i = 0; i < 200; i++) {
      const speciesId = pickHiddenSpeciesForLevel(1, () => i / 200)
      expect(speciesId).not.toBe('trex')
      expect(speciesId).not.toBe('spinosaurus')
    }
  })

  it('reduces Common egg odds as player level rises and reduces Rare odds at really high levels', () => {
    const lv1 = getTierProbabilitiesForLevel(1)
    const lv4 = getTierProbabilitiesForLevel(4)
    const lv7 = getTierProbabilitiesForLevel(7)
    const lv10 = getTierProbabilitiesForLevel(10)

    expect(lv4.common).toBeLessThan(lv1.common)
    expect(lv7.common).toBeLessThan(lv4.common)
    expect(lv10.common).toBeLessThan(lv7.common)
    expect(lv10.rare).toBeLessThan(lv4.rare)
    expect(lv10.mythic).toBeGreaterThan(0.2)
  })

  it('scales egg catch chance up with net upgrades and down with higher dinosaur rarity', () => {
    const commonNet1 = getCatchChancePct('parasaurolophus', 1)
    const commonNet5 = getCatchChancePct('parasaurolophus', 5)
    const mythicNet1 = getCatchChancePct('spinosaurus', 1)
    const mythicNet5 = getCatchChancePct('spinosaurus', 5)

    expect(commonNet5).toBeGreaterThan(commonNet1)
    expect(mythicNet5).toBeGreaterThan(mythicNet1)
    expect(commonNet1).toBeGreaterThan(mythicNet1)
  })

  it('generates randomized colored specks and randomizes the wild egg area layout on each visit', () => {
    let seed = 0.123
    const rng = () => {
      seed = (seed * 9301 + 49297) % 233280
      return seed / 233280
    }
    const eggA = generateWildEgg(5, rng)
    const eggB = generateWildEgg(5, rng)
    expect(JSON.stringify(eggA.specks)).not.toEqual(JSON.stringify(eggB.specks))

    const area1 = generateRandomizedEggArea(1080, 740, 3, rng)
    const area2 = generateRandomizedEggArea(1080, 740, 3, rng)
    expect(area1.eggs.length).toBeGreaterThanOrEqual(5)
    expect(area1.eggs.length).toBeLessThanOrEqual(7)
    const coords1 = area1.eggs.map((e) => `${e.x},${e.y}`).join('|')
    const coords2 = area2.eggs.map((e) => `${e.x},${e.y}`).join('|')
    expect(coords1).not.toEqual(coords2)
  })

  it('supports upgradeable egg inventory slots from 3 up to 5 total', () => {
    expect(canEnterEggArea(2, 3)).toBe(true)
    expect(canEnterEggArea(3, 3)).toBe(false)
    expect(canEnterEggArea(3, 4)).toBe(true)
    expect(canEnterEggArea(4, 4)).toBe(false)
    expect(canEnterEggArea(4, 5)).toBe(true)
    expect(canEnterEggArea(5, 5)).toBe(false)
  })

  it('routes herbivores to Herbivore Valley (0..5) and carnivores to Carnivore Canyon (6..11)', () => {
    const unlockedPits = [0, 1, 6, 7]
    const herbPit = choosePitForNewDino([], unlockedPits, 'herbivore', 'triceratops')
    const carnPit = choosePitForNewDino([], unlockedPits, 'carnivore', 'velociraptor')
    expect(EXHIBIT_PLOTS[herbPit].section).toBe('herbivore')
    expect(EXHIBIT_PLOTS[carnPit].section).toBe('carnivore')
  })

  it('drains dinosaur hunger over time and blocks feeding once dinos are full', () => {
    expect(isDinoFull(HUNGER_FULL_THRESHOLD)).toBe(true)
    expect(isDinoFull(60)).toBe(false)

    const fullDino = {
      id: 'd1',
      speciesId: 'triceratops',
      pitIndex: 0,
      hatchedAt: Date.now(),
      happyUntilMs: 0,
      hunger: 100,
    }
    expect(canFeedPit([fullDino])).toBe(false)

    const afterDrain = drainDinoHunger([fullDino], 40)
    expect(afterDrain[0].hunger).toBeLessThan(70)
    expect(canFeedPit(afterDrain)).toBe(true)

    const starvingDino = { ...fullDino, hunger: 10 }
    expect(getDinoTicketValue(starvingDino, Date.now())).toBeLessThan(
      getDinoTicketValue(fullDino, Date.now()),
    )
  })

  it('enforces vegetarian vs carnivore diet rules', () => {
    expect(canDinoEatFood('herbivore', 'veggie')).toBe(true)
    expect(canDinoEatFood('herbivore', 'meat')).toBe(false)
    expect(canDinoEatFood('carnivore', 'meat')).toBe(true)
    expect(canDinoEatFood('carnivore', 'veggie')).toBe(false)
  })

  it('unlocks Custom Dino Lab only when all 20 species are unlocked or sandbox toggle is active', () => {
    expect(isCustomDinoLabUnlocked(['parasaurolophus', 'triceratops'], false)).toBe(false)
    expect(isCustomDinoLabUnlocked(['parasaurolophus'], true)).toBe(true)
    const allIds = DINO_SPECIES.map((s) => s.id)
    expect(isCustomDinoLabUnlocked(allIds, false)).toBe(true)
  })

  it('round-trips Base64 save backup codes with new v1.1 fields and validates parent PIN', () => {
    const state = createInitialSaveState()
    state.money = 420
    state.level = 5
    state.maxEggSlots = 5
    state.unlockedPits = [0, 1, 6, 7]
    state.playerGender = 'girl'
    state.equippedAccessory = 'jetpack'

    const encoded = encodeSaveBackup(state)
    const decoded = decodeSaveBackup(encoded)
    expect(decoded).not.toBeNull()
    expect(decoded?.money).toBe(420)
    expect(decoded?.maxEggSlots).toBe(5)
    expect(decoded?.unlockedPits).toEqual([0, 1, 6, 7])
    expect(decoded?.equippedAccessory).toBe('jetpack')
    expect(decodeSaveBackup('not-a-valid-save-code')).toBeNull()

    expect(verifyParentPin('1234', '1234')).toBe(true)
    expect(verifyParentPin('9999', '1234')).toBe(false)
  })

  it('levels up smoothly when earning XP', () => {
    const res = addPlayerXp(1, 0, 80)
    expect(res.leveledUp).toBe(true)
    expect(res.level).toBe(2)
  })
})
