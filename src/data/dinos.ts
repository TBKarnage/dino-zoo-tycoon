import type {
  CosmeticAccessoryId,
  CosmeticHatId,
  CosmeticItem,
  CosmeticOutfitId,
  CustomDinoPaymentPreset,
  DinoFrame,
  DinoOutfitId,
  DinoSpecialFeature,
  DinoSpecies,
  EggBagUpgrade,
  ExhibitPlotConfig,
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
    hatchXp: 32,
  },
  rare: {
    label: 'Rare',
    stars: 2,
    color: '#3b82f6',
    bg: 'rgba(59, 130, 246, 0.18)',
    baseCatchPct: 58,
    hatchXp: 60,
  },
  epic: {
    label: 'Epic',
    stars: 3,
    color: '#a855f7',
    bg: 'rgba(168, 85, 247, 0.18)',
    baseCatchPct: 40,
    hatchXp: 105,
  },
  legendary: {
    label: 'Legendary',
    stars: 4,
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.2)',
    baseCatchPct: 24,
    hatchXp: 175,
  },
  mythic: {
    label: 'Mythic',
    stars: 5,
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.22)',
    baseCatchPct: 14,
    hatchXp: 260,
  },
}

/** 20 Rounded-Blocky Dinosaur Species (10 Herbivores + 10 Carnivores) */
export const DINO_SPECIES: DinoSpecies[] = [
  // COMMON (1 Star) — Available right at Level 1
  {
    id: 'parasaurolophus',
    name: 'Parasaurolophus',
    rarity: 'common',
    stars: 1,
    diet: 'herbivore',
    minLevel: 1,
    baseTicketValue: 6,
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
    baseTicketValue: 6,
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
    baseTicketValue: 7,
    incubationSeconds: 11,
    fact: 'About the size of a turkey, nimble little Compy chased fast lizards with sharp teeth!',
    frame: 'tinyrex',
    primaryColor: '#84cc16',
    secondaryColor: '#4d7c0f',
    bellyColor: '#ecfccb',
    sizeScale: 0.85,
  },
  {
    id: 'coelophysis',
    name: 'Coelophysis',
    rarity: 'common',
    stars: 1,
    diet: 'carnivore',
    minLevel: 1,
    baseTicketValue: 7,
    incubationSeconds: 12,
    fact: 'One of the earliest dinosaurs ever discovered—its hollow bones made it super light and quick!',
    frame: 'coelophysis',
    primaryColor: '#f97316',
    secondaryColor: '#9a3412',
    bellyColor: '#ffedd5',
    sizeScale: 0.92,
  },

  // RARE (2 Stars)
  {
    id: 'triceratops',
    name: 'Triceratops',
    rarity: 'rare',
    stars: 2,
    diet: 'herbivore',
    minLevel: 1,
    baseTicketValue: 12,
    incubationSeconds: 15,
    fact: 'A Triceratops skull could grow over 8 feet long—nearly one-third of its entire body!',
    frame: 'trihorn',
    primaryColor: '#38bdf8',
    secondaryColor: '#0284c7',
    bellyColor: '#e0f2fe',
    sizeScale: 1.06,
  },
  {
    id: 'velociraptor',
    name: 'Velociraptor',
    rarity: 'rare',
    stars: 2,
    diet: 'carnivore',
    minLevel: 2,
    baseTicketValue: 13,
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
    baseTicketValue: 14,
    incubationSeconds: 16,
    fact: 'Despite being the size of a bus, Stegosaurus had a brain about the size of a walnut!',
    frame: 'plates',
    primaryColor: '#2dd4bf',
    secondaryColor: '#f43f5e',
    bellyColor: '#ccfbf1',
    sizeScale: 1.08,
  },
  {
    id: 'dilophosaurus',
    name: 'Dilophosaurus',
    rarity: 'rare',
    stars: 2,
    diet: 'carnivore',
    minLevel: 2,
    baseTicketValue: 14,
    incubationSeconds: 16,
    fact: 'Its name means "Two-Crested Lizard" because of the twin thin bone crests right on top of its head!',
    frame: 'frill',
    primaryColor: '#22c55e',
    secondaryColor: '#facc15',
    bellyColor: '#dcfce7',
    sizeScale: 1.0,
  },
  {
    id: 'pachycephalosaurus',
    name: 'Pachycephalosaurus',
    rarity: 'rare',
    stars: 2,
    diet: 'herbivore',
    minLevel: 3,
    baseTicketValue: 15,
    incubationSeconds: 16,
    fact: 'Its rounded skull dome was up to 10 inches of solid bone—like wearing a built-in crash helmet!',
    frame: 'dome',
    primaryColor: '#c084fc',
    secondaryColor: '#7e22ce',
    bellyColor: '#f3e8ff',
    sizeScale: 0.98,
  },

  // EPIC (3 Stars)
  {
    id: 'ankylosaurus',
    name: 'Ankylosaurus',
    rarity: 'epic',
    stars: 3,
    diet: 'herbivore',
    minLevel: 3,
    baseTicketValue: 22,
    incubationSeconds: 18,
    fact: 'Built like a living tank, even its eyelids were armored with bony plates, plus a heavy tail club!',
    frame: 'ankylo',
    primaryColor: '#a78bfa',
    secondaryColor: '#6d28d9',
    bellyColor: '#ede9fe',
    sizeScale: 1.06,
  },
  {
    id: 'iguanodon',
    name: 'Iguanodon',
    rarity: 'epic',
    stars: 3,
    diet: 'herbivore',
    minLevel: 3,
    baseTicketValue: 23,
    incubationSeconds: 18,
    fact: 'Iguanodon had a giant bony thumb spike on each hand to crack open tough seeds and fend off predators!',
    frame: 'iguanodon',
    primaryColor: '#10b981',
    secondaryColor: '#065f46',
    bellyColor: '#d1fae5',
    sizeScale: 1.06,
  },
  {
    id: 'carnotaurus',
    name: 'Carnotaurus',
    rarity: 'epic',
    stars: 3,
    diet: 'carnivore',
    minLevel: 4,
    baseTicketValue: 25,
    incubationSeconds: 19,
    fact: 'Its name means "Meat-Eating Bull" because of the two chunky horns right above its eyes!',
    frame: 'carno',
    primaryColor: '#f43f5e',
    secondaryColor: '#9f1239',
    bellyColor: '#ffe4e6',
    sizeScale: 1.1,
  },
  {
    id: 'baryonyx',
    name: 'Baryonyx',
    rarity: 'epic',
    stars: 3,
    diet: 'carnivore',
    minLevel: 4,
    baseTicketValue: 26,
    incubationSeconds: 19,
    fact: 'With a long crocodile-like snout and huge curved hand claws, Baryonyx loved scooping fish from rivers!',
    frame: 'croc',
    primaryColor: '#0ea5e9',
    secondaryColor: '#0369a1',
    bellyColor: '#e0f2fe',
    sizeScale: 1.1,
  },
  {
    id: 'allosaurus',
    name: 'Allosaurus',
    rarity: 'epic',
    stars: 3,
    diet: 'carnivore',
    minLevel: 5,
    baseTicketValue: 28,
    incubationSeconds: 20,
    fact: 'The top hunter of the Jurassic period, Allosaurus constantly grew brand-new serrated teeth!',
    frame: 'allo',
    primaryColor: '#ef4444',
    secondaryColor: '#7f1d1d',
    bellyColor: '#fee2e2',
    sizeScale: 1.12,
  },

  // LEGENDARY (4 Stars)
  {
    id: 'brachiosaurus',
    name: 'Brachiosaurus',
    rarity: 'legendary',
    stars: 4,
    diet: 'herbivore',
    minLevel: 5,
    baseTicketValue: 40,
    incubationSeconds: 22,
    fact: 'Unlike most dinosaurs, its front legs were longer than its back legs so it could reach tall treetops!',
    frame: 'longneck',
    primaryColor: '#60a5fa',
    secondaryColor: '#1d4ed8',
    bellyColor: '#dbeafe',
    sizeScale: 1.18,
  },
  {
    id: 'diplodocus',
    name: 'Diplodocus',
    rarity: 'legendary',
    stars: 4,
    diet: 'herbivore',
    minLevel: 6,
    baseTicketValue: 44,
    incubationSeconds: 22,
    fact: 'Stretching nearly 90 feet nose-to-tail, Diplodocus could crack its whip-like tail faster than sound!',
    frame: 'whiplong',
    primaryColor: '#4ade80',
    secondaryColor: '#15803d',
    bellyColor: '#dcfce7',
    sizeScale: 1.16,
  },
  {
    id: 'trex',
    name: 'Tyrannosaurus Rex',
    rarity: 'legendary',
    stars: 4,
    diet: 'carnivore',
    minLevel: 6,
    baseTicketValue: 48,
    incubationSeconds: 23,
    fact: 'T-Rex had the strongest bite of any land animal ever—strong enough to crunch solid bone!',
    frame: 'trex',
    primaryColor: '#f59e0b',
    secondaryColor: '#b45309',
    bellyColor: '#fef3c7',
    sizeScale: 1.18,
  },

  // MYTHIC (5 Stars)
  {
    id: 'spinosaurus',
    name: 'Spinosaurus',
    rarity: 'mythic',
    stars: 5,
    diet: 'carnivore',
    minLevel: 7,
    baseTicketValue: 72,
    incubationSeconds: 25,
    fact: 'With a 6-foot tall back sail and paddle tail, Spinosaurus was the first known swimming dinosaur!',
    frame: 'sail',
    primaryColor: '#ec4899',
    secondaryColor: '#06b6d4',
    bellyColor: '#fce7f3',
    sizeScale: 1.22,
  },
  {
    id: 'therizinosaurus',
    name: 'Therizinosaurus',
    rarity: 'mythic',
    stars: 5,
    diet: 'herbivore',
    minLevel: 8,
    baseTicketValue: 76,
    incubationSeconds: 25,
    fact: 'It had 3-foot-long claws—the longest of any animal ever—yet used them peacefully to pull leafy branches!',
    frame: 'claws',
    primaryColor: '#14b8a6',
    secondaryColor: '#facc15',
    bellyColor: '#ccfbf1',
    sizeScale: 1.2,
  },
  {
    id: 'giganotosaurus',
    name: 'Giganotosaurus',
    rarity: 'mythic',
    stars: 5,
    diet: 'carnivore',
    minLevel: 8,
    baseTicketValue: 82,
    incubationSeconds: 26,
    fact: 'Its name means "Giant Southern Lizard"—even longer than T-Rex with an enormous 6-foot-long skull!',
    frame: 'giga',
    primaryColor: '#dc2626',
    secondaryColor: '#facc15',
    bellyColor: '#fef2f2',
    sizeScale: 1.22,
  },
]

