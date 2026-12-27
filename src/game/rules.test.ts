import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyVariableJumpCut,
  calculateFinalScore,
  calculateJumpVelocity,
  canCastAbility,
  computeQuests,
  createInitialSave,
  evaluatePongalCook,
  getBossPhase,
  getNextZone,
  parseSaveData,
  rectsOverlap,
  traceSunBeam,
  validateKolamStep,
} from './rules';

test('rectsOverlap detects collisions and non-overlapping boxes', () => {
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }), true);
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 }), false);
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 20, w: 5, h: 5 }), false);
});

test('canCastAbility respects unlock state, cooldown, and energy', () => {
  assert.equal(canCastAbility('lifePulse', ['lifePulse'], 20, 0), true);
  assert.equal(canCastAbility('lifePulse', ['lifePulse'], 10, 0), false);
  assert.equal(canCastAbility('lifePulse', ['lifePulse'], 50, 0.2), false);
  assert.equal(canCastAbility('sunlightBurst', ['lifePulse'], 100, 0), false);
  assert.equal(canCastAbility('sunlightBurst', ['lifePulse', 'sunlightBurst'], 30, 0), true);
});

test('jump mechanics support coyote time, double jump, and variable jump cut', () => {
  const first = calculateJumpVelocity(true, 0, 0);
  assert.ok(first);
  assert.equal(first.isDouble, false);
  assert.equal(first.nextJumpsUsed, 1);

  const coyote = calculateJumpVelocity(false, 0.08, 0);
  assert.ok(coyote);
  assert.equal(coyote.isDouble, false);

  const second = calculateJumpVelocity(false, 0, 1);
  assert.ok(second);
  assert.equal(second.isDouble, true);
  assert.equal(second.nextJumpsUsed, 2);

  assert.equal(calculateJumpVelocity(false, 0, 2), null);
  assert.equal(applyVariableJumpCut(-400), -180);
  assert.equal(applyVariableJumpCut(200), 200);
});

test('validateKolamStep checks sequence and resets on wrong dot', () => {
  const seq = [1, 3, 5, 2, 4];
  const s1 = validateKolamStep(seq, [], 1);
  assert.equal(s1.status, 'continue');
  assert.deepEqual(s1.nextProgress, [1]);

  const wrong = validateKolamStep(seq, [1], 2);
  assert.equal(wrong.status, 'wrong');
  assert.deepEqual(wrong.nextProgress, []);

  const done = validateKolamStep(seq, [1, 3, 5, 2], 4);
  assert.equal(done.status, 'complete');
  assert.deepEqual(done.nextProgress, [1, 3, 5, 2, 4]);
});

test('evaluatePongalCook scores golden sweet spot correctly', () => {
  const missing = evaluatePongalCook(72, false);
  assert.equal(missing.quality, 'needs-heat');
  const perfect = evaluatePongalCook(72, true);
  assert.equal(perfect.quality, 'perfect');
  assert.equal(perfect.bonusEnergy, 100);
  const warm = evaluatePongalCook(40, true);
  assert.equal(warm.quality, 'warm');
});

test('traceSunBeam reflects through mirrors and solves receptor', () => {
  const puzzle = {
    sourceX: 0,
    sourceY: 0,
    sourceDir: 0 as const, // right
    mirrorIds: ['m1', 'm2'],
    receptorId: 'rec',
  };
  const mirrors = {
    m1: { x: 200, y: 0 },
    m2: { x: 200, y: 200 },
  };
  const receptor = { x: 400, y: 200 };

  // m1 = '\' (1): right->down; m2 = '\' (1): down->right -> hits receptor!
  const solved = traceSunBeam(puzzle, mirrors, { m1: 1, m2: 1 }, receptor);
  assert.equal(solved.solved, true);
  assert.equal(solved.segments.length, 3);

  // m1 = '/' (0): right->up -> misses receptor
  const unsolved = traceSunBeam(puzzle, mirrors, { m1: 0, m2: 1 }, receptor);
  assert.equal(unsolved.solved, false);
});

test('boss phase transitions scale cleanly from 1 to 5', () => {
  assert.equal(getBossPhase(100, 100), 1);
  assert.equal(getBossPhase(70, 100), 2);
  assert.equal(getBossPhase(45, 100), 3);
  assert.equal(getBossPhase(20, 100), 4);
  assert.equal(getBossPhase(0, 100), 5);
});

test('quests, score calculation, zone progression, and save serialization work', () => {
  const save = createInitialSave();
  save.crystals = 100;
  save.restoredIds = ['gf-1', 'gf-2', 'gf-3', 'gf-4', 'gf-5', 'gf-6'];
  save.rescuedCalf = true;
  save.cookedPongal = true;
  save.bossDefeated = true;
  save.damageTaken = 2;

  const quests = computeQuests(save);
  assert.equal(quests.find((q) => q.id === 'q-fields')?.completed, true);
  assert.equal(quests.find((q) => q.id === 'q-calf')?.completed, true);
  assert.equal(quests.find((q) => q.id === 'q-pongal')?.completed, true);
  assert.equal(quests.find((q) => q.id === 'q-boss')?.completed, true);

  const score = calculateFinalScore(save);
  assert.ok(score > 1000);

  assert.equal(getNextZone('golden-fields'), 'sugarcane-forest');
  assert.equal(getNextZone('sun-sanctuary'), null);

  const roundTripped = parseSaveData(JSON.stringify(save));
  assert.ok(roundTripped);
  assert.equal(roundTripped.crystals, 100);
  assert.equal(roundTripped.cookedPongal, true);
  assert.equal(parseSaveData('not-json'), null);
});
