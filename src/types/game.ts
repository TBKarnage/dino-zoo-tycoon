export type RarityTier = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic'

export type DinoDiet = 'herbivore' | 'carnivore'

export type DinoFrame =
  | 'crest'
  | 'sprinter'
  | 'tinyrex'
  | 'trihorn'
  | 'raptor'
  | 'plates'
  | 'ankylo'
  | 'carno'
  | 'longneck'
  | 'trex'
  | 'sail'
  | 'claws'
  | 'iguanodon'
  | 'coelophysis'
  | 'frill'
  | 'dome'
  | 'croc'
  | 'allo'
  | 'whiplong'
  | 'giga'

export type DinoSpecialFeature = 'none' | 'crown_spikes' | 'back_plates' | 'feathered_crest' | 'club_tail'

export type DinoOutfitId =
  | 'none'
  | 'bowtie'
  | 'party_hat'
  | 'shades'
  | 'pirate'
  | 'scarf'
  | 'ranger_hat'
  | 'crown'
  | 'super_cape'

export interface DinoSpecies {
  id: string
  name: string
  rarity: RarityTier
  stars: 1 | 2 | 3 | 4 | 5
  diet: DinoDiet
  minLevel: number
  baseTicketValue: number
  incubationSeconds: number
  fact: string
  frame: DinoFrame
  primaryColor: string
  secondaryColor: string
  bellyColor: string
  sizeScale: number
}

export interface EggSpeck {
  nx: number
  ny: number
  r: number
  color: string
}

export interface SpeckledEgg {
  id: string
  hiddenSpeciesId: string
  specks: EggSpeck[]
  caughtAt: number
}

export interface IncubatorSlot {
  index: number
  unlocked: boolean
  buyCost: number
  egg: SpeckledEgg | null
  startedAtMs: number | null
  durationMs: number
  ready: boolean
}

export interface CustomDinoPaymentPreset {
  id: string
  label: string
  ticketValue: number
  badge: string
}

export interface CustomDinoConfig {
  id: string
  name: string
  diet: DinoDiet
  frame: DinoFrame
  specialFeature: DinoSpecialFeature
  primaryColor: string
  secondaryColor: string
  bellyColor: string
  paymentPresetId: string
  ticketValue: number
  fact: string
}

export interface HatchedDino {
  id: string
  speciesId: string
  customConfig?: CustomDinoConfig
  pitIndex: number
  hatchedAt: number
  happyUntilMs: number
  /** 0 = very hungry, 100 = completely full */
  hunger: number
}

export type PlayerGender = 'boy' | 'girl'

export type CosmeticHatId =
  | 'safari'
  | 'snapback'
  | 'fedora'
  | 'tricera'
  | 'goggles'
  | 'beanie'
  | 'cowboy'
  | 'hardhat'
  | 'trex_hood'
  | 'vip_tophat'

export type CosmeticOutfitId =
  | 'khaki'
  | 'camo'
  | 'labcoat'
  | 'ocean'
  | 'medic'
  | 'amber_tech'
  | 'volcano'
  | 'arctic'
  | 'cyber'
  | 'royal'

export type CosmeticAccessoryId =
  | 'none'
  | 'backpack'
  | 'egg_satchel'
  | 'fossil_pack'
  | 'jetpack'
  | 'gold_cape'

export interface CosmeticItem<T extends string> {
  id: T
  name: string
  cost: number
  primaryColor: string
  accentColor: string
  badge: string
}

export interface NetTier {
  level: number
  name: string
  cost: number
  bonusCatchPct: number
  handleColor: string
  rimColor: string
  meshColor: string
}

export interface ExhibitPlotConfig {
  index: number
  section: DinoDiet | 'custom'
  /** Dedicated dinosaur species ID assigned to this enclosure (null for custom showcase) */
  speciesId: string | null
  name: string
}

export interface EggBagUpgrade {
  slots: number
  name: string
  cost: number
}

export interface GameSaveState {
  hasChosenCharacter: boolean
  playerGender: PlayerGender
  skinTone: string
  hairColor: string
  equippedHat: CosmeticHatId
  equippedOutfit: CosmeticOutfitId
  equippedAccessory: CosmeticAccessoryId
  unlockedHats: CosmeticHatId[]
  unlockedOutfits: CosmeticOutfitId[]
  unlockedAccessories: CosmeticAccessoryId[]
  /** Unlocked Dino Outfits & equipped outfit per speciesId (or 'custom') */
  unlockedDinoOutfits: DinoOutfitId[]
  dinoOutfitsBySpecies: Record<string, DinoOutfitId>
  money: number
  xp: number
  level: number
  netLevel: number
  maxEggSlots: number
  eggInventory: SpeckledEgg[]
  incubators: IncubatorSlot[]
  dinos: HatchedDino[]
  unlockedSpeciesIds: string[]
  customDinos: CustomDinoConfig[]
  totalVisitorsServed: number
  totalEggsCaught: number
  totalVipVisits: number
}

export type FeedbackType = 'bug' | 'idea'

export interface FeedbackReport {
  id: string
  type: FeedbackType
  whatHappened: string
  whatDoing: string
  note: string
  createdAt: string
  appVersion: string
}
