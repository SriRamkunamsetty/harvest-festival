export type GameScreen =
  | 'title'
  | 'intro'
  | 'playing'
  | 'paused'
  | 'victory'
  | 'gameover';

export type ZoneId =
  | 'golden-fields'
  | 'sugarcane-forest'
  | 'sun-temple'
  | 'harvest-river'
  | 'sun-sanctuary';

export type ItemCategory = 'crystal' | 'ingredient' | 'artifact' | 'quest';

export type ItemId =
  | 'harvest-crystal'
  | 'sacred-rice'
  | 'golden-milk'
  | 'sacred-sugarcane'
  | 'pongal-offering'
  | 'sun-prism'
  | 'lotus-idol'
  | 'nandi-bell'
  | 'sun-crest';

export type AbilityId = 'lifePulse' | 'natureGrowth' | 'sunlightBurst';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'ground' | 'terrace' | 'wood-bridge' | 'stone' | 'lotus' | 'floating-gold' | 'growth';
  oneWay?: boolean;
  /** Optional moving platform behavior */
  moveAxis?: 'x' | 'y';
  moveDist?: number;
  moveSpeed?: number;
  movePhase?: number;
  /** If true, stays hidden until a mechanism id activates it */
  requiresMechanism?: string;
}

export interface RestorableProp {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'paddy' | 'flowers' | 'lamp' | 'tree' | 'lotus-bud' | 'sugarcane-patch' | 'water-channel' | 'banner';
  restored?: boolean;
  grantsCrystals?: number;
  revealsItem?: ItemId;
}

export interface CollectibleDef {
  id: string;
  x: number;
  y: number;
  itemId: ItemId;
  value?: number;
  hiddenUntilRestored?: boolean;
  collected?: boolean;
}

export interface GrowthSpotDef {
  id: string;
  x: number;
  y: number;
  /** Maximum height of the grown sugarcane/vine column */
  maxH: number;
  width: number;
  duration: number;
  kind: 'vine-platform' | 'sugarcane-lift' | 'bridge-leaf';
}

export interface ActiveGrowth {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  targetH: number;
  timer: number;
  duration: number;
  kind: 'vine-platform' | 'sugarcane-lift' | 'bridge-leaf';
  isSpot?: boolean;
}

export type EnemyKind = 'shadow-sprite' | 'withered-guardian' | 'corrupted-vine';

export interface EnemyDef {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  patrolMinX: number;
  patrolMaxX: number;
  hp: number;
}

export interface EnemyState extends EnemyDef {
  vx: number;
  vy: number;
  w: number;
  h: number;
  maxHp: number;
  facing: 1 | -1;
  state: 'patrol' | 'telegraph' | 'attack' | 'recover' | 'ko';
  stateTimer: number;
  hitFlash: number;
  animTime: number;
  baseY: number;
  koTimer: number;
  restored: boolean;
}

export interface InteractableDef {
  id: string;
  x: number;
  y: number;
  kind:
    | 'pongal-pot'
    | 'kolam-shrine'
    | 'sacred-calf'
    | 'npc-elder'
    | 'npc-farmer'
    | 'sun-mirror'
    | 'sun-receptor'
    | 'water-wheel'
    | 'checkpoint'
    | 'sunlight-altar'
    | 'zone-portal';
  label: string;
  targetZone?: ZoneId;
  /** For sun mirrors: discrete angle index (0..3) */
  mirrorAngle?: number;
  /** For kolam puzzles: puzzle id */
  puzzleId?: string;
  /** Mechanism unlocked upon completion */
  unlocksMechanism?: string;
  dialogue?: string[];
  requiredItem?: ItemId;
}

export interface SunBeamPuzzle {
  sourceX: number;
  sourceY: number;
  sourceDir: 0 | 1 | 2 | 3; // 0: right, 1: down, 2: left, 3: up
  mirrorIds: string[];
  receptorId: string;
}

export interface DecorationDef {
  x: number;
  y: number;
  kind:
    | 'hut'
    | 'gopuram'
    | 'windmill'
    | 'waterwheel-bg'
    | 'fence'
    | 'banyan'
    | 'mushroom'
    | 'pillar'
    | 'statue'
    | 'scarecrow'
    | 'sugarcane-bg'
    | 'waterfall'
    | 'banner-arch'
    | 'temple-lamp'
    | 'chicken'
    | 'floating-island';
  scale?: number;
  flip?: boolean;
}

