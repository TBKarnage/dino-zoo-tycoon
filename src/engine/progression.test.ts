import { describe, expect, it } from 'vitest'
import { DINO_SPECIES } from '../data/dinos'
import {
  addPlayerXp,
  canDinoEatFood,
  canEnterEggArea,
  createInitialSaveState,
  decodeSaveBackup,
  encodeSaveBackup,
  generateWildEgg,
  getCatchChancePct,
  getTierProbabilitiesForLevel,
  isCustomDinoLabUnlocked,
  pickHiddenSpeciesForLevel,
  verifyParentPin,
} from './progression'

describe('Dino Zoo Tycoon progression & mechanics', () => {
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

    // At really high levels, Rare becomes less common than at mid levels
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

  it('generates randomized colored specks so eggs of the same dino look different', () => {
    let seed = 0.123
    const rng = () => {
      seed = (seed * 9301 + 49297) % 233280
      return seed / 233280
    }
    const eggA = generateWildEgg(5, rng)
    const eggB = generateWildEgg(5, rng)
    expect(eggA.specks.length).toBeGreaterThanOrEqual(6)
    expect(JSON.stringify(eggA.specks)).not.toEqual(JSON.stringify(eggB.specks))
  })

  it('locks the Egg Area button when all 3 egg inventory slots are full', () => {
    expect(canEnterEggArea(0)).toBe(true)
    expect(canEnterEggArea(2)).toBe(true)
    expect(canEnterEggArea(3)).toBe(false)
  })

  it('enforces vegetarian vs carnivore diet rules', () => {
    expect(canDinoEatFood('herbivore', 'veggie')).toBe(true)
    expect(canDinoEatFood('herbivore', 'meat')).toBe(false)
    expect(canDinoEatFood('carnivore', 'meat')).toBe(true)
    expect(canDinoEatFood('carnivore', 'veggie')).toBe(false)
  })

  it('unlocks Custom Dino Lab only when all 12 species are unlocked or sandbox toggle is active', () => {
    expect(isCustomDinoLabUnlocked(['parasaurolophus', 'triceratops'], false)).toBe(false)
    expect(isCustomDinoLabUnlocked(['parasaurolophus'], true)).toBe(true)
    const allIds = DINO_SPECIES.map((s) => s.id)
    expect(isCustomDinoLabUnlocked(allIds, false)).toBe(true)
  })

  it('round-trips Base64 save backup codes and validates parent PIN', () => {
    const state = createInitialSaveState()
    state.money = 1234
    state.level = 6
    state.playerGender = 'girl'
    const encoded = encodeSaveBackup(state)
    const decoded = decodeSaveBackup(encoded)
    expect(decoded).not.toBeNull()
    expect(decoded?.money).toBe(1234)
    expect(decoded?.level).toBe(6)
    expect(decoded?.playerGender).toBe('girl')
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
