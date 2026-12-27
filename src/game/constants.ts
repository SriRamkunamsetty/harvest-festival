import type { AbilityId, ItemCategory, ItemId, KolamPuzzleDef, ZoneId } from './types';

export const PHYSICS = {
  gravity: 1580,
  maxFallSpeed: 820,
  moveSpeed: 310,
  runAccel: 2200,
  airAccel: 1500,
  groundDrag: 2100,
  airDrag: 320,
  jumpSpeed: 590,
  doubleJumpSpeed: 530,
  jumpCutMultiplier: 0.45,
  coyoteTime: 0.11,
  jumpBufferTime: 0.12,
  playerWidth: 34,
  playerHeight: 58,
  maxEnergyRegen: 9.5,
  hitInvulnTime: 1.05,
  knockbackX: 290,
  knockbackY: -310,
};

export const ABILITIES: Record<
  AbilityId,
  {
    name: string;
    key: string;
    cost: number;
    cooldown: number;
    role: string;
    color: string;
  }
> = {
  lifePulse: {
    name: 'Life Pulse',
    key: 'J',
    cost: 18,
    cooldown: 0.65,
    role: 'Restore crops & stun shadows',
    color: '#34d399',
  },
  natureGrowth: {
    name: 'Nature Growth',
    key: 'K',
    cost: 24,
    cooldown: 1.0,
    role: 'Grow climbable leaf platforms',
    color: '#4ade80',
  },
  sunlightBurst: {
    name: 'Sunlight Burst',
    key: 'L',
    cost: 28,
    cooldown: 0.85,
    role: 'Solar beam vs Wither & mirrors',
    color: '#fbbf24',
  },
};

export const ITEM_CATALOG: Record<
  ItemId,
  { name: string; category: ItemCategory; description: string; color: string }
> = {
  'harvest-crystal': {
    name: 'Harvest Crystal',
    category: 'crystal',
    description: 'Golden shard storing the blessing of past harvests.',
    color: '#f5b731',
  },
  'sacred-rice': {
    name: 'Sacred Rice',
    category: 'ingredient',
    description: 'Freshly harvested paddy grain for the Pongal pot.',
    color: '#fde68a',
  },
  'golden-milk': {
    name: 'Golden Milk',
    category: 'ingredient',
    description: 'Pure blessed milk gifted by the sacred cattle.',
    color: '#fffbeb',
  },
  'sacred-sugarcane': {
    name: 'Sacred Sugarcane',
    category: 'ingredient',
    description: 'Sweet ceremonial cane that fuels ancient harvest rites.',
    color: '#86efac',
  },
  'pongal-offering': {
    name: 'Magical Pongal',
    category: 'quest',
    description: 'Warm festive offering that restores full vitality and energy.',
    color: '#fb923c',
  },
  'sun-prism': {
    name: 'Sun Prism',
    category: 'artifact',
    description: 'Relic from the Ancient Sun Temple channeling pure daylight.',
    color: '#fcd34d',
  },
  'lotus-idol': {
    name: 'River Lotus Idol',
    category: 'artifact',
    description: 'Carved jade lotus keeping the Harvest River clear.',
    color: '#2dd4bf',
  },
  'nandi-bell': {
    name: 'Sacred Brass Bell',
    category: 'quest',
    description: 'Chime used to guide the lost sacred calf home.',
    color: '#f59e0b',
  },
  'sun-crest': {
    name: 'Sun Guardian Crest',
    category: 'artifact',
    description: 'Awakened emblem of the restored Kingdom of Golden Harvest.',
    color: '#fef08a',
  },
};

export const ZONE_ORDER: ZoneId[] = [
  'golden-fields',
  'sugarcane-forest',
  'sun-temple',
  'harvest-river',
  'sun-sanctuary',
];

export const ZONE_META: Record<
  ZoneId,
  { name: string; subtitle: string; mapX: number; mapY: number; color: string; shortDesc: string }
