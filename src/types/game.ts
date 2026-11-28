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

export type ExhibitDecorId =
  | 'palm_tree'
  | 'flowers'
  | 'mini_volcano'
  | 'amber_fossil'
  | 'bouncy_ball'
  | 'waterfall'
  | 'stone_arch'
  | 'gold_trophy'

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
  /** 0 = empty belly, 100 = completely full */
  hunger: number
  /** True when belly reached 0; requires extra food to reach 100% and wake back up */
  fainted: boolean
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
  unlockedDinoOutfits: DinoOutfitId[]
  /** Equipped dino outfit keyed by speciesId OR customConfig.id */
  dinoOutfitsBySpecies: Record<string, DinoOutfitId>
  /** Unlocked exhibit decorations & placed decorations per pitIndex */
  unlockedExhibitDecor: ExhibitDecorId[]
  exhibitDecorByPit: Record<number, ExhibitDecorId[]>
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
