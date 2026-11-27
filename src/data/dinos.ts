import type {
  CosmeticHatId,
  CosmeticItem,
  CosmeticOutfitId,
  CustomDinoPaymentPreset,
  DinoFrame,
  DinoSpecialFeature,
  DinoSpecies,
  IncubatorSlot,
  NetTier,
  RarityTier,
} from '../types/game'

export const RARITY_META: Record<
  RarityTier,
  {
    label: string
    stars: 1 | 2 | 3 | 4 | 5
    color: string
    bg: string
    baseCatchPct: number
    hatchXp: number
  }
> = {
  common: {
    label: 'Common',
    stars: 1,
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.16)',
    baseCatchPct: 78,
    hatchXp: 35,
  },
  rare: {
    label: 'Rare',
    stars: 2,
    color: '#3b82f6',
    bg: 'rgba(59, 130, 246, 0.18)',
    baseCatchPct: 58,
    hatchXp: 65,
  },
  epic: {
    label: 'Epic',
    stars: 3,
    color: '#a855f7',
    bg: 'rgba(168, 85, 247, 0.18)',
    baseCatchPct: 40,
    hatchXp: 110,
  },
  legendary: {
    label: 'Legendary',
    stars: 4,
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.2)',
    baseCatchPct: 24,
    hatchXp: 180,
  },
  mythic: {
    label: 'Mythic',
    stars: 5,
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.22)',
    baseCatchPct: 14,
    hatchXp: 280,
  },
}

export const DINO_SPECIES: DinoSpecies[] = [
  // COMMON (1 Star) — Available right at Level 1
  {
    id: 'parasaurolophus',
    name: 'Parasaurolophus',
    rarity: 'common',
    stars: 1,
    diet: 'herbivore',
    minLevel: 1,
    baseTicketValue: 14,
    incubationSeconds: 12,
    fact: 'Its long hollow head crest worked like a giant trombone to honk messages to its herd!',
    frame: 'crest',
    primaryColor: '#34d399',
    secondaryColor: '#059669',
    bellyColor: '#d1fae5',
    sizeScale: 1.0,
  },
  {
    id: 'gallimimus',
    name: 'Gallimimus',
    rarity: 'common',
    stars: 1,
    diet: 'herbivore',
    minLevel: 1,
    baseTicketValue: 15,
    incubationSeconds: 12,
    fact: 'Shaped like a giant speedy ostrich, Gallimimus could sprint up to 30 miles per hour!',
    frame: 'sprinter',
    primaryColor: '#fbbf24',
    secondaryColor: '#d97706',
    bellyColor: '#fef3c7',
    sizeScale: 0.92,
  },
  {
    id: 'compsognathus',
    name: 'Compsognathus',
    rarity: 'common',
    stars: 1,
    diet: 'carnivore',
    minLevel: 1,
    baseTicketValue: 16,
    incubationSeconds: 11,
    fact: 'About the size of a turkey, nimble little Compy chased fast lizards with sharp teeth!',
    frame: 'tinyrex',
    primaryColor: '#84cc16',
    secondaryColor: '#4d7c0f',
    bellyColor: '#ecfccb',
    sizeScale: 0.82,
  },

  // RARE (2 Stars)
  {
    id: 'triceratops',
    name: 'Triceratops',
    rarity: 'rare',
    stars: 2,
    diet: 'herbivore',
    minLevel: 1,
    baseTicketValue: 28,
    incubationSeconds: 15,
    fact: 'A Triceratops skull could grow over 8 feet long—nearly one-third of its entire body!',
    frame: 'trihorn',
    primaryColor: '#38bdf8',
    secondaryColor: '#0284c7',
    bellyColor: '#e0f2fe',
    sizeScale: 1.08,
  },
  {
    id: 'velociraptor',
    name: 'Velociraptor',
    rarity: 'rare',
    stars: 2,
    diet: 'carnivore',
    minLevel: 2,
    baseTicketValue: 32,
    incubationSeconds: 16,
    fact: 'Real Velociraptors had feathers on their arms and a curved sickle claw on each foot!',
    frame: 'raptor',
    primaryColor: '#fb923c',
    secondaryColor: '#c2410c',
    bellyColor: '#ffedd5',
    sizeScale: 0.95,
  },
  {
    id: 'stegosaurus',
    name: 'Stegosaurus',
    rarity: 'rare',
    stars: 2,
    diet: 'herbivore',
    minLevel: 2,
    baseTicketValue: 34,
    incubationSeconds: 16,
    fact: 'Despite being the size of a bus, Stegosaurus had a brain about the size of a walnut!',
    frame: 'plates',
    primaryColor: '#2dd4bf',
    secondaryColor: '#f43f5e',
    bellyColor: '#ccfbf1',
    sizeScale: 1.1,
  },

  // EPIC (3 Stars)
  {
    id: 'ankylosaurus',
    name: 'Ankylosaurus',
    rarity: 'epic',
    stars: 3,
    diet: 'herbivore',
    minLevel: 3,
    baseTicketValue: 55,
    incubationSeconds: 18,
    fact: 'Built like a living tank, even its eyelids were armored with bony plates, plus a heavy tail club!',
    frame: 'ankylo',
    primaryColor: '#a78bfa',
    secondaryColor: '#6d28d9',
    bellyColor: '#ede9fe',
    sizeScale: 1.08,
  },
  {
    id: 'carnotaurus',
    name: 'Carnotaurus',
    rarity: 'epic',
    stars: 3,
    diet: 'carnivore',
    minLevel: 4,
    baseTicketValue: 64,
    incubationSeconds: 19,
    fact: 'Its name means "Meat-Eating Bull" because of the two chunky horns right above its eyes!',
    frame: 'carno',
    primaryColor: '#f43f5e',
    secondaryColor: '#9f1239',
    bellyColor: '#ffe4e6',
    sizeScale: 1.12,
  },

  // LEGENDARY (4 Stars) — High tier! Impossible at Level 1!
  {
    id: 'brachiosaurus',
    name: 'Brachiosaurus',
    rarity: 'legendary',
    stars: 4,
    diet: 'herbivore',
    minLevel: 5,
    baseTicketValue: 105,
    incubationSeconds: 22,
    fact: 'Unlike most dinosaurs, its front legs were longer than its back legs so it could reach tall treetops!',
    frame: 'longneck',
    primaryColor: '#60a5fa',
    secondaryColor: '#1d4ed8',
    bellyColor: '#dbeafe',
    sizeScale: 1.24,
  },
  {
    id: 'trex',
    name: 'Tyrannosaurus Rex',
    rarity: 'legendary',
    stars: 4,
    diet: 'carnivore',
    minLevel: 6,
    baseTicketValue: 130,
    incubationSeconds: 23,
    fact: 'T-Rex had the strongest bite of any land animal ever—strong enough to crunch solid bone!',
    frame: 'trex',
    primaryColor: '#f59e0b',
    secondaryColor: '#b45309',
    bellyColor: '#fef3c7',
    sizeScale: 1.24,
  },

  // MYTHIC (5 Stars)
  {
    id: 'spinosaurus',
    name: 'Spinosaurus',
    rarity: 'mythic',
    stars: 5,
    diet: 'carnivore',
    minLevel: 7,
    baseTicketValue: 195,
    incubationSeconds: 25,
    fact: 'With a 6-foot tall back sail and paddle tail, Spinosaurus was the first known swimming dinosaur!',
    frame: 'sail',
    primaryColor: '#ec4899',
    secondaryColor: '#06b6d4',
    bellyColor: '#fce7f3',
    sizeScale: 1.28,
  },
  {
    id: 'therizinosaurus',
    name: 'Therizinosaurus',
    rarity: 'mythic',
    stars: 5,
    diet: 'herbivore',
    minLevel: 8,
    baseTicketValue: 215,
    incubationSeconds: 25,
    fact: 'It had 3-foot-long claws—the longest of any animal ever—yet used them peacefully to pull leafy branches!',
    frame: 'claws',
    primaryColor: '#14b8a6',
    secondaryColor: '#facc15',
    bellyColor: '#ccfbf1',
    sizeScale: 1.25,
  },
]