export const DINO_BY_ID: Record<string, DinoSpecies> = Object.fromEntries(
  DINO_SPECIES.map((s) => [s.id, s]),
)

const HERBIVORE_SPECIES = DINO_SPECIES.filter((s) => s.diet === 'herbivore')
const CARNIVORE_SPECIES = DINO_SPECIES.filter((s) => s.diet === 'carnivore')

/**
 * 20 Dedicated Free Enclosures (10 Herbivores on West + 10 Carnivores on East)
 * + 1 Bonus Custom Dino Showcase Enclosure (index 20) at the North Plaza!
 */
export const EXHIBIT_PLOTS: ExhibitPlotConfig[] = [
  ...HERBIVORE_SPECIES.map((sp, i) => ({
    index: i,
    section: 'herbivore' as const,
    speciesId: sp.id,
    name: `Herbivore Enclosure #${i + 1}`,
  })),
  ...CARNIVORE_SPECIES.map((sp, i) => ({
    index: 10 + i,
    section: 'carnivore' as const,
    speciesId: sp.id,
    name: `Carnivore Enclosure #${i + 1}`,
  })),
  {
    index: 20,
    section: 'custom' as const,
    speciesId: null,
    name: 'Custom Dino Showcase',
  },
]

export const SPECIES_TO_PIT_INDEX: Record<string, number> = Object.fromEntries(
  EXHIBIT_PLOTS.filter((p) => p.speciesId !== null).map((p) => [p.speciesId!, p.index]),
)