> = {
  'golden-fields': {
    name: 'Golden Paddy Fields',
    subtitle: 'Chapter I · The Withered Village',
    mapX: 16,
    mapY: 68,
    color: '#eab308',
    shortDesc: 'Restore crops, rescue the sacred calf, and cook Pongal.',
  },
  'sugarcane-forest': {
    name: 'Mystic Sugarcane Forest',
    subtitle: 'Chapter II · Grove of Giants',
    mapX: 36,
    mapY: 42,
    color: '#22c55e',
    shortDesc: 'Climb living cane stalks and awaken Sunlight Burst.',
  },
  'sun-temple': {
    name: 'Ancient Sun Temple',
    subtitle: 'Chapter III · Hall of Mirrors',
    mapX: 56,
    mapY: 26,
    color: '#f59e0b',
    shortDesc: 'Align golden sunbeams and claim the Sun Prism.',
  },
  'harvest-river': {
    name: 'River of Harvest',
    subtitle: 'Chapter IV · Sacred Waters',
    mapX: 70,
    mapY: 64,
    color: '#14b8a6',
    shortDesc: 'Restart the ancient water wheel and cross the lotus falls.',
  },
  'sun-sanctuary': {
    name: 'Sun Guardian Sanctuary',
    subtitle: 'Chapter V · Awakening',
    mapX: 86,
    mapY: 38,
    color: '#fb923c',
    shortDesc: 'Confront the Withered Sun Guardian and restore the Sun.',
  },
};

export const KOLAM_PUZZLES: Record<string, KolamPuzzleDef> = {
  'fields-kolam': {
    id: 'fields-kolam',
    title: 'Dawn Harvest Kolam',
    subtitle: 'Connect the sacred rice-flour points in the star order (1 to 5)',
    dots: [
      { id: 1, x: 50, y: 15 },
      { id: 2, x: 84, y: 42 },
      { id: 3, x: 71, y: 82 },
      { id: 4, x: 29, y: 82 },
      { id: 5, x: 16, y: 42 },
    ],
    sequence: [1, 3, 5, 2, 4],
    hint: 'Follow the traditional five-point star weaving across the center.',
  },
  'temple-kolam': {
    id: 'temple-kolam',
    title: 'Solar Sanctum Kolam',
    subtitle: 'Trace the radiant lotus ring to reveal the hidden Sun Prism cache',
    dots: [
      { id: 1, x: 50, y: 14 },
      { id: 2, x: 78, y: 28 },
      { id: 3, x: 84, y: 60 },
      { id: 4, x: 50, y: 86 },
      { id: 5, x: 16, y: 60 },
      { id: 6, x: 22, y: 28 },
    ],
    sequence: [1, 3, 5, 2, 4, 6],
    hint: 'Weave two overlapping triangles: odd points first, then even.',
  },
};

export const INTRO_SLIDES = [
  {
    title: 'The Kingdom of Golden Harvest',
    text: 'For centuries, the Sun Guardian blessed these valleys with golden paddy, sacred rivers, and the joyful Pongal harvest festival.',
    accent: '#fbbf24',
    motif: 'sun',
  },
  {
    title: 'The Coming of The Wither',
    text: 'A creeping shadow darkened the Sun Crystal. Crops turned grey, ancient water wheels stopped, and the temple fell silent.',
    accent: '#a78bfa',
    motif: 'wither',
  },
  {
    title: 'Aru, Keeper of Life',
    text: 'Armed with the forgotten power of Nature Restoration, young Aru and the sacred calf set forth to heal the land and awaken the Sun.',
    accent: '#34d399',
    motif: 'nature',
  },
];

export const SAVE_STORAGE_KEY = 'festival-fantasy-golden-harvest-save-v1';
export const AUDIO_STORAGE_KEY = 'festival-fantasy-golden-harvest-audio-v1';