export interface ZoneDef {
  id: ZoneId;
  name: string;
  subtitle: string;
  theme: 'paddy' | 'forest' | 'temple' | 'river' | 'sanctuary';
  worldWidth: number;
  worldHeight: number;
  spawn: Vec2;
  portalOut?: { x: number; y: number; targetZone: ZoneId; label: string };
  platforms: PlatformDef[];
  restorables: RestorableProp[];
  collectibles: CollectibleDef[];
  growthSpots: GrowthSpotDef[];
  enemies: EnemyDef[];
  interactables: InteractableDef[];
  decorations: DecorationDef[];
  sunBeamPuzzle?: SunBeamPuzzle;
  hasBoss?: boolean;
}

export type BossPhase = 1 | 2 | 3 | 4 | 5;

export interface BossState {
  active: boolean;
  name: string;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  phase: BossPhase;
  action: 'idle' | 'telegraph-orb' | 'cast-orb' | 'telegraph-wave' | 'cast-wave' | 'telegraph-rain' | 'cast-rain' | 'vulnerable' | 'stagger' | 'restoring' | 'defeated';
  actionTimer: number;
  hitFlash: number;
  facing: 1 | -1;
  chargeGlow: number;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: 'shadow-orb' | 'shockwave' | 'sun-bolt' | 'wither-shard';
  fromPlayer: boolean;
  life: number;
  maxLife: number;
  damage: number;
}

export interface QuestProgress {
  id: string;
  title: string;
  zone: ZoneId;
  current: number;
  target: number;
  completed: boolean;
}

export interface SaveData {
  version: number;
  currentZone: ZoneId;
  checkpointX: number;
  checkpointY: number;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  crystals: number;
  inventory: Partial<Record<ItemId, number>>;
  unlockedAbilities: AbilityId[];
  unlockedZones: ZoneId[];
  restoredIds: string[];
  collectedIds: string[];
  activatedMechanisms: string[];
  completedPuzzles: string[];
  defeatedEnemies: string[];
  rescuedCalf: boolean;
  cookedPongal: boolean;
  waterWheelRestored: boolean;
  sunTempleSolved: boolean;
  bossDefeated: boolean;
  playTimeSec: number;
  damageTaken: number;
  bestScore: number;
  savedAt: string;
}

export interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
}

export interface ActivePrompt {
  id: string;
  label: string;
  keyHint: string;
  kind: InteractableDef['kind'];
}

export interface HudSnapshot {
  screen: GameScreen;
  zoneId: ZoneId;
  zoneName: string;
  zoneSubtitle: string;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  ghostEnergy: number;
  crystals: number;
  score: number;
  bestScore: number;
  restoredCount: number;
  restorableTotal: number;
  zoneProgressPct: number;
  unlockedAbilities: AbilityId[];
  unlockedZones: ZoneId[];
  cooldowns: Record<AbilityId, number>;
  maxCooldowns: Record<AbilityId, number>;
  inventory: Partial<Record<ItemId, number>>;
  activeQuestTitle: string;
  activeQuestProgress: string;
  quests: QuestProgress[];
  prompt: ActivePrompt | null;
  boss: {
    active: boolean;
    name: string;
    hp: number;
    maxHp: number;
    phase: BossPhase;
    action: BossState['action'];
  } | null;
  hasSave: boolean;
  playTimeSec: number;
  damageTaken: number;
  rescuedCalf: boolean;
  cookedPongal: boolean;
  sunTempleSolved: boolean;
  waterWheelRestored: boolean;
  bossDefeated: boolean;
  toast: string | null;
  lowHp: boolean;
}

export type ActiveModal =
  | null
  | 'inventory'
  | 'map'
  | 'settings'
  | 'credits'
  | 'kolam'
  | 'pongal'
  | 'dialogue';

export interface DialogueState {
  speaker: string;
  lines: string[];
  index: number;
  role: string;
}

export interface KolamPuzzleDef {
  id: string;
  title: string;
  subtitle: string;
  dots: { id: number; x: number; y: number }[]; // normalized 0..100
  sequence: number[];
  hint: string;
}