export const CUSTOM_SHOWCASE_PIT_INDEX = 20
export const MAX_DINOS_PER_PIT = 3
export const MAX_DECOR_PER_PIT = 4
export const HUNGER_FULL_THRESHOLD = 95
export const VISITOR_CHECK_INTERVAL_SECONDS = 10

export const EXHIBIT_DECORATIONS: {
  id:
    | 'palm_tree'
    | 'flowers'
    | 'mini_volcano'
    | 'amber_fossil'
    | 'bouncy_ball'
    | 'waterfall'
    | 'stone_arch'
    | 'gold_trophy'
  name: string
  cost: number
  badge: string
  description: string
}[] = [
  { id: 'palm_tree', name: 'Lush Palm Tree', cost: 40, badge: '🌴', description: 'Shady tropical palm for the exhibit' },
  { id: 'flowers', name: 'Dino Flower Patch', cost: 55, badge: '🌺', description: 'Bright blooming prehistoric flowers' },
  { id: 'mini_volcano', name: 'Mini Bubble Volcano', cost: 95, badge: '🌋', description: 'Cute bubbling toy volcano rock' },
  { id: 'amber_fossil', name: 'Glowing Amber Fossil', cost: 120, badge: '🦴', description: 'Prehistoric amber sculpture' },
  { id: 'bouncy_ball', name: 'Dino Bouncy Ball', cost: 150, badge: '⚽', description: 'Playful giant ball for dinos' },
  { id: 'waterfall', name: 'Sparkling Waterfall', cost: 200, badge: '💧', description: 'Refreshing rocky waterfall cascade' },
  { id: 'stone_arch', name: 'Mossy Stone Arch', cost: 260, badge: '🏰', description: 'Ancient rounded cave archway' },
  { id: 'gold_trophy', name: 'Golden Dino Statue', cost: 380, badge: '🏆', description: 'Gleaming gold zoo award statue' },
]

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
    cost: 80,
    bonusCatchPct: 12,
    handleColor: '#065f46',
    rimColor: '#10b981',
    meshColor: '#d1fae5',
  },
  {
    level: 3,
    name: 'Reinforced Silk Net',
    cost: 210,
    bonusCatchPct: 24,
    handleColor: '#1e40af',
    rimColor: '#3b82f6',
    meshColor: '#dbeafe',
  },
  {
    level: 4,
    name: 'Carbon Ranger Net',
    cost: 460,
    bonusCatchPct: 36,
    handleColor: '#581c87',
    rimColor: '#a855f7',
    meshColor: '#f3e8ff',
  },
  {
    level: 5,
    name: 'Golden Master Net',
    cost: 950,
    bonusCatchPct: 50,
    handleColor: '#78350f',
    rimColor: '#fbbf24',
    meshColor: '#fef08a',
  },
]

