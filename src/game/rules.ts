import { ABILITIES, PHYSICS, SAVE_STORAGE_KEY, ZONE_ORDER } from './constants';
import type {
  AbilityId,
  BossPhase,
  QuestProgress,
  Rect,
  SaveData,
  SunBeamPuzzle,
  ZoneId,
} from './types';

export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function canCastAbility(
  ability: AbilityId,
  unlockedAbilities: AbilityId[],
  energy: number,
  cooldownRemaining: number
): boolean {
  if (!unlockedAbilities.includes(ability)) return false;
  if (cooldownRemaining > 0) return false;
  return energy >= ABILITIES[ability].cost;
}

export function calculateJumpVelocity(
  isGrounded: boolean,
  coyoteTimer: number,
  jumpsUsed: number
): { vy: number; nextJumpsUsed: number; isDouble: boolean } | null {
  if (isGrounded || coyoteTimer > 0) {
    return { vy: -PHYSICS.jumpSpeed, nextJumpsUsed: 1, isDouble: false };
  }
  if (jumpsUsed < 2) {
    return { vy: -PHYSICS.doubleJumpSpeed, nextJumpsUsed: 2, isDouble: true };
  }
  return null;
}

export function applyVariableJumpCut(vy: number): number {
  if (vy < 0) {
    return vy * PHYSICS.jumpCutMultiplier;
  }
  return vy;
}

export function validateKolamStep(
  sequence: number[],
  currentProgress: number[],
  selectedDotId: number
): { status: 'continue' | 'complete' | 'wrong'; nextProgress: number[] } {
  const expected = sequence[currentProgress.length];
  if (selectedDotId !== expected) {
    return { status: 'wrong', nextProgress: [] };
  }
  const nextProgress = [...currentProgress, selectedDotId];
  if (nextProgress.length === sequence.length) {
    return { status: 'complete', nextProgress };
  }
  return { status: 'continue', nextProgress };
}

export interface PongalOutcome {
  quality: 'perfect' | 'warm' | 'needs-heat';
  bonusEnergy: number;
  bonusCrystals: number;
  message: string;
}

/**
 * Evaluates Pongal cooking gauge (0..100). Sweet spot is 62..84 (golden overflowing pot!).
 */
export function evaluatePongalCook(heatLevel: number, hasAllIngredients: boolean): PongalOutcome {
  if (!hasAllIngredients) {
    return {
      quality: 'needs-heat',
      bonusEnergy: 0,
      bonusCrystals: 0,
      message: 'Gather Sacred Rice, Golden Milk, and Sacred Sugarcane first.',
    };
  }
  if (heatLevel >= 58 && heatLevel <= 88) {
    return {
      quality: 'perfect',
      bonusEnergy: 100,
      bonusCrystals: 60,
      message: 'Pongalo Pongal! Golden offering overflows with radiant blessing!',
    };
  }
  return {
    quality: 'warm',
    bonusEnergy: 60,
    bonusCrystals: 25,
    message: 'Warm harvest Pongal prepared! Vitality restored.',
  };
}

/**
 * Traces a 4-direction cardinal sunbeam through rotatable 45-degree mirrors.
 * mirrorAngles maps mirrorId -> 0 (/) or 1 (\).
 */
