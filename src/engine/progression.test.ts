import { describe, expect, it } from 'vitest'
import {
  DINO_OUTFITS,
  DINO_SPECIES,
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
  generateRandomizedEggArea,
  generateWildEgg,
  getCatchChancePct,
  getDinoSellPrice,
  getDinoTicketValue,
  getPitIndexForSpecies,
  getTierProbabilitiesForLevel,
  getVisitorWaveSize,
  isCustomDinoLabUnlocked,
  isDinoFull,
  isSpeciesEnclosureFull,
  pickHiddenSpeciesForLevel,
  verifyParentPin,
} from './progression'

describe('Dino Zoo Tycoon v1.2 progression & mechanics', () => {
  it('assigns 10 Herbivore enclosures (0..9) + 10 Carnivore enclosures (10..19) with each dino having its own spot', () => {
    expect(DINO_SPECIES.length).toBe(20)
    const herbPlots = EXHIBIT_PLOTS.filter((p) => p.section === 'herbivore')
    const carnPlots = EXHIBIT_PLOTS.filter((p) => p.section === 'carnivore')
    expect(herbPlots.length).toBe(10)
    expect(carnPlots.length).toBe(10)

    const assignedIndices = new Set(DINO_SPECIES.map((s) => getPitIndexForSpecies(s.id)))
    expect(assignedIndices.size).toBe(20)
    expect(getPitIndexForSpecies('triceratops')).toBeLessThan(10)
    expect(getPitIndexForSpecies('trex')).toBeGreaterThanOrEqual(10)
    expect(getPitIndexForSpecies('trex')).toBeLessThan(20)
  })

  it('enforces a max of 3 of the same dino in an enclosure and computes sell values', () => {
    const pitIdx = getPitIndexForSpecies('triceratops')
    const twoTri = [
      { id: '1', speciesId: 'triceratops', pitIndex: pitIdx, hatchedAt: 1, happyUntilMs: 0, hunger: 80 },
      { id: '2', speciesId: 'triceratops', pitIndex: pitIdx, hatchedAt: 2, happyUntilMs: 0, hunger: 80 },
    ]
    expect(isSpeciesEnclosureFull(twoTri, 'triceratops')).toBe(false)

    const threeTri = [
      ...twoTri,
      { id: '3', speciesId: 'triceratops', pitIndex: pitIdx, hatchedAt: 3, happyUntilMs: 0, hunger: 80 },
    ]
    expect(threeTri.length).toBe(MAX_DINOS_PER_PIT)
    expect(isSpeciesEnclosureFull(threeTri, 'triceratops')).toBe(true)

    expect(getDinoSellPrice('triceratops')).toBeGreaterThan(getDinoSellPrice('parasaurolophus'))
    expect(getDinoSellPrice('giganotosaurus')).toBeGreaterThan(getDinoSellPrice('trex'))
  })

  it('scales 30-second visitor wave size up as more unique dinos are unlocked', () => {
    expect(getVisitorWaveSize(0, false)).toBe(0)
    expect(getVisitorWaveSize(1, true)).toBe(1)
    expect(getVisitorWaveSize(4, true)).toBe(2)
    expect(getVisitorWaveSize(8, true)).toBe(3)
    expect(getVisitorWaveSize(12, true)).toBe(4)
    expect(getVisitorWaveSize(16, true)).toBe(5)
    expect(getVisitorWaveSize(20, true)).toBe(6)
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

  it('randomizes wild egg specks and Egg Area layouts every visit', () => {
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
    expect(area1.eggs.map((e) => `${e.x},${e.y}`).join('|')).not.toEqual(
      area2.eggs.map((e) => `${e.x},${e.y}`).join('|'),
    )
  })

  it('supports upgradeable egg inventory slots from 3 up to 5 total', () => {
    expect(canEnterEggArea(3, 3)).toBe(false)
    expect(canEnterEggArea(3, 4)).toBe(true)
    expect(canEnterEggArea(4, 5)).toBe(true)
    expect(canEnterEggArea(5, 5)).toBe(false)
  })

  it('drains dinosaur hunger slowly and blocks feeding once full', () => {
    expect(isDinoFull(HUNGER_FULL_THRESHOLD)).toBe(true)
    const fullDino = {
      id: 'd1',
      speciesId: 'triceratops',
      pitIndex: getPitIndexForSpecies('triceratops'),
      hatchedAt: Date.now(),
      happyUntilMs: 0,
      hunger: 100,
    }
    expect(canFeedPit([fullDino])).toBe(false)

    // After 60 seconds, hunger drains gently (~25 pts) instead of dropping fast
    const after60s = drainDinoHunger([fullDino], 60)
    expect(after60s[0].hunger).toBeGreaterThan(65)
    expect(after60s[0].hunger).toBeLessThan(85)
    expect(canFeedPit(after60s)).toBe(true)

    const starving = { ...fullDino, hunger: 10 }
    expect(getDinoTicketValue(starving, Date.now())).toBeLessThan(
      getDinoTicketValue(fullDino, Date.now()),
    )
  })

  it('enforces vegetarian vs carnivore diet rules and Custom Dino Lab unlock', () => {
    expect(canDinoEatFood('herbivore', 'veggie')).toBe(true)
    expect(canDinoEatFood('herbivore', 'meat')).toBe(false)
    expect(canDinoEatFood('carnivore', 'meat')).toBe(true)
    expect(canDinoEatFood('carnivore', 'veggie')).toBe(false)

    expect(isCustomDinoLabUnlocked(['parasaurolophus'], false)).toBe(false)
    expect(isCustomDinoLabUnlocked(DINO_SPECIES.map((s) => s.id), false)).toBe(true)
  })

  it('round-trips Base64 save backup codes with Dino Outfits and validates parent PIN', () => {
    expect(DINO_OUTFITS.length).toBeGreaterThanOrEqual(8)
    const state = createInitialSaveState()
    state.money = 420
    state.maxEggSlots = 5
    state.unlockedDinoOutfits = ['none', 'crown', 'super_cape']
    state.dinoOutfitsBySpecies = { trex: 'crown', triceratops: 'super_cape' }

    const decoded = decodeSaveBackup(encodeSaveBackup(state))
    expect(decoded?.dinoOutfitsBySpecies.trex).toBe('crown')
    expect(decoded?.unlockedDinoOutfits).toContain('super_cape')
    expect(verifyParentPin('1234', '1234')).toBe(true)
    expect(verifyParentPin('0000', '1234')).toBe(false)
    expect(addPlayerXp(1, 0, 80).level).toBe(2)
  })
})