export const INITIAL_INCUBATORS: IncubatorSlot[] = [
  { index: 0, unlocked: true, buyCost: 0, egg: null, startedAtMs: null, durationMs: 12000, ready: false },
  { index: 1, unlocked: false, buyCost: 110, egg: null, startedAtMs: null, durationMs: 12000, ready: false },
  { index: 2, unlocked: false, buyCost: 260, egg: null, startedAtMs: null, durationMs: 12000, ready: false },
  { index: 3, unlocked: false, buyCost: 520, egg: null, startedAtMs: null, durationMs: 12000, ready: false },
  { index: 4, unlocked: false, buyCost: 880, egg: null, startedAtMs: null, durationMs: 12000, ready: false },
  { index: 5, unlocked: false, buyCost: 1350, egg: null, startedAtMs: null, durationMs: 12000, ready: false },
]

export const DEFAULT_EGG_SLOTS = 3
export const MAX_UPGRADEABLE_EGG_SLOTS = 5
export const EGG_BAG_UPGRADES: EggBagUpgrade[] = [
  { slots: 4, name: '4-Slot Ranger Egg Satchel', cost: 130 },
  { slots: 5, name: '5-Slot Expedition Egg Pack', cost: 310 },
]

export const SKIN_TONES = ['#fde6d2', '#fed7aa', '#f5b882', '#d9935a', '#a66838', '#6b3e26']
export const HAIR_COLORS = ['#451a03', '#7c2d12', '#d97706', '#facc15', '#1e293b', '#be185d', '#0284c7']