export function traceSunBeam(
  puzzle: SunBeamPuzzle,
  mirrorCoords: Record<string, { x: number; y: number }>,
  mirrorAngles: Record<string, number>,
  receptorCoord: { x: number; y: number },
  hitTolerance = 26
): { segments: { x1: number; y1: number; x2: number; y2: number }[]; solved: boolean } {
  const dirs: [number, number][] = [
    [1, 0], // 0: right
    [0, 1], // 1: down
    [-1, 0], // 2: left
    [0, -1], // 3: up
  ];

  let curX = puzzle.sourceX;
  let curY = puzzle.sourceY;
  let dirIdx = puzzle.sourceDir;
  const segments: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const visited = new Set<string>();
  let solved = false;

  for (let bounce = 0; bounce < 8; bounce++) {
    const [dx, dy] = dirs[dirIdx];
    let bestT = 900;
    let hitType: 'none' | 'mirror' | 'receptor' = 'none';
    let hitId = '';

    // Check receptor
    const rx = receptorCoord.x - curX;
    const ry = receptorCoord.y - curY;
    const rProj = rx * dx + ry * dy;
    const rPerp = Math.abs(rx * dy - ry * dx);
    if (rProj > 10 && rProj < bestT && rPerp <= hitTolerance) {
      bestT = rProj;
      hitType = 'receptor';
    }

    // Check mirrors
    for (const mId of puzzle.mirrorIds) {
      if (visited.has(mId)) continue;
      const m = mirrorCoords[mId];
      if (!m) continue;
      const mx = m.x - curX;
      const my = m.y - curY;
      const proj = mx * dx + my * dy;
      const perp = Math.abs(mx * dy - my * dx);
      if (proj > 12 && proj < bestT && perp <= hitTolerance) {
        bestT = proj;
        hitType = 'mirror';
        hitId = mId;
      }
    }

    const endX = curX + dx * bestT;
    const endY = curY + dy * bestT;
    segments.push({ x1: curX, y1: curY, x2: endX, y2: endY });

    if (hitType === 'receptor') {
      solved = true;
      break;
    }
    if (hitType === 'mirror') {
      visited.add(hitId);
      const angle = (mirrorAngles[hitId] ?? 0) % 2;
      // 0 = '/' mirror: right->up (0->3), down->left (1->2), left->down (2->1), up->right (3->0)
      // 1 = '\' mirror: right->down (0->1), down->right (1->0), left->up (2->3), up->left (3->2)
      if (angle === 0) {
        dirIdx = ([3, 2, 1, 0] as const)[dirIdx];
      } else {
        dirIdx = ([1, 0, 3, 2] as const)[dirIdx];
      }
      curX = endX;
      curY = endY;
    } else {
      break;
    }
  }

  return { segments, solved };
}

export function getBossPhase(hp: number, maxHp: number): BossPhase {
  const ratio = hp / Math.max(1, maxHp);
  if (ratio <= 0) return 5;
  if (ratio <= 0.25) return 4;
  if (ratio <= 0.5) return 3;
  if (ratio <= 0.75) return 2;
  return 1;
}

export function calculateFinalScore(save: {
  crystals: number;
  restoredIds: string[];
  completedPuzzles: string[];
  cookedPongal: boolean;
  rescuedCalf: boolean;
  bossDefeated: boolean;
  damageTaken: number;
}): number {
  const base =
    save.crystals * 2 +
    save.restoredIds.length * 45 +
    save.completedPuzzles.length * 150 +
    (save.cookedPongal ? 250 : 0) +
    (save.rescuedCalf ? 200 : 0) +
    (save.bossDefeated ? 600 : 0);
  const penalty = Math.min(250, save.damageTaken * 18);
  return Math.max(0, Math.round(base - penalty));
}