export const DINO_BY_ID: Record<string, DinoSpecies> = Object.fromEntries(
  DINO_SPECIES.map((s) => [s.id, s]),
)

export const EGG_SPECK_PALETTE = [
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#10b981',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#84cc16',
]

export const NET_TIERS: NetTier[] = [
  {
    level: 1,
    name: 'Starter Rope Net',
    cost: 0,
    bonusCatchPct: 0,
    handleColor: '#92400e',
    rimColor: '#b45309',
    meshColor: '#fef3c7',
  },
  {
    level: 2,
    name: 'Sturdy Woven Net',
    cost: 90,
    bonusCatchPct: 12,
    handleColor: '#065f46',
    rimColor: '#10b981',
    meshColor: '#d1fae5',
  },
  {
    level: 3,
    name: 'Reinforced Silk Net',
    cost: 240,
    bonusCatchPct: 24,
    handleColor: '#1e40af',
    rimColor: '#3b82f6',
    meshColor: '#dbeafe',
  },
  {
    level: 4,
    name: 'Carbon Ranger Net',
    cost: 550,
    bonusCatchPct: 36,
    handleColor: '#581c87',
    rimColor: '#a855f7',
    meshColor: '#f3e8ff',
  },
  {
    level: 5,
    name: 'Golden Master Net',
    cost: 1200,
    bonusCatchPct: 50,
    handleColor: '#78350f',
    rimColor: '#fbbf24',
    meshColor: '#fef08a',
  },
]