export const COSMETIC_HATS: CosmeticItem<CosmeticHatId>[] = [
  { id: 'safari', name: 'Safari Helmet', cost: 0, primaryColor: '#fde68a', accentColor: '#92400e', badge: '🪖' },
  { id: 'snapback', name: 'Dino Snapback', cost: 55, primaryColor: '#ef4444', accentColor: '#ffffff', badge: '🧢' },
  { id: 'beanie', name: 'Cozy Beanie', cost: 85, primaryColor: '#14b8a6', accentColor: '#0f766e', badge: '🧶' },
  { id: 'goggles', name: 'Lab Goggles', cost: 120, primaryColor: '#38bdf8', accentColor: '#0f172a', badge: '🥽' },
  { id: 'fedora', name: 'Paleo Fedora', cost: 165, primaryColor: '#78350f', accentColor: '#f59e0b', badge: '🤠' },
  { id: 'cowboy', name: 'Canyon Hat', cost: 210, primaryColor: '#b45309', accentColor: '#fef08a', badge: '🏜️' },
  { id: 'hardhat', name: 'Builder Helmet', cost: 260, primaryColor: '#facc15', accentColor: '#ca8a04', badge: '⛑️' },
  { id: 'tricera', name: 'Tricera-Hood', cost: 340, primaryColor: '#38bdf8', accentColor: '#bae6fd', badge: '🦕' },
  { id: 'trex_hood', name: 'T-Rex Mask', cost: 480, primaryColor: '#f59e0b', accentColor: '#b45309', badge: '🦖' },
  { id: 'vip_tophat', name: 'Golden Top Hat', cost: 720, primaryColor: '#fbbf24', accentColor: '#7c3aed', badge: '🎩' },
]

export const COSMETIC_OUTFITS: CosmeticItem<CosmeticOutfitId>[] = [
  { id: 'khaki', name: 'Khaki Ranger', cost: 0, primaryColor: '#d97706', accentColor: '#78350f', badge: '🦺' },
  { id: 'camo', name: 'Jungle Scout', cost: 65, primaryColor: '#15803d', accentColor: '#14532d', badge: '🌿' },
  { id: 'ocean', name: 'Ocean Keeper', cost: 100, primaryColor: '#0284c7', accentColor: '#0369a1', badge: '🌊' },
  { id: 'labcoat', name: 'Dino Scientist', cost: 150, primaryColor: '#f8fafc', accentColor: '#0284c7', badge: '🥼' },
  { id: 'medic', name: 'Dino Vet Coat', cost: 200, primaryColor: '#14b8a6', accentColor: '#f43f5e', badge: '🩺' },
  { id: 'amber_tech', name: 'Amber Tech Suit', cost: 270, primaryColor: '#f59e0b', accentColor: '#1e293b', badge: '🧬' },
  { id: 'volcano', name: 'Magma Explorer', cost: 360, primaryColor: '#dc2626', accentColor: '#fbbf24', badge: '🌋' },
  { id: 'arctic', name: 'Arctic Parka', cost: 460, primaryColor: '#60a5fa', accentColor: '#e0f2fe', badge: '❄️' },
  { id: 'cyber', name: 'Cyber Zookeeper', cost: 600, primaryColor: '#334155', accentColor: '#22d3ee', badge: '🤖' },
  { id: 'royal', name: 'Royal Tycoon', cost: 820, primaryColor: '#6d28d9', accentColor: '#facc15', badge: '👑' },
]

