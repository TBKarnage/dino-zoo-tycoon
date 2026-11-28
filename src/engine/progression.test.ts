import { describe, expect, it } from 'vitest'
import {
  DINO_OUTFITS,
  DINO_SPECIES,
  EXHIBIT_DECORATIONS,
  EXHIBIT_PLOTS,
  HUNGER_FULL_THRESHOLD,
  MAX_DINOS_PER_PIT,
} from '../data/dinos'
import {
  addPlayerXp,
  canDinoEatFood,
  canEnterEggArea,
  canFeedPit,
  createInitialSaveState,
  decodeSaveBackup,
  drainDinoHunger,
  encodeSaveBackup,
  feedSingleDino,
  generateRandomizedEggArea,
  generateWildEgg,
  getActiveAwakeDinos,
  getCatchChancePct,
  getDinoSellPrice,
  getDinoTicketValue,
  getPitIndexForSpecies,
  getTierProbabilitiesForLevel,
  getVisitorSpawnChancePct,
  getVisitorWaveSize,
  isCustomDinoLabUnlocked,
  isDinoFull,
  isSpeciesEnclosureFull,
  pickHiddenSpeciesForLevel,
  verifyParentPin,
} from './progression'

describe('Dino Zoo Tycoon v1.3 progression & mechanics', () => {
  it('calculates 10% base guest chance at Lv.1 and increases by +2% per level up', () => {
    expect(getVisitorSpawnChancePct(1)).toBe(10)
    expect(getVisitorSpawnChancePct(2)).toBe(12)
    expect(getVisitorSpawnChancePct(5)).toBe(18)
    expect(getVisitorSpawnChancePct(10)).toBe(28)
  })

  it('faints dinos at 0 belly, excludes fainted dinos from park visitors, and requires extra food until 100% full to revive', () => {
    let dino = {
      id: 'd1',
      speciesId: 'triceratops',
      pitIndex: getPitIndexForSpecies('triceratops'),
      hatchedAt: Date.now(),
      happyUntilMs: 0,
      hunger: 5,
      fainted: false,
    }

    // Drain to 0 -> faints!
    ;[dino] = drainDinoHunger([dino], 20)
    expect(dino.hunger).toBe(0)
    expect(dino.fainted).toBe(true)

    // Fainted dinos do NOT count as active park dinos and generate $0 ticket value
    expect(getActiveAwakeDinos([dino]).length).toBe(0)
    expect(getDinoTicketValue(dino, Date.now())).toBe(0)
    expect(getVisitorWaveSize(1, getActiveAwakeDinos([dino]).length > 0)).toBe(0)

    // Requires extra feedings (more than normal 2 feedings) to reach 100% and revive!
    expect(canFeedPit([dino])).toBe(true)
    let feedsNeeded = 0
    let revived = false
    while (!revived && feedsNeeded < 10) {
      feedsNeeded += 1
      const res = feedSingleDino(dino, 48, Date.now())
      dino = res.dino
      revived = res.revived
      if (dino.hunger < 100) {
        expect(dino.fainted).toBe(true)
        expect(canFeedPit([dino])).toBe(true)
      }
    }
    expect(feedsNeeded).toBeGreaterThanOrEqual(4)
    expect(dino.hunger).toBe(100)
    expect(dino.fainted).toBe(false)
    expect(getActiveAwakeDinos([dino]).length).toBe(1)
    expect(canFeedPit([dino])).toBe(false)
  })

  it('assigns 10 Herbivore enclosures (0..9) + 10 Carnivore enclosures (10..19)', () => {
    expect(DINO_SPECIES.length).toBe(20)
    expect(EXHIBIT_PLOTS.filter((p) => p.section === 'herbivore').length).toBe(10)
    expect(EXHIBIT_PLOTS.filter((p) => p.section === 'carnivore').length).toBe(10)
    expect(new Set(DINO_SPECIES.map((s) => getPitIndexForSpecies(s.id))).size).toBe(20)
  })

  it('enforces max 3 of the same dino per enclosure and computes sell values', () => {
    const pitIdx = getPitIndexForSpecies('triceratops')
    const threeTri = [1, 2, 3].map((n) => ({
      id: `${n}`,
      speciesId: 'triceratops',
      pitIndex: pitIdx,
      hatchedAt: n,
      happyUntilMs: 0,
      hunger: 80,
      fainted: false,
    }))
    expect(threeTri.length).toBe(MAX_DINOS_PER_PIT)
    expect(isSpeciesEnclosureFull(threeTri, 'triceratops')).toBe(true)
    expect(getDinoSellPrice('giganotosaurus')).toBeGreaterThan(getDinoSellPrice('trex'))
  })

  it('scales visitor wave size up as more unique dinos are unlocked', () => {
    expect(getVisitorWaveSize(0, false)).toBe(0)
    expect(getVisitorWaveSize(1, true)).toBe(1)
    expect(getVisitorWaveSize(8, true)).toBe(3)
    expect(getVisitorWaveSize(20, true)).toBe(6)
  })

  it('blocks high-tier dinosaurs like T-Rex at Level 1 and scales rarity with level', () => {
    const lv1 = getTierProbabilitiesForLevel(1)
    const lv10 = getTierProbabilitiesForLevel(10)
    expect(lv1.legendary).toBe(0)
    expect(lv1.mythic).toBe(0)
    expect(lv10.common).toBeLessThan(lv1.common)
    expect(lv10.rare).toBeLessThan(getTierProbabilitiesForLevel(4).rare)

    for (let i = 0; i < 100; i++) {
      expect(pickHiddenSpeciesForLevel(1, () => i / 100)).not.toBe('trex')
    }
  })

  it('scales catch chance, randomizes wild egg areas, and supports 3-to-5 egg slots', () => {
    expect(getCatchChancePct('parasaurolophus', 5)).toBeGreaterThan(
      getCatchChancePct('parasaurolophus', 1),
    )
    let seed = 0.123
    const rng = () => {
      seed = (seed * 9301 + 49297) % 233280
      return seed / 233280
    }
    const area1 = generateRandomizedEggArea(1080, 740, 3, rng)
    const area2 = generateRandomizedEggArea(1080, 740, 3, rng)
    expect(area1.eggs.map((e) => `${e.x},${e.y}`).join('|')).not.toEqual(
      area2.eggs.map((e) => `${e.x},${e.y}`).join('|'),
    )
    expect(generateWildEgg(2, rng).specks.length).toBeGreaterThanOrEqual(6)
    expect(canEnterEggArea(3, 3)).toBe(false)
    expect(canEnterEggArea(3, 5)).toBe(true)
  })

  it('enforces diets, full threshold, exhibit decor & Base64 save backup round-trip', () => {
    expect(canDinoEatFood('herbivore', 'veggie')).toBe(true)
    expect(canDinoEatFood('carnivore', 'veggie')).toBe(false)
    expect(isDinoFull(HUNGER_FULL_THRESHOLD, false)).toBe(true)
    expect(isDinoFull(HUNGER_FULL_THRESHOLD, true)).toBe(false)
    expect(EXHIBIT_DECORATIONS.length).toBe(8)
    expect(DINO_OUTFITS.length).toBe(9)

    const state = createInitialSaveState()
    state.unlockedExhibitDecor = ['palm_tree', 'mini_volcano']
    state.exhibitDecorByPit = { 0: ['palm_tree', 'mini_volcano'] }
    state.dinoOutfitsBySpecies = { custom_1: 'crown' }
    const decoded = decodeSaveBackup(encodeSaveBackup(state))
    expect(decoded?.exhibitDecorByPit[0]).toEqual(['palm_tree', 'mini_volcano'])
    expect(decoded?.dinoOutfitsBySpecies.custom_1).toBe('crown')
    expect(isCustomDinoLabUnlocked(DINO_SPECIES.map((s) => s.id), false)).toBe(true)
    expect(verifyParentPin('1234', '1234')).toBe(true)
    expect(addPlayerXp(1, 0, 80).level).toBe(2)
  })
})