export const INITIAL_INCUBATORS: IncubatorSlot[] = [
  { index: 0, unlocked: true, buyCost: 0, egg: null, startedAtMs: null, durationMs: 12000, ready: false },
  { index: 1, unlocked: false, buyCost: 120, egg: null, startedAtMs: null, durationMs: 12000, ready: false },
  { index: 2, unlocked: false, buyCost: 300, egg: null, startedAtMs: null, durationMs: 12000, ready: false },
  { index: 3, unlocked: false, buyCost: 650, egg: null, startedAtMs: null, durationMs: 12000, ready: false },
]

export const MAX_EGG_INVENTORY = 3
export const EXHIBIT_PIT_COUNT = 6
export const MAX_DINOS_PER_PIT = 3

export const COSMETIC_HATS: CosmeticItem<CosmeticHatId>[] = [
  { id: 'safari', name: 'Safari Helmet', cost: 0, primaryColor: '#fde68a', accentColor: '#92400e', badge: '🪖' },
  { id: 'snapback', name: 'Dino Snapback', cost: 80, primaryColor: '#ef4444', accentColor: '#ffffff', badge: '🧢' },
  { id: 'fedora', name: 'Paleo Fedora', cost: 180, primaryColor: '#78350f', accentColor: '#f59e0b', badge: '🤠' },
  { id: 'tricera', name: 'Tricera-Hood', cost: 350, primaryColor: '#38bdf8', accentColor: '#bae6fd', badge: '🦕' },
  { id: 'vip_tophat', name: 'Golden Top Hat', cost: 800, primaryColor: '#fbbf24', accentColor: '#7c3aed', badge: '🎩' },
]

export const COSMETIC_OUTFITS: CosmeticItem<CosmeticOutfitId>[] = [
  { id: 'khaki', name: 'Khaki Ranger', cost: 0, primaryColor: '#d97706', accentColor: '#78350f', badge: '🦺' },
  { id: 'camo', name: 'Jungle Scout', cost: 100, primaryColor: '#15803d', accentColor: '#14532d', badge: '🌿' },
  { id: 'labcoat', name: 'Dino Scientist', cost: 220, primaryColor: '#f8fafc', accentColor: '#0284c7', badge: '🥼' },
  { id: 'volcano', name: 'Magma Explorer', cost: 450, primaryColor: '#dc2626', accentColor: '#fbbf24', badge: '🌋' },
  { id: 'royal', name: 'Royal Tycoon', cost: 900, primaryColor: '#6d28d9', accentColor: '#facc15', badge: '👑' },
]

export const CUSTOM_DINO_NAME_PREFIXES = ['Mega', 'Star', 'Thunder', 'Crystal', 'Solar', 'Turbo', 'Emerald', 'Nova']
export const CUSTOM_DINO_NAME_SUFFIXES = ['Rex', 'Saurus', 'Tops', 'Claw', 'Crest', 'Spine', 'Fang', 'Tail']

export const CUSTOM_DINO_FRAMES: { id: DinoFrame; label: string }[] = [
  { id: 'trex', label: 'Mighty Rex' },
  { id: 'longneck', label: 'Tall Titan' },
  { id: 'trihorn', label: 'Horned Shield' },
  { id: 'sail', label: 'Mega Sail' },
  { id: 'plates', label: 'Plate Back' },
  { id: 'raptor', label: 'Swift Raptor' },
]

export const CUSTOM_DINO_FEATURES: { id: DinoSpecialFeature; label: string }[] = [
  { id: 'crown_spikes', label: 'Crown Horns' },
  { id: 'back_plates', label: 'Crystal Plates' },
  { id: 'feathered_crest', label: 'Royal Plume' },
  { id: 'club_tail', label: 'Bumper Tail' },
  { id: 'none', label: 'Classic Smooth' },
]

export const CUSTOM_DINO_COLORS = [
  '#10b981',
  '#3b82f6',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#8b5cf6',
  '#06b6d4',
  '#84cc16',
]

export const CUSTOM_DINO_FACTS = [
  'Engineered in your Dino Zoo Lab, this one-of-a-kind blocky dinosaur loves showing off for cameras!',
  'Visitors travel from miles around just to spot this custom Dino Zoo superstar in its pit!',
  'Hatched from rainbow-charged amber DNA after discovering every dinosaur species in the wild!',
]

export const CUSTOM_PAYMENT_PRESETS: CustomDinoPaymentPreset[] = [
  { id: 'saver', label: 'Family Saver Pass', ticketValue: 25, badge: '$25 / visit' },
  { id: 'standard', label: 'Standard Zoo Ticket', ticketValue: 65, badge: '$65 / visit' },
  { id: 'deluxe', label: 'Deluxe Star Ticket', ticketValue: 135, badge: '$135 / visit' },
  { id: 'mega', label: 'Mega Headliner Pass', ticketValue: 250, badge: '$250 / visit' },
]