export function computeQuests(save: SaveData): QuestProgress[] {
  const paddyCount = save.restoredIds.filter((id) => id.startsWith('gf-')).length;
  const forestCount = save.restoredIds.filter((id) => id.startsWith('sf-')).length;
  const riverCount = save.restoredIds.filter((id) => id.startsWith('hr-')).length;

  return [
    {
      id: 'q-fields',
      title: 'Restore the Golden Paddy Fields',
      zone: 'golden-fields',
      current: Math.min(6, paddyCount),
      target: 6,
      completed: paddyCount >= 6,
    },
    {
      id: 'q-calf',
      title: 'Befriend the Lost Sacred Calf',
      zone: 'golden-fields',
      current: save.rescuedCalf ? 1 : 0,
      target: 1,
      completed: save.rescuedCalf,
    },
    {
      id: 'q-pongal',
      title: 'Prepare the Magical Pongal Offering',
      zone: 'golden-fields',
      current: save.cookedPongal ? 1 : 0,
      target: 1,
      completed: save.cookedPongal,
    },
    {
      id: 'q-sunlight',
      title: 'Awaken Sunlight Burst in the Forest',
      zone: 'sugarcane-forest',
      current: save.unlockedAbilities.includes('sunlightBurst') ? 1 : 0,
      target: 1,
      completed: save.unlockedAbilities.includes('sunlightBurst'),
    },
    {
      id: 'q-forest',
      title: 'Heal the Mystic Sugarcane Grove',
      zone: 'sugarcane-forest',
      current: Math.min(4, forestCount),
      target: 4,
      completed: forestCount >= 4,
    },
    {
      id: 'q-temple',
      title: 'Align the Ancient Sun Temple Mirrors',
      zone: 'sun-temple',
      current: save.sunTempleSolved ? 1 : 0,
      target: 1,
      completed: save.sunTempleSolved,
    },
    {
      id: 'q-river',
      title: 'Restart the Harvest Water Wheel',
      zone: 'harvest-river',
      current: save.waterWheelRestored ? 1 : 0,
      target: 1,
      completed: save.waterWheelRestored,
    },
    {
      id: 'q-river-life',
      title: 'Bloom the River Lotus Buds',
      zone: 'harvest-river',
      current: Math.min(4, riverCount),
      target: 4,
      completed: riverCount >= 4,
    },
    {
      id: 'q-boss',
      title: 'Restore the Withered Sun Guardian',
      zone: 'sun-sanctuary',
      current: save.bossDefeated ? 1 : 0,
      target: 1,
      completed: save.bossDefeated,
    },
  ];
}

export function createInitialSave(): SaveData {
  return {
    version: 1,
    currentZone: 'golden-fields',
    checkpointX: 140,
    checkpointY: 500,
    hp: 6,
    maxHp: 6,
    energy: 100,
    maxEnergy: 100,
    crystals: 0,
    inventory: {},
    unlockedAbilities: ['lifePulse', 'natureGrowth'],
    unlockedZones: ['golden-fields'],
    restoredIds: [],
    collectedIds: [],
    activatedMechanisms: [],
    completedPuzzles: [],
    defeatedEnemies: [],
    rescuedCalf: false,
    cookedPongal: false,
    waterWheelRestored: false,
    sunTempleSolved: false,
    bossDefeated: false,
    playTimeSec: 0,
    damageTaken: 0,
    bestScore: 0,
    savedAt: new Date().toISOString(),
  };
}

export function getNextZone(current: ZoneId): ZoneId | null {
  const idx = ZONE_ORDER.indexOf(current);
  if (idx < 0 || idx >= ZONE_ORDER.length - 1) return null;
  return ZONE_ORDER[idx + 1];
}

export function parseSaveData(raw: string | null): SaveData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!parsed.currentZone || !ZONE_ORDER.includes(parsed.currentZone)) return null;
    const base = createInitialSave();
    return {
      ...base,
      ...parsed,
      inventory: parsed.inventory && typeof parsed.inventory === 'object' ? parsed.inventory : {},
      unlockedAbilities: Array.isArray(parsed.unlockedAbilities)
        ? parsed.unlockedAbilities
        : base.unlockedAbilities,
      unlockedZones: Array.isArray(parsed.unlockedZones)
        ? parsed.unlockedZones
        : base.unlockedZones,
      restoredIds: Array.isArray(parsed.restoredIds) ? parsed.restoredIds : [],
      collectedIds: Array.isArray(parsed.collectedIds) ? parsed.collectedIds : [],
      activatedMechanisms: Array.isArray(parsed.activatedMechanisms) ? parsed.activatedMechanisms : [],
      completedPuzzles: Array.isArray(parsed.completedPuzzles) ? parsed.completedPuzzles : [],
      defeatedEnemies: Array.isArray(parsed.defeatedEnemies) ? parsed.defeatedEnemies : [],
    };
  } catch {
    return null;
  }
}

export { SAVE_STORAGE_KEY };
