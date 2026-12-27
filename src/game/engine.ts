import { gameAudio } from './audio';
import { ABILITIES, PHYSICS, ZONE_META, ZONE_ORDER } from './constants';
import { ZONES } from './levels';
import { renderGameFrame, renderTitleScene, type Particle, type PulseWave } from './renderer';
import {
  applyVariableJumpCut,
  calculateFinalScore,
  calculateJumpVelocity,
  canCastAbility,
  clamp,
  computeQuests,
  createInitialSave,
  distSq,
  getBossPhase,
  rectsOverlap,
  traceSunBeam,
} from './rules';
import { clearSave, loadSave, persistSave } from './storage';
import type {
  AbilityId,
  ActiveGrowth,
  ActivePrompt,
  BossState,
  DialogueState,
  EnemyState,
  GameScreen,
  HudSnapshot,
  InteractableDef,
  ItemId,
  Projectile,
  SaveData,
  Vec2,
  ZoneDef,
  ZoneId,
} from './types';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenKolam: (puzzleId: string, unlocksMechanism?: string) => void;
  onOpenPongal: () => void;
  onDialogue: (dialogue: DialogueState | null) => void;
  onScreenChange: (screen: GameScreen) => void;
}

const PARTICLE_POOL_SIZE = 180;

export class HarvestGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsedTime = 0;
  private hudEmitAccum = 0;
  private hitstopTimer = 0;
  private shakeTrauma = 0;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  private screen: GameScreen = 'title';
  private save: SaveData = createInitialSave();
  private zone: ZoneDef = ZONES['golden-fields'];

  // Player physics & animation state
  private px = 140;
  private py = 500;
  private vx = 0;
  private vy = 0;
  private facing: 1 | -1 = 1;
  private grounded = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpsUsed = 0;
  private scaleX = 1;
  private scaleY = 1;
  private walkCycle = 0;
  private castTimer = 0;
  private castKind: AbilityId | null = null;
  private invulnTimer = 0;
  private ghostEnergy = 100;
  private scarf: Vec2[] = [];
  private activeCheckpointId = 'gf-cp1';

  // Cooldowns
  private cooldowns: Record<AbilityId, number> = {
    lifePulse: 0,
    natureGrowth: 0,
    sunlightBurst: 0,
  };

  // Runtime zone entities
  private activeGrowths: ActiveGrowth[] = [];
  private enemies: EnemyState[] = [];
  private projectiles: Projectile[] = [];
  private nextProjectileId = 1;
  private pulses: PulseWave[] = [];
  private particles: Particle[] = [];
  private particleCursor = 0;
  private mirrorAngles: Record<string, number> = {};
  private beamSegments: { x1: number; y1: number; x2: number; y2: number }[] = [];
  private beamSolved = false;
  private boss: BossState | null = null;

  // Camera
  private cameraX = 0;
  private cameraY = 0;

  // Toast feedback
  private toastText: string | null = null;
  private toastTimer = 0;
  private victoryCelebration = false;
  private modalPaused = false;

  // Input hub
  private keys = new Set<string>();
  private touchMove: -1 | 0 | 1 = 0;
  private nearInteractable: InteractableDef | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private hasExistingSave = false;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = ctx;
    this.callbacks = callbacks;

    // Pre-allocate zero-GC particle pool
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 4,
        color: '#fde047',
        alpha: 1,
        gravity: 0,
        kind: 'circle',
      });
    }

    const loaded = loadSave();
    if (loaded) {
      this.hasExistingSave = true;
      this.save = loaded;
    }

    this.initScarf();
    this.bindEvents();
    this.handleResize();
    this.emitHud();
    this.startLoop();
  }

  private initScarf(): void {
    this.scarf = [];
    for (let i = 0; i < 6; i++) {
      this.scarf.push({ x: this.px - i * 9, y: this.py + 16 });
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas);
    }
    window.addEventListener('resize', this.handleResize);
  }

  destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    gameAudio.stopMusic();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.resizeObserver?.disconnect();
  }

  private handleResize = (): void => {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || window.innerWidth));
    const h = Math.max(240, Math.round(rect.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };

  private onWindowBlur = (): void => {
    this.keys.clear();
    this.touchMove = 0;
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.keys.clear();
      this.touchMove = 0;
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (this.screen === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startNewGame(true);
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.screen === 'playing' && !this.modalPaused) {
        this.setPaused(true);
      } else if (this.screen === 'paused') {
        this.setPaused(false);
      }
      return;
    }

    if (code === 'KeyM') {
      const s = gameAudio.getSettings();
      gameAudio.updateSettings({ muted: !s.muted });
      this.showToast(!s.muted ? 'Audio Muted' : 'Audio On');
      return;
    }

    if (this.screen !== 'playing' || this.modalPaused) return;

    const alreadyHeld = this.keys.has(code);
    this.keys.add(code);

    if (!alreadyHeld) {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        this.jumpBufferTimer = PHYSICS.jumpBufferTime;
      } else if (code === 'KeyJ') {
        this.castLifePulse();
      } else if (code === 'KeyK') {
        this.castNatureGrowth();
      } else if (code === 'KeyL') {
        this.castSunlightBurst();
      } else if (code === 'KeyE') {
        this.interact();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const code = e.code;
    this.keys.delete(code);
    if (
      (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') &&
      this.vy < 0 &&
      this.screen === 'playing'
    ) {
      this.vy = applyVariableJumpCut(this.vy);
    }
  };

  // Touch & UI button controls
  setTouchMove(dir: -1 | 0 | 1): void {
    this.touchMove = dir;
  }

  triggerJump(): void {
    if (this.screen !== 'playing' || this.modalPaused) return;
    gameAudio.unlock();
    this.jumpBufferTimer = PHYSICS.jumpBufferTime;
  }

  releaseJump(): void {
    if (this.vy < 0 && this.screen === 'playing') {
      this.vy = applyVariableJumpCut(this.vy);
    }
  }

  setModalPaused(paused: boolean): void {
    this.modalPaused = paused;
    if (paused) {
      this.keys.clear();
      this.touchMove = 0;
    }
  }

  private setScreen(next: GameScreen): void {
    this.screen = next;
    const bodyState =
      next === 'victory' || next === 'gameover'
        ? 'gameover'
        : next === 'intro'
          ? 'title'
          : next;
    document.body.dataset.state = bodyState;
    this.callbacks.onScreenChange(next);
    this.emitHud();
  }

  startNewGame(skipIntro = false): void {
    gameAudio.unlock();
    gameAudio.playClick();
    this.save = createInitialSave();
    this.hasExistingSave = true;
    persistSave(this.save);
    this.victoryCelebration = false;
    this.modalPaused = false;
    this.keys.clear();
    this.loadZone('golden-fields', true);
    if (skipIntro) {
      this.setScreen('playing');
      gameAudio.startMusic();
    } else {
      this.setScreen('intro');
    }
  }

  finishIntro(): void {
    gameAudio.unlock();
    gameAudio.playClick();
    this.setScreen('playing');
    gameAudio.startMusic();
    this.showToast('Use A/D to move, Space to jump, J for Life Pulse');
  }

  continueGame(): void {
    gameAudio.unlock();
    gameAudio.playClick();
    const loaded = loadSave();
    if (loaded) {
      this.save = loaded;
    }
    this.victoryCelebration = false;
    this.modalPaused = false;
    this.keys.clear();
    this.loadZone(this.save.currentZone, false);
    this.setScreen('playing');
    gameAudio.startMusic();
  }

  setPaused(paused: boolean): void {
    if (paused && this.screen === 'playing') {
      gameAudio.playClick();
      this.keys.clear();
      this.setScreen('paused');
    } else if (!paused && this.screen === 'paused') {
      gameAudio.playClick();
      this.setScreen('playing');
    }
  }

  returnToTitle(): void {
    gameAudio.playClick();
    this.keys.clear();
    this.modalPaused = false;
    this.setScreen('title');
  }

  restartCheckpoint(): void {
    gameAudio.playClick();
    this.save.hp = this.save.maxHp;
    this.save.energy = this.save.maxEnergy;
    this.ghostEnergy = this.save.maxEnergy;
    this.loadZone(this.save.currentZone, false);
    this.modalPaused = false;
    this.setScreen('playing');
    this.showToast('Returned to checkpoint');
  }

  resetAllSaveData(): void {
    clearSave();
    this.hasExistingSave = false;
    this.save = createInitialSave();
    this.showToast('Saved progress cleared');
    this.emitHud();
  }

  travelToZone(zoneId: ZoneId): void {
    if (!this.save.unlockedZones.includes(zoneId)) return;
    gameAudio.playClick();
    this.loadZone(zoneId, true);
    this.modalPaused = false;
    this.setScreen('playing');
    this.showToast(`Entered ${ZONES[zoneId].name}`);
  }

  loadZone(zoneId: ZoneId, useSpawn: boolean): void {
    const z = ZONES[zoneId];
    this.zone = z;
    this.save.currentZone = zoneId;
    if (!this.save.unlockedZones.includes(zoneId)) {
      this.save.unlockedZones.push(zoneId);
    }
    gameAudio.setZone(zoneId);

    this.px = useSpawn ? z.spawn.x : this.save.checkpointX;
    this.py = useSpawn ? z.spawn.y : this.save.checkpointY;
    this.save.checkpointX = this.px;
    this.save.checkpointY = this.py;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = false;
    this.jumpsUsed = 0;
    this.activeGrowths = [];
    this.projectiles = [];
    this.pulses = [];
    this.invulnTimer = 0.5;
    this.initScarf();

    // Clone enemies for this zone (skip permanently defeated ones)
    this.enemies = z.enemies
      .filter((e) => !this.save.defeatedEnemies.includes(e.id))
      .map((e) => ({
        ...e,
        vx: e.kind === 'corrupted-vine' ? 0 : 75,
        vy: 0,
        w: e.kind === 'withered-guardian' ? 48 : e.kind === 'corrupted-vine' ? 28 : 36,
        h: e.kind === 'withered-guardian' ? 64 : e.kind === 'corrupted-vine' ? 56 : 36,
        maxHp: e.hp,
        facing: 1,
        state: 'patrol',
        stateTimer: 0,
        hitFlash: 0,
        animTime: Math.random() * 6,
        baseY: e.y,
        koTimer: 0,
        restored: false,
      }));

    // Initialize sun mirrors
    this.mirrorAngles = {};
    for (const inter of z.interactables) {
      if (inter.kind === 'sun-mirror') {
        this.mirrorAngles[inter.id] = this.save.sunTempleSolved ? 1 : (inter.mirrorAngle ?? 0);
      }
    }
    this.recomputeSunBeam();

    // Initialize boss if sanctuary
    if (z.hasBoss && !this.save.bossDefeated) {
      this.boss = {
        active: true,
        name: 'The Withered Sun Guardian',
        x: 1120,
        y: 370,
        baseX: 1120,
        baseY: 370,
        w: 220,
        h: 210,
        hp: 16,
        maxHp: 16,
        phase: 1,
        action: 'idle',
        actionTimer: 1.8,
        hitFlash: 0,
        facing: -1,
        chargeGlow: 0,
      };
    } else {
      this.boss = null;
    }

    // Center camera nicely immediately
    this.cameraX = clamp(this.px - this.width * 0.35, 0, Math.max(0, z.worldWidth - this.width));
    this.cameraY = clamp(this.py - this.height * 0.62, 0, Math.max(0, z.worldHeight - this.height));

    persistSave(this.save);
    this.emitHud();
  }

  private recomputeSunBeam(): void {
    const puzzle = this.zone.sunBeamPuzzle;
    if (!puzzle) {
      this.beamSegments = [];
      this.beamSolved = false;
      return;
    }
    const mirrorCoords: Record<string, { x: number; y: number }> = {};
    let receptorCoord = { x: 0, y: 0 };
    for (const inter of this.zone.interactables) {
      if (inter.kind === 'sun-mirror') mirrorCoords[inter.id] = { x: inter.x, y: inter.y };
      if (inter.id === puzzle.receptorId) receptorCoord = { x: inter.x, y: inter.y };
    }
    const res = traceSunBeam(puzzle, mirrorCoords, this.mirrorAngles, receptorCoord);
    this.beamSegments = res.segments;
    if (res.solved && !this.beamSolved) {
      this.beamSolved = true;
      if (!this.save.sunTempleSolved) {
        this.save.sunTempleSolved = true;
        this.save.activatedMechanisms.push('sun-temple-solved');
        this.save.crystals += 75;
        this.addInventory('sun-prism', 1);
        gameAudio.playVictory();
        this.shakeTrauma = 0.45;
        this.showToast('Sun Beam Aligned! Ancient Sun Temple Awakened (+75 Crystals)');
        persistSave(this.save);
      }
    } else {
      this.beamSolved = res.solved;
    }
  }

  private addInventory(itemId: ItemId, amount = 1): void {
    this.save.inventory[itemId] = (this.save.inventory[itemId] ?? 0) + amount;
  }

  completeKolamPuzzle(puzzleId: string, unlocksMechanism?: string): void {
    if (!this.save.completedPuzzles.includes(puzzleId)) {
      this.save.completedPuzzles.push(puzzleId);
      if (unlocksMechanism && !this.save.activatedMechanisms.includes(unlocksMechanism)) {
        this.save.activatedMechanisms.push(unlocksMechanism);
      }
      this.save.crystals += 60;
      gameAudio.playVictory();
      this.spawnBurst(this.px + 16, this.py + 20, '#fef08a', 24, 'spark');
      this.showToast('Kolam Complete! Secret Golden Ledge Revealed (+60 Crystals)');
      persistSave(this.save);
      this.emitHud();
    }
  }

  completePongalCook(quality: 'perfect' | 'warm', bonusEnergy: number, bonusCrystals: number): void {
    this.save.cookedPongal = true;
    this.save.hp = this.save.maxHp;
    this.save.energy = Math.min(this.save.maxEnergy, this.save.energy + bonusEnergy);
    this.ghostEnergy = this.save.energy;
    this.save.crystals += bonusCrystals;
    this.addInventory('pongal-offering', 1);
    gameAudio.playVictory();
    this.spawnBurst(this.px + 16, this.py, '#fde047', 28, 'petal');
    this.showToast(
      quality === 'perfect'
        ? `Pongalo Pongal! Full Vitality & +${bonusCrystals} Crystals!`
        : `Warm Pongal Prepared! Vitality Restored (+${bonusCrystals} Crystals)`
    );
    persistSave(this.save);
    this.emitHud();
  }

  // Abilities
  castLifePulse(): void {
    if (!canCastAbility('lifePulse', this.save.unlockedAbilities, this.save.energy, this.cooldowns.lifePulse)) {
      return;
    }
    this.save.energy -= ABILITIES.lifePulse.cost;
    this.cooldowns.lifePulse = ABILITIES.lifePulse.cooldown;
    this.castTimer = 0.34;
    this.castKind = 'lifePulse';
    gameAudio.playLifePulse();

    const cx = this.px + PHYSICS.playerWidth / 2;
    const cy = this.py + PHYSICS.playerHeight / 2;
    const maxR = 195;

    this.pulses.push({ x: cx, y: cy, r: 16, maxR, life: 0, maxLife: 0.45, color: '#4ade80' });
    this.spawnBurst(cx, cy, '#4ade80', 18, 'leaf');

    // Restore nearby props
    let restoredAny = 0;
    for (const prop of this.zone.restorables) {
      if (this.save.restoredIds.includes(prop.id)) continue;
      const pcx = prop.x + prop.w / 2;
      const pcy = prop.y + prop.h / 2;
      if (distSq(cx, cy, pcx, pcy) <= maxR * maxR) {
        this.save.restoredIds.push(prop.id);
        const gain = prop.grantsCrystals ?? 15;
        this.save.crystals += gain;
        restoredAny++;
        this.spawnBurst(pcx, pcy, '#facc15', 14, 'petal');
      }
    }
    if (restoredAny > 0) {
      gameAudio.playRestore();
      this.showToast(`Life Restored! +${restoredAny * 15} Harvest Energy`);
      persistSave(this.save);
    }

    // Damage / restore enemies inside pulse
    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      if (distSq(cx, cy, e.x + e.w / 2, e.y + e.h / 2) <= maxR * maxR) {
        this.damageEnemy(e, e.kind === 'corrupted-vine' ? 2 : 1, e.x > cx ? 1 : -1);
      }
    }

    // Hit boss when vulnerable or close
    if (this.boss && this.boss.active && this.boss.action !== 'defeated') {
      const bcx = this.boss.x + this.boss.w / 2;
      const bcy = this.boss.y + this.boss.h / 2;
      if (distSq(cx, cy, bcx, bcy) <= (maxR + 95) * (maxR + 95)) {
        this.damageBoss(this.boss.action === 'vulnerable' ? 3 : 1);
      }
    }
    this.emitHud();
  }

  castNatureGrowth(): void {
    if (!canCastAbility('natureGrowth', this.save.unlockedAbilities, this.save.energy, this.cooldowns.natureGrowth)) {
      return;
    }
    this.save.energy -= ABILITIES.natureGrowth.cost;
    this.cooldowns.natureGrowth = ABILITIES.natureGrowth.cooldown;
    this.castTimer = 0.36;
    this.castKind = 'natureGrowth';
    gameAudio.playGrowth();

    const cx = this.px + PHYSICS.playerWidth / 2;
    const cy = this.py + PHYSICS.playerHeight;

    // Check if near a designated growth spot
    let grewSpot = false;
    for (const spot of this.zone.growthSpots) {
      if (Math.abs(spot.x - cx) < 130 && Math.abs(spot.y - cy) < 150) {
        const existing = this.activeGrowths.find((g) => g.id === spot.id);
        if (existing) {
          existing.timer = 0;
        } else {
          this.activeGrowths.push({
            id: spot.id,
            x: spot.x,
            y: spot.y,
            w: spot.width,
            h: 22,
            targetH: spot.maxH,
            timer: 0,
            duration: spot.duration,
            kind: spot.kind,
            isSpot: true,
          });
        }
        this.spawnBurst(spot.x, spot.y - 20, '#4ade80', 18, 'leaf');
        grewSpot = true;
      }
    }

    if (!grewSpot) {
      // Spawn a temporary climbable leaf platform ahead of Aru!
      const gx = clamp(cx + this.facing * 72, 60, this.zone.worldWidth - 60);
      const gy = cy;
      this.activeGrowths = this.activeGrowths.filter((g) => g.isSpot || g.id !== 'temp-leaf');
      this.activeGrowths.push({
        id: 'temp-leaf',
        x: gx,
        y: gy,
        w: 92,
        h: 18,
        targetH: 105,
        timer: 0,
        duration: 8,
        kind: 'vine-platform',
        isSpot: false,
      });
      this.spawnBurst(gx, gy - 12, '#86efac', 14, 'leaf');
    }
    this.emitHud();
  }

  castSunlightBurst(): void {
    if (!canCastAbility('sunlightBurst', this.save.unlockedAbilities, this.save.energy, this.cooldowns.sunlightBurst)) {
      if (!this.save.unlockedAbilities.includes('sunlightBurst')) {
        this.showToast('Unlock Sunlight Burst at the Sun Altar in Mystic Sugarcane Forest');
      }
      return;
    }
    this.save.energy -= ABILITIES.sunlightBurst.cost;
    this.cooldowns.sunlightBurst = ABILITIES.sunlightBurst.cooldown;
    this.castTimer = 0.28;
    this.castKind = 'sunlightBurst';
    gameAudio.playSunlight();
    this.shakeTrauma = Math.max(this.shakeTrauma, 0.22);

    const sx = this.px + PHYSICS.playerWidth / 2 + this.facing * 20;
    const sy = this.py + 26;
    this.projectiles.push({
      id: this.nextProjectileId++,
      x: sx,
      y: sy,
      vx: this.facing * 680,
      vy: 0,
      r: 12,
      kind: 'sun-bolt',
      fromPlayer: true,
      life: 0,
      maxLife: 1.4,
      damage: 2,
    });
    this.spawnBurst(sx, sy, '#fde047', 12, 'spark');
    this.emitHud();
  }

  interact(): void {
    if (this.screen !== 'playing' || this.modalPaused) return;
    gameAudio.unlock();

    // Check zone portal first
    if (this.zone.portalOut) {
      const p = this.zone.portalOut;
      if (distSq(this.px + 17, this.py + 29, p.x, p.y) < 95 * 95) {
        this.travelToZone(p.targetZone);
        if (!this.save.unlockedZones.includes(p.targetZone)) {
          this.save.unlockedZones.push(p.targetZone);
        }
        return;
      }
    }

    const inter = this.nearInteractable;
    if (!inter) return;

    switch (inter.kind) {
      case 'npc-elder':
      case 'npc-farmer':
        gameAudio.playClick();
        this.callbacks.onDialogue({
          speaker: inter.kind === 'npc-elder' ? 'Elder Kaveri' : 'Grove Keeper',
          role: 'Village Guide',
          lines: inter.dialogue ?? ['May the golden harvest guide you, Aru!'],
          index: 0,
        });
        break;

      case 'sacred-calf':
        gameAudio.playBell();
        if (!this.save.rescuedCalf) {
          this.save.rescuedCalf = true;
          this.addInventory('golden-milk', 1);
          this.addInventory('nandi-bell', 1);
          this.save.crystals += 40;
          this.save.hp = this.save.maxHp;
          this.spawnBurst(inter.x, inter.y - 40, '#fde047', 22, 'spark');
          persistSave(this.save);
        }
        this.callbacks.onDialogue({
          speaker: 'Sacred Calf',
          role: 'Festival Companion',
          lines: inter.dialogue ?? ['The calf chimes joyfully and shares Golden Milk with you!'],
          index: 0,
        });
        break;

      case 'pongal-pot':
        gameAudio.playClick();
        this.callbacks.onOpenPongal();
        break;

      case 'kolam-shrine':
        if (inter.puzzleId) {
          gameAudio.playClick();
          this.callbacks.onOpenKolam(inter.puzzleId, inter.unlocksMechanism);
        }
        break;

      case 'sun-mirror':
        gameAudio.playChime(1);
        this.mirrorAngles[inter.id] = ((this.mirrorAngles[inter.id] ?? 0) + 1) % 2;
        this.recomputeSunBeam();
        this.spawnBurst(inter.x, inter.y, '#fef08a', 12, 'spark');
        break;

      case 'water-wheel':
        if (!this.save.waterWheelRestored) {
          this.save.waterWheelRestored = true;
          this.save.activatedMechanisms.push('water-wheel-restored');
          this.save.crystals += 80;
          gameAudio.playVictory();
          this.spawnBurst(inter.x, inter.y - 40, '#2dd4bf', 28, 'petal');
          this.showToast('Ancient Water Wheel Restored! River Flows Again (+80 Crystals)');
          persistSave(this.save);
        }
        this.callbacks.onDialogue({
          speaker: 'Harvest Water Wheel',
          role: 'Ancient Mechanism',
          lines: inter.dialogue ?? ['Clear water sparkles down the valley once more!'],
          index: 0,
        });
        break;

      case 'sunlight-altar':
        if (!this.save.unlockedAbilities.includes('sunlightBurst')) {
          this.save.unlockedAbilities.push('sunlightBurst');
          this.save.crystals += 50;
          gameAudio.playVictory();
          this.spawnBurst(inter.x, inter.y - 60, '#fde047', 30, 'spark');
          persistSave(this.save);
        }
        this.callbacks.onDialogue({
          speaker: 'Ancient Sun Altar',
          role: 'Ability Unlocked',
          lines: inter.dialogue ?? ['You awakened Sunlight Burst [L]!'],
          index: 0,
        });
        break;

      case 'checkpoint':
        this.save.checkpointX = inter.x - 16;
        this.save.checkpointY = inter.y - PHYSICS.playerHeight - 6;
        this.save.hp = this.save.maxHp;
        this.save.energy = this.save.maxEnergy;
        this.ghostEnergy = this.save.maxEnergy;
        this.activeCheckpointId = inter.id;
        gameAudio.playRestore();
        this.spawnBurst(inter.x, inter.y - 45, '#4ade80', 16, 'petal');
        this.showToast('Checkpoint Saved & Vitality Restored');
        persistSave(this.save);
        break;
    }
    this.emitHud();
  }

  private damageEnemy(e: EnemyState, dmg: number, dir: number): void {
    e.hp -= dmg;
    e.hitFlash = 0.14;
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
    this.shakeTrauma = Math.max(this.shakeTrauma, 0.25);
    gameAudio.playHit(dmg >= 2);
    this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, '#fde047', 12, 'spark');

    if (e.hp <= 0) {
      e.state = 'ko';
      e.koTimer = 0;
      e.restored = true;
      e.vx = dir * 130;
      e.vy = -160;
      this.save.crystals += 20;
      if (!this.save.defeatedEnemies.includes(e.id)) {
        this.save.defeatedEnemies.push(e.id);
      }
      persistSave(this.save);
    } else {
      e.vx = dir * 160;
    }
  }

  private damageBoss(dmg: number): void {
    if (!this.boss || !this.boss.active || this.boss.action === 'defeated' || this.boss.action === 'restoring') {
      return;
    }
    this.boss.hp = Math.max(0, this.boss.hp - dmg);
    this.boss.hitFlash = 0.14;
    this.hitstopTimer = 0.06;
    this.shakeTrauma = Math.max(this.shakeTrauma, 0.42);
    gameAudio.playHit(true);
    this.spawnBurst(this.boss.x + this.boss.w * 0.4, this.boss.y + this.boss.h * 0.45, '#fde047', 20, 'spark');

    this.boss.phase = getBossPhase(this.boss.hp, this.boss.maxHp);
    if (this.boss.hp <= 0) {
      this.boss.action = 'restoring';
      this.boss.actionTimer = 2.0;
      this.victoryCelebration = true;
      this.projectiles = [];
      gameAudio.playVictory();
      this.showToast('The Sun Guardian is being restored to golden light!');
    }
  }

  private hurtPlayer(dmg: number, sourceX: number): void {
    if (this.invulnTimer > 0 || this.screen !== 'playing' || this.victoryCelebration) return;
    this.save.hp = Math.max(0, this.save.hp - dmg);
    this.save.damageTaken += dmg;
    this.invulnTimer = PHYSICS.hitInvulnTime;
    this.hitstopTimer = 0.055;
    this.shakeTrauma = 0.55;
    const dir = this.px + 17 >= sourceX ? 1 : -1;
    this.vx = dir * PHYSICS.knockbackX;
    this.vy = PHYSICS.knockbackY;
    this.grounded = false;
    gameAudio.playHurt();
    this.spawnBurst(this.px + 17, this.py + 29, '#f43f5e', 14, 'spark');

    if (this.save.hp <= 0) {
      this.setScreen('gameover');
    }
    this.emitHud();
  }

  private showToast(text: string): void {
    this.toastText = text;
    this.toastTimer = 3.2;
  }

  private spawnBurst(x: number, y: number, color: string, count: number, kind: Particle['kind']): void {
    for (let i = 0; i < count; i++) {
      const pt = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 65 + Math.random() * 190;
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(ang) * spd;
      pt.vy = Math.sin(ang) * spd - 45;
      pt.life = 0;
      pt.maxLife = 0.45 + Math.random() * 0.45;
      pt.size = 3.5 + Math.random() * 4;
      pt.color = color;
      pt.alpha = 0.95;
      pt.gravity = kind === 'leaf' || kind === 'petal' ? 95 : 220;
      pt.kind = kind;
    }
  }

  private startLoop(): void {
    this.lastTime = performance.now();
    const step = (now: number) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      this.elapsedTime += dt;

      if (this.screen === 'playing' && !this.modalPaused) {
        this.update(dt);
      } else if (this.screen === 'victory') {
        this.updateParticles(dt);
        if (Math.random() < 0.08) {
          this.spawnBurst(
            this.cameraX + Math.random() * this.width,
            Math.random() * this.height * 0.45,
            Math.random() > 0.5 ? '#fde047' : '#4ade80',
            12,
            'petal'
          );
        }
      }

      this.render();
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  private update(dt: number): void {
    // Camera shake decay & particles keep ticking during hitstop
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.9);
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
      if (this.toastTimer === 0) this.toastText = null;
    }
    this.updateParticles(dt);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    this.save.playTimeSec += dt;

    // Cooldowns & timers
    this.cooldowns.lifePulse = Math.max(0, this.cooldowns.lifePulse - dt);
    this.cooldowns.natureGrowth = Math.max(0, this.cooldowns.natureGrowth - dt);
    this.cooldowns.sunlightBurst = Math.max(0, this.cooldowns.sunlightBurst - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.castTimer = Math.max(0, this.castTimer - dt);

    // Passive energy regeneration
    if (this.save.energy < this.save.maxEnergy) {
      this.save.energy = Math.min(this.save.maxEnergy, this.save.energy + PHYSICS.maxEnergyRegen * dt);
    }
    // Trailing ghost energy bar
    this.ghostEnergy += (this.save.energy - this.ghostEnergy) * Math.min(1, dt * 4.5);

    // Dynamic platforms (moving lotus pads + mechanism-gated golden ledges)
    const runtimePlatforms = this.zone.platforms.map((def) => {
      let x = def.x;
      let y = def.y;
      if (def.moveAxis === 'x' && def.moveDist && def.moveSpeed) {
        x += Math.sin(this.elapsedTime * def.moveSpeed + (def.movePhase ?? 0)) * def.moveDist;
      } else if (def.moveAxis === 'y' && def.moveDist && def.moveSpeed) {
        y += Math.sin(this.elapsedTime * def.moveSpeed + (def.movePhase ?? 0)) * def.moveDist;
      }
      const visible = !def.requiresMechanism || this.save.activatedMechanisms.includes(def.requiresMechanism);
      return { def, x, y, visible };
    });

    // Update active grown platforms
    for (let i = this.activeGrowths.length - 1; i >= 0; i--) {
      const g = this.activeGrowths[i];
      g.timer += dt;
      g.h += (g.targetH - g.h) * Math.min(1, dt * 9);
      if (g.timer >= g.duration) {
        this.activeGrowths.splice(i, 1);
      }
    }

    // Horizontal input
    let moveInput = this.touchMove;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) moveInput = -1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) moveInput = 1;

    if (moveInput !== 0) {
      this.facing = moveInput > 0 ? 1 : -1;
      const accel = this.grounded ? PHYSICS.runAccel : PHYSICS.airAccel;
      this.vx += moveInput * accel * dt;
      this.vx = clamp(this.vx, -PHYSICS.moveSpeed, PHYSICS.moveSpeed);
    } else {
      const drag = this.grounded ? PHYSICS.groundDrag : PHYSICS.airDrag;
      if (Math.abs(this.vx) <= drag * dt) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * drag * dt;
    }

    // Coyote & jump buffer
    if (this.grounded) {
      this.coyoteTimer = PHYSICS.coyoteTime;
      this.jumpsUsed = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      const jump = calculateJumpVelocity(this.grounded, this.coyoteTimer, this.jumpsUsed);
      if (jump) {
        this.vy = jump.vy;
        this.jumpsUsed = jump.nextJumpsUsed;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.scaleX = 0.84;
        this.scaleY = 1.18;
        gameAudio.playJump(jump.isDouble);
        this.spawnBurst(this.px + 17, this.py + PHYSICS.playerHeight, jump.isDouble ? '#86efac' : '#fde68a', 6, 'leaf');
      }
    }

    // Gravity
    this.vy = Math.min(PHYSICS.maxFallSpeed, this.vy + PHYSICS.gravity * dt);

    // Move X
    this.px += this.vx * dt;
    this.px = clamp(this.px, 10, this.zone.worldWidth - PHYSICS.playerWidth - 10);

    // Move Y + platform landings
    const prevBottom = this.py + PHYSICS.playerHeight;
    this.py += this.vy * dt;
    const wasGrounded = this.grounded;
    this.grounded = false;

    const allSolids = [
      ...runtimePlatforms.filter((p) => p.visible).map((p) => ({
        x: p.x,
        y: p.y,
        w: p.def.w,
        h: p.def.h,
        oneWay: Boolean(p.def.oneWay),
      })),
      ...this.activeGrowths.map((g) => ({
        x: g.x - g.w / 2,
        y: g.y - g.h,
        w: g.w,
        h: 18,
        oneWay: true,
      })),
    ];

    if (this.vy >= 0) {
      for (const s of allSolids) {
        if (
          this.px + PHYSICS.playerWidth > s.x + 4 &&
          this.px < s.x + s.w - 4 &&
          prevBottom <= s.y + 18 &&
          this.py + PHYSICS.playerHeight >= s.y
        ) {
          this.py = s.y - PHYSICS.playerHeight;
          this.vy = 0;
          this.grounded = true;
          if (!wasGrounded) {
            this.scaleX = 1.2;
            this.scaleY = 0.82;
            gameAudio.playLand();
            this.spawnBurst(this.px + 17, this.py + PHYSICS.playerHeight, '#fde68a', 4, 'circle');
          }
          break;
        }
      }
    }

    // Fall into water/pit -> gentle respawn at checkpoint with minor damage
    if (this.py > this.zone.worldHeight + 120) {
      this.hurtPlayer(1, this.px);
      if (this.save.hp > 0) {
        this.px = this.save.checkpointX;
        this.py = this.save.checkpointY;
        this.vx = 0;
        this.vy = 0;
      }
    }

    // Squash & stretch damping + walk cycle synced to movement speed
    this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 12);
    this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 12);
    if (this.grounded && Math.abs(this.vx) > 20) {
      this.walkCycle += Math.abs(this.vx) * dt * 0.045;
    }

    // Multi-segment scarf physics follow
    const anchorX = this.px + PHYSICS.playerWidth / 2 - this.facing * 8;
    const anchorY = this.py + 16;
    this.scarf[0].x = anchorX;
    this.scarf[0].y = anchorY;
    for (let i = 1; i < this.scarf.length; i++) {
      const prev = this.scarf[i - 1];
      const cur = this.scarf[i];
      cur.x -= this.facing * 45 * dt;
      cur.y += Math.sin(this.elapsedTime * 7 - i * 0.9) * 28 * dt;
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const d = Math.hypot(dx, dy) || 1;
      const segLen = 9.5;
      if (d > segLen) {
        cur.x = prev.x + (dx / d) * segLen;
        cur.y = prev.y + (dy / d) * segLen;
      }
    }

    // Collectibles pickup
    const pRect = { x: this.px, y: this.py, w: PHYSICS.playerWidth, h: PHYSICS.playerHeight };
    for (const col of this.zone.collectibles) {
      if (col.collected || this.save.collectedIds.includes(col.id)) continue;
      if (rectsOverlap(pRect, { x: col.x - 18, y: col.y - 18, w: 36, h: 36 })) {
        this.save.collectedIds.push(col.id);
        if (col.itemId === 'harvest-crystal') {
          this.save.crystals += col.value ?? 15;
          gameAudio.playCrystal();
        } else {
          this.addInventory(col.itemId, 1);
          this.save.crystals += 25;
          gameAudio.playRestore();
          this.showToast(`Collected ${col.itemId.replace(/-/g, ' ')}!`);
        }
        this.spawnBurst(col.x, col.y, '#fef08a', 10, 'spark');
        persistSave(this.save);
      }
    }

    // Find closest interactable or portal
    let best: InteractableDef | null = null;
    let bestD = 92 * 92;
    for (const inter of this.zone.interactables) {
      const d = distSq(this.px + 17, this.py + 29, inter.x, inter.y - 24);
      if (d < bestD) {
        bestD = d;
        best = inter;
      }
    }
    this.nearInteractable = best;

    // Update enemies
    this.updateEnemies(dt, pRect);

    // Update boss
    this.updateBoss(dt, pRect);

    // Update projectiles
    this.updateProjectiles(dt, pRect);

    // Update expanding pulse waves
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const pl = this.pulses[i];
      pl.life += dt;
      pl.r = (pl.life / pl.maxLife) * pl.maxR;
      if (pl.life >= pl.maxLife) this.pulses.splice(i, 1);
    }

    // Smooth camera follow with gentle look-ahead
    const targetX = clamp(
      this.px + this.facing * 80 - this.width * 0.45,
      0,
      Math.max(0, this.zone.worldWidth - this.width)
    );
    const targetY = clamp(
      this.py - this.height * 0.56,
      0,
      Math.max(0, this.zone.worldHeight - this.height)
    );
    this.cameraX += (targetX - this.cameraX) * Math.min(1, dt * 6.5);
    this.cameraY += (targetY - this.cameraY) * Math.min(1, dt * 5.0);

    // Throttled HUD updates (avoid 60Hz React reconciliation)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateEnemies(dt: number, pRect: { x: number; y: number; w: number; h: number }): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.hitFlash = Math.max(0, e.hitFlash - dt);

      if (e.state === 'ko') {
        e.koTimer += dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vy += 680 * dt;
        if (e.koTimer > 0.45) {
          this.enemies.splice(i, 1);
        }
        continue;
      }

      const dToPlayer = Math.hypot(this.px - e.x, this.py - e.y);

      if (e.kind === 'shadow-sprite') {
        e.x += e.vx * dt;
        e.y = e.baseY + Math.sin(this.elapsedTime * 2.5 + e.animTime) * 18;
        if (e.x < e.patrolMinX) {
          e.x = e.patrolMinX;
          e.vx = Math.abs(e.vx);
        } else if (e.x > e.patrolMaxX) {
          e.x = e.patrolMaxX;
          e.vx = -Math.abs(e.vx);
        }
        // Telegraph dive / orb when close
        e.stateTimer += dt;
        if (e.state === 'patrol' && dToPlayer < 250 && e.stateTimer > 2.2) {
          e.state = 'telegraph';
          e.stateTimer = 0;
        } else if (e.state === 'telegraph' && e.stateTimer > 0.55) {
          e.state = 'attack';
          e.stateTimer = 0;
          const dx = this.px + 17 - (e.x + e.w / 2);
          const dy = this.py + 29 - (e.y + e.h / 2);
          const d = Math.hypot(dx, dy) || 1;
          this.projectiles.push({
            id: this.nextProjectileId++,
            x: e.x + e.w / 2,
            y: e.y + e.h / 2,
            vx: (dx / d) * 260,
            vy: (dy / d) * 260,
            r: 8,
            kind: 'shadow-orb',
            fromPlayer: false,
            life: 0,
            maxLife: 2.2,
            damage: 1,
          });
        } else if (e.state === 'attack' && e.stateTimer > 0.35) {
          e.state = 'patrol';
          e.stateTimer = 0;
        }
      } else if (e.kind === 'withered-guardian') {
        e.x += e.vx * dt;
        if (e.x < e.patrolMinX) {
          e.x = e.patrolMinX;
          e.vx = 68;
        } else if (e.x > e.patrolMaxX) {
          e.x = e.patrolMaxX;
          e.vx = -68;
        }
        e.stateTimer += dt;
        if (e.state === 'patrol' && dToPlayer < 190 && e.stateTimer > 2.0) {
          e.state = 'telegraph';
          e.stateTimer = 0;
        } else if (e.state === 'telegraph' && e.stateTimer > 0.65) {
          e.state = 'attack';
          e.stateTimer = 0;
          const dir = this.px < e.x ? -1 : 1;
          this.projectiles.push({
            id: this.nextProjectileId++,
            x: e.x + e.w / 2,
            y: e.y + e.h - 10,
            vx: dir * 240,
            vy: 0,
            r: 14,
            kind: 'shockwave',
            fromPlayer: false,
            life: 0,
            maxLife: 1.5,
            damage: 1,
          });
        } else if (e.state === 'attack' && e.stateTimer > 0.5) {
          e.state = 'patrol';
          e.stateTimer = 0;
        }
      } else {
        // Corrupted vine: gentle telegraph pulse when player approaches
        e.stateTimer += dt;
        if (e.state === 'patrol' && dToPlayer < 120 && e.stateTimer > 1.8) {
          e.state = 'telegraph';
          e.stateTimer = 0;
        } else if (e.state === 'telegraph' && e.stateTimer > 0.5) {
          e.state = 'attack';
          e.stateTimer = 0;
        } else if (e.state === 'attack' && e.stateTimer > 0.4) {
          e.state = 'patrol';
          e.stateTimer = 0;
        }
      }

      if (rectsOverlap(pRect, { x: e.x + 4, y: e.y + 4, w: e.w - 8, h: e.h - 8 })) {
        this.hurtPlayer(1, e.x + e.w / 2);
      }
    }
  }

  private updateBoss(dt: number, pRect: { x: number; y: number; w: number; h: number }): void {
    const b = this.boss;
    if (!b || !b.active) return;

    b.hitFlash = Math.max(0, b.hitFlash - dt);
    b.actionTimer -= dt;

    if (b.action === 'restoring') {
      if (Math.random() < 0.45) {
        this.spawnBurst(b.x + Math.random() * b.w, b.y + Math.random() * b.h, '#fde047', 3, 'petal');
      }
      if (b.actionTimer <= 0) {
        b.action = 'defeated';
        this.save.bossDefeated = true;
        this.save.crystals += 250;
        this.addInventory('sun-crest', 1);
        const finalScore = calculateFinalScore(this.save);
        this.save.bestScore = Math.max(this.save.bestScore, finalScore);
        persistSave(this.save);
        this.setScreen('victory');
      }
      return;
    }

    if (b.action === 'defeated') return;

    if (b.actionTimer <= 0) {
      if (b.action === 'idle' || b.action === 'vulnerable') {
        const pick = Math.random();
        if (pick < 0.5) {
          b.action = 'telegraph-orb';
          b.actionTimer = 0.72;
          gameAudio.playBossTelegraph();
        } else {
          b.action = 'telegraph-wave';
          b.actionTimer = 0.78;
          gameAudio.playBossTelegraph();
        }
      } else if (b.action === 'telegraph-orb') {
        // Phase-scaled shadow orb volley
        const count = b.phase >= 3 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const angle = Math.PI + (i - (count - 1) / 2) * 0.24;
          const speed = 290 + b.phase * 25;
          this.projectiles.push({
            id: this.nextProjectileId++,
            x: b.x + 25,
            y: b.y + 85,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            r: 13,
            kind: 'shadow-orb',
            fromPlayer: false,
            life: 0,
            maxLife: 3.4,
            damage: 1,
          });
        }
        b.action = 'vulnerable';
        b.actionTimer = 2.6;
      } else if (b.action === 'telegraph-wave') {
        this.shakeTrauma = Math.max(this.shakeTrauma, 0.45);
        this.projectiles.push({
          id: this.nextProjectileId++,
          x: b.x + 20,
          y: 572,
          vx: -310 - b.phase * 22,
          vy: 0,
          r: 18,
          kind: 'shockwave',
          fromPlayer: false,
          life: 0,
          maxLife: 4.0,
          damage: 1,
        });
        b.action = 'vulnerable';
        b.actionTimer = 2.4;
      }
    }

    if (rectsOverlap(pRect, { x: b.x + 24, y: b.y + 24, w: b.w - 48, h: b.h - 24 })) {
      this.hurtPlayer(1, b.x + b.w / 2);
    }
  }

  private updateProjectiles(dt: number, pRect: { x: number; y: number; w: number; h: number }): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life += dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.life >= pr.maxLife || pr.x < -60 || pr.x > this.zone.worldWidth + 60) {
        this.projectiles.splice(i, 1);
        continue;
      }

      const prRect = { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 };

      if (pr.fromPlayer) {
        let hit = false;
        for (const e of this.enemies) {
          if (e.state === 'ko') continue;
          if (rectsOverlap(prRect, { x: e.x, y: e.y, w: e.w, h: e.h })) {
            this.damageEnemy(e, pr.damage, pr.vx >= 0 ? 1 : -1);
            hit = true;
            break;
          }
        }
        if (!hit && this.boss && this.boss.active && this.boss.action !== 'defeated') {
          if (rectsOverlap(prRect, { x: this.boss.x, y: this.boss.y, w: this.boss.w, h: this.boss.h })) {
            this.damageBoss(this.boss.action === 'vulnerable' ? pr.damage + 1 : pr.damage);
            hit = true;
          }
        }
        if (hit) this.projectiles.splice(i, 1);
      } else {
        if (rectsOverlap(prRect, pRect)) {
          this.hurtPlayer(pr.damage, pr.x);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        pt.active = false;
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
    }
  }

  private render(): void {
    if (this.screen === 'title' || this.screen === 'intro') {
      renderTitleScene(this.ctx, this.width, this.height, this.elapsedTime);
      return;
    }

    const shakeMag = this.shakeTrauma * this.shakeTrauma * 14;
    const shakeX = (Math.random() - 0.5) * 2 * shakeMag;
    const shakeY = (Math.random() - 0.5) * 2 * shakeMag;

    const runtimePlatforms = this.zone.platforms.map((def) => {
      let x = def.x;
      let y = def.y;
      if (def.moveAxis === 'x' && def.moveDist && def.moveSpeed) {
        x += Math.sin(this.elapsedTime * def.moveSpeed + (def.movePhase ?? 0)) * def.moveDist;
      } else if (def.moveAxis === 'y' && def.moveDist && def.moveSpeed) {
        y += Math.sin(this.elapsedTime * def.moveSpeed + (def.movePhase ?? 0)) * def.moveDist;
      }
      const visible = !def.requiresMechanism || this.save.activatedMechanisms.includes(def.requiresMechanism);
      return { def, x, y, visible };
    });

    renderGameFrame(this.ctx, this.width, this.height, {
      zone: this.zone,
      time: this.elapsedTime,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      shakeX,
      shakeY,
      player: {
        x: this.px,
        y: this.py,
        w: PHYSICS.playerWidth,
        h: PHYSICS.playerHeight,
        vx: this.vx,
        vy: this.vy,
        facing: this.facing,
        grounded: this.grounded,
        scaleX: this.scaleX,
        scaleY: this.scaleY,
        walkCycle: this.walkCycle,
        castTimer: this.castTimer,
        castKind: this.castKind,
        invulnTimer: this.invulnTimer,
        scarf: this.scarf,
        victoryPose: this.victoryCelebration,
      },
      platforms: runtimePlatforms,
      restorables: this.zone.restorables.map((r) => ({
        ...r,
        restored: this.save.restoredIds.includes(r.id),
      })),
      collectibles: this.zone.collectibles.map((c) => ({
        ...c,
        collected: this.save.collectedIds.includes(c.id),
      })),
      growthSpots: this.zone.growthSpots,
      activeGrowths: this.activeGrowths,
      enemies: this.enemies,
      interactables: this.zone.interactables,
      mirrorAngles: this.mirrorAngles,
      beamSegments: this.beamSegments,
      beamSolved: this.beamSolved,
      boss: this.boss,
      projectiles: this.projectiles,
      pulses: this.pulses,
      particles: this.particles,
      rescuedCalf: this.save.rescuedCalf,
      waterWheelRestored: this.save.waterWheelRestored,
      cookedPongal: this.save.cookedPongal,
      sunTempleSolved: this.save.sunTempleSolved,
      activatedMechanisms: new Set(this.save.activatedMechanisms),
      completedPuzzles: new Set(this.save.completedPuzzles),
      unlockedAbilities: this.save.unlockedAbilities,
      activeCheckpointId: this.activeCheckpointId,
      nearInteractableId: this.nearInteractable?.id ?? null,
      victoryCelebration: this.victoryCelebration,
    });
  }

  private emitHud(): void {
    const quests = computeQuests(this.save);
    const activeQuest =
      quests.find((q) => q.zone === this.zone.id && !q.completed) ??
      quests.find((q) => !q.completed) ??
      quests[quests.length - 1];

    const totalRestorables = Object.values(ZONES).reduce((acc, z) => acc + z.restorables.length, 0);
    const zoneRestorables = this.zone.restorables;
    const zoneRestoredCount = zoneRestorables.filter((r) => this.save.restoredIds.includes(r.id)).length;
    const zoneProgressPct =
      zoneRestorables.length > 0 ? Math.round((zoneRestoredCount / zoneRestorables.length) * 100) : 100;

    let prompt: ActivePrompt | null = null;
    if (this.zone.portalOut && distSq(this.px + 17, this.py + 29, this.zone.portalOut.x, this.zone.portalOut.y) < 95 * 95) {
      prompt = {
        id: 'portal',
        label: this.zone.portalOut.label,
        keyHint: 'E',
        kind: 'zone-portal',
      };
    } else if (this.nearInteractable) {
      prompt = {
        id: this.nearInteractable.id,
        label: this.nearInteractable.label,
        keyHint: 'E',
        kind: this.nearInteractable.kind,
      };
    }

    const score = calculateFinalScore(this.save);

    this.callbacks.onHudUpdate({
      screen: this.screen,
      zoneId: this.zone.id,
      zoneName: ZONE_META[this.zone.id].name,
      zoneSubtitle: ZONE_META[this.zone.id].subtitle,
      hp: this.save.hp,
      maxHp: this.save.maxHp,
      energy: this.save.energy,
      maxEnergy: this.save.maxEnergy,
      ghostEnergy: this.ghostEnergy,
      crystals: this.save.crystals,
      score,
      bestScore: Math.max(this.save.bestScore, score),
      restoredCount: this.save.restoredIds.length,
      restorableTotal: totalRestorables,
      zoneProgressPct,
      unlockedAbilities: [...this.save.unlockedAbilities],
      unlockedZones: [...this.save.unlockedZones],
      cooldowns: { ...this.cooldowns },
      maxCooldowns: {
        lifePulse: ABILITIES.lifePulse.cooldown,
        natureGrowth: ABILITIES.natureGrowth.cooldown,
        sunlightBurst: ABILITIES.sunlightBurst.cooldown,
      },
      inventory: { ...this.save.inventory },
      activeQuestTitle: activeQuest.title,
      activeQuestProgress: `${activeQuest.current}/${activeQuest.target}`,
      quests,
      prompt,
      boss: this.boss
        ? {
            active: this.boss.active,
            name: this.boss.name,
            hp: this.boss.hp,
            maxHp: this.boss.maxHp,
            phase: this.boss.phase,
            action: this.boss.action,
          }
        : null,
      hasSave: this.hasExistingSave && ZONE_ORDER.includes(this.save.currentZone),
      playTimeSec: this.save.playTimeSec,
      damageTaken: this.save.damageTaken,
      rescuedCalf: this.save.rescuedCalf,
      cookedPongal: this.save.cookedPongal,
      sunTempleSolved: this.save.sunTempleSolved,
      waterWheelRestored: this.save.waterWheelRestored,
      bossDefeated: this.save.bossDefeated,
      toast: this.toastText,
      lowHp: this.save.hp <= 2 && this.screen === 'playing',
    });
  }
}