export const COSMETIC_ACCESSORIES: CosmeticItem<CosmeticAccessoryId>[] = [
  { id: 'none', name: 'No Pack', cost: 0, primaryColor: '#94a3b8', accentColor: '#64748b', badge: '✨' },
  { id: 'backpack', name: 'Explorer Pack', cost: 70, primaryColor: '#92400e', accentColor: '#fbbf24', badge: '🎒' },
  { id: 'egg_satchel', name: 'Egg Carrier', cost: 140, primaryColor: '#10b981', accentColor: '#fef9c3', badge: '🥚' },
  { id: 'fossil_pack', name: 'Amber Case', cost: 240, primaryColor: '#d97706', accentColor: '#fde68a', badge: '🦴' },
  { id: 'jetpack', name: 'Lab Jetpack', cost: 420, primaryColor: '#38bdf8', accentColor: '#ef4444', badge: '🚀' },
  { id: 'gold_cape', name: 'Tycoon Cape', cost: 680, primaryColor: '#7c3aed', accentColor: '#fbbf24', badge: '🦸' },
]

/** Unlockable Outfits & Accessories for your Dinosaurs! */
export const DINO_OUTFITS: CosmeticItem<DinoOutfitId>[] = [
  { id: 'none', name: 'Natural Dino', cost: 0, primaryColor: '#94a3b8', accentColor: '#64748b', badge: '🦕' },
  { id: 'bowtie', name: 'Dapper Bow Tie', cost: 45, primaryColor: '#ef4444', accentColor: '#fef08a', badge: '🎀' },
  { id: 'party_hat', name: 'Birthday Hat', cost: 65, primaryColor: '#ec4899', accentColor: '#facc15', badge: '🎉' },
  { id: 'shades', name: 'Cool Shades', cost: 95, primaryColor: '#0f172a', accentColor: '#38bdf8', badge: '🕶️' },
  { id: 'pirate', name: 'Pirate Bandana', cost: 130, primaryColor: '#dc2626', accentColor: '#ffffff', badge: '🏴‍☠️' },
  { id: 'scarf', name: 'Cozy Scarf', cost: 160, primaryColor: '#06b6d4', accentColor: '#fef08a', badge: '🧣' },
  { id: 'ranger_hat', name: 'Mini Safari Hat', cost: 210, primaryColor: '#fde68a', accentColor: '#92400e', badge: '🤠' },
  { id: 'crown', name: 'Royal Crown', cost: 320, primaryColor: '#fbbf24', accentColor: '#ef4444', badge: '👑' },
  { id: 'super_cape', name: 'Super Dino Cape', cost: 420, primaryColor: '#dc2626', accentColor: '#fbbf24', badge: '🦸' },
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
  { id: 'frill', label: 'Twin Crest' },
  { id: 'giga', label: 'Giant Giga' },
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
  { id: 'saver', label: 'Family Saver Pass', ticketValue: 15, badge: '$15 / visit' },
  { id: 'standard', label: 'Standard Zoo Ticket', ticketValue: 35, badge: '$35 / visit' },
  { id: 'deluxe', label: 'Deluxe Star Ticket', ticketValue: 70, badge: '$70 / visit' },
  { id: 'mega', label: 'Mega Headliner Pass', ticketValue: 125, badge: '$125 / visit' },
]
