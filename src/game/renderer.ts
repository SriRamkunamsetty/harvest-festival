import type {
  ActiveGrowth,
  BossState,
  CollectibleDef,
  DecorationDef,
  EnemyState,
  GrowthSpotDef,
  InteractableDef,
  PlatformDef,
  Projectile,
  RestorableProp,
  Vec2,
  ZoneDef,
} from './types';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
  gravity: number;
  kind: 'circle' | 'leaf' | 'spark' | 'ring' | 'petal';
}

export interface PulseWave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface PlayerRenderState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  scaleX: number;
  scaleY: number;
  walkCycle: number;
  castTimer: number;
  castKind: 'lifePulse' | 'natureGrowth' | 'sunlightBurst' | null;
  invulnTimer: number;
  scarf: Vec2[];
  victoryPose: boolean;
}

export interface RenderContextState {
  zone: ZoneDef;
  time: number;
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  player: PlayerRenderState;
  platforms: { def: PlatformDef; x: number; y: number; visible: boolean }[];
  restorables: (RestorableProp & { restored: boolean })[];
  collectibles: (CollectibleDef & { collected: boolean })[];
  growthSpots: GrowthSpotDef[];
  activeGrowths: ActiveGrowth[];
  enemies: EnemyState[];
  interactables: InteractableDef[];
  mirrorAngles: Record<string, number>;
  beamSegments: { x1: number; y1: number; x2: number; y2: number }[];
  beamSolved: boolean;
  boss: BossState | null;
  projectiles: Projectile[];
  pulses: PulseWave[];
  particles: Particle[];
  rescuedCalf: boolean;
  waterWheelRestored: boolean;
  cookedPongal: boolean;
  sunTempleSolved: boolean;
  activatedMechanisms: Set<string>;
  completedPuzzles: Set<string>;
  unlockedAbilities: string[];
  activeCheckpointId: string;
  nearInteractableId: string | null;
  victoryCelebration: boolean;
}

const THEME_SKY: Record<
  ZoneDef['theme'],
  { top: string; mid: string; horizon: string; sun: string; sunGlow: string; fog: string; hillFar: string; hillMid: string }
> = {
  paddy: {
    top: '#3f7ec9',
    mid: '#82bfe8',
    horizon: '#fce09b',
    sun: '#fff9df',
    sunGlow: 'rgba(255, 224, 128, 0.5)',
    fog: 'rgba(255, 232, 165, 0.28)',
    hillFar: '#7fa89b',
    hillMid: '#5c8248',
  },
  forest: {
    top: '#153e35',
    mid: '#287259',
    horizon: '#a8d99c',
    sun: '#fef9c3',
    sunGlow: 'rgba(187, 247, 208, 0.35)',
    fog: 'rgba(167, 243, 208, 0.16)',
    hillFar: '#215444',
    hillMid: '#19402b',
  },
  temple: {
    top: '#2c1e3c',
    mid: '#643d54',
    horizon: '#eba85d',
    sun: '#fff2cc',
    sunGlow: 'rgba(251, 191, 36, 0.45)',
    fog: 'rgba(245, 180, 92, 0.2)',
    hillFar: '#463046',
    hillMid: '#3a292b',
  },
  river: {
    top: '#256fa8',
    mid: '#5bb2cb',
    horizon: '#e4f5cd',
    sun: '#ffffff',
    sunGlow: 'rgba(254, 240, 138, 0.45)',
    fog: 'rgba(204, 251, 241, 0.22)',
    hillFar: '#4c8696',
    hillMid: '#336e5b',
  },
  sanctuary: {
    top: '#231333',
    mid: '#762c44',
    horizon: '#f59c38',
    sun: '#fff4c4',
    sunGlow: 'rgba(251, 146, 60, 0.56)',
    fog: 'rgba(253, 186, 116, 0.2)',
    hillFar: '#42233d',
    hillMid: '#331b29',
  },
};

function drawGlowDisc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  innerColor: string,
  outerColor: string
): void {
  const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
  g.addColorStop(0, innerColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function renderTitleScene(ctx: CanvasRenderingContext2D, width: number, height: number, time: number): void {
  const sky = THEME_SKY.paddy;
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, sky.top);
  g.addColorStop(0.4, sky.mid);
  g.addColorStop(0.72, '#fde292');
  g.addColorStop(1, '#d89b32');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  const panX = Math.sin(time * 0.16) * 14;
  const sunX = width * 0.55 + panX * 0.22;
  const sunY = height * 0.30;

  // Soft sunlit halo
  drawGlowDisc(ctx, sunX, sunY, Math.min(width, height) * 0.48, 'rgba(255, 250, 214, 0.85)', 'rgba(251, 191, 36, 0)');

  // Gentle spinning god rays
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.rotate(time * 0.025);
  const rayLen = Math.max(width, height) * 0.65;
  for (let i = 0; i < 10; i++) {
    ctx.rotate((Math.PI * 2) / 10);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 248, 200, 0.08)' : 'rgba(255, 236, 160, 0.04)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-46, -rayLen);
    ctx.lineTo(46, -rayLen);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Warm sun disc
  ctx.fillStyle = '#fff9d8';
  ctx.beginPath();
  ctx.arc(sunX, sunY, Math.min(width, height) * 0.095, 0, Math.PI * 2);
  ctx.fill();

  // Layered soft sunlit clouds
  drawCloud(ctx, width * 0.2 + Math.sin(time * 0.07) * 14, height * 0.18, 1.05, '#fff6d6');
  drawCloud(ctx, width * 0.77 - Math.sin(time * 0.05) * 16, height * 0.15, 1.15, '#ffeab5');
  drawCloud(ctx, width * 0.44 + Math.cos(time * 0.06) * 12, height * 0.12, 0.78, '#fff7dc');

  // Floating sky islands
  drawFloatingIsland(ctx, width * 0.83 + panX * 0.35, height * 0.26 + Math.sin(time * 0.7) * 5, 0.92);
  drawFloatingIsland(ctx, width * 0.68 + panX * 0.28, height * 0.14 + Math.sin(time * 0.82 + 1.2) * 4, 0.56);
  drawFloatingIsland(ctx, width * 0.41 + panX * 0.2, height * 0.25 + Math.sin(time * 0.65 + 2.0) * 4, 0.48);

  // Far misty mountains
  const mtG = ctx.createLinearGradient(0, height * 0.48, 0, height * 0.76);
  mtG.addColorStop(0, '#789d9b');
  mtG.addColorStop(1, '#c7b887');
  ctx.fillStyle = mtG;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.74);
  ctx.bezierCurveTo(width * 0.18, height * 0.52, width * 0.35, height * 0.64, width * 0.52, height * 0.55);
  ctx.bezierCurveTo(width * 0.7, height * 0.48, width * 0.86, height * 0.6, width, height * 0.5);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Elevated rocky temple sanctuary cliff
  const templeX = width * 0.69 + panX * 0.5;
  const cliffTopY = height * 0.52;
  const cliffG = ctx.createLinearGradient(templeX, cliffTopY - 20, templeX, height * 0.82);
  cliffG.addColorStop(0, '#5a8040');
  cliffG.addColorStop(0.28, '#665b41');
  cliffG.addColorStop(1, '#493c28');
  ctx.fillStyle = cliffG;
  ctx.beginPath();
  ctx.moveTo(templeX - 270, height * 0.84);
  ctx.bezierCurveTo(templeX - 210, cliffTopY + 12, templeX - 150, cliffTopY - 12, templeX - 40, cliffTopY - 6);
  ctx.bezierCurveTo(templeX + 95, cliffTopY - 10, templeX + 195, cliffTopY + 16, templeX + 280, height * 0.84);
  ctx.closePath();
  ctx.fill();

  // Craggy highlight strata on cliff
  ctx.fillStyle = 'rgba(214, 178, 122, 0.22)';
  ctx.beginPath();
  ctx.moveTo(templeX - 165, cliffTopY + 42);
  ctx.lineTo(templeX - 110, cliffTopY + 26);
  ctx.lineTo(templeX - 96, cliffTopY + 160);
  ctx.lineTo(templeX - 175, cliffTopY + 160);
  ctx.closePath();
  ctx.fill();

  // Lush cliff-top palm & canopy trees framing the Gopuram
  drawPalmTree(ctx, templeX - 135, cliffTopY + 8, 0.95, -0.2);
  drawPalmTree(ctx, templeX + 135, cliffTopY + 12, 1.0, 0.18);
  drawCanopyTree(ctx, templeX - 92, cliffTopY + 4, 0.88, '#3f6e2d');
  drawCanopyTree(ctx, templeX + 95, cliffTopY + 6, 0.92, '#497d32');

  // Grand ornate Dravidian Gopuram Temple
  drawGopuram(ctx, templeX, cliffTopY, Math.min(1.36, width / 1020), time, false);

  // Shimmering waterfall tucked into rocky gorge
  drawWaterfall(ctx, templeX - 66, cliffTopY + 6, 52, height * 0.25, time);

  // Rolling golden-green paddy valley hills
  const valleyFar = ctx.createLinearGradient(0, height * 0.62, 0, height * 0.9);
  valleyFar.addColorStop(0, '#9fb04c');
  valleyFar.addColorStop(0.5, '#d6a938');
  valleyFar.addColorStop(1, '#9e681c');
  ctx.fillStyle = valleyFar;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.68);
  ctx.bezierCurveTo(width * 0.26, height * 0.6, width * 0.48, height * 0.72, width * 0.74, height * 0.65);
  ctx.bezierCurveTo(width * 0.88, height * 0.62, width * 0.96, height * 0.68, width, height * 0.63);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Warm sunlight sheen band over paddy fields
  ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
  ctx.beginPath();
  ctx.ellipse(width * 0.56, height * 0.72, width * 0.36, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Village huts & palm trees in valley
  drawPalmTree(ctx, width * 0.87 + panX * 0.65, height * 0.74, 0.82, 0.22);
  drawHut(ctx, width * 0.8 + panX * 0.65, height * 0.74, 0.92, false);
  drawHut(ctx, width * 0.68 + panX * 0.65, height * 0.77, 0.76, true);
  drawPalmTree(ctx, width * 0.14 + panX * 0.5, height * 0.72, 0.72, -0.18);

  // Swaying golden rice paddy sea (dense layered stalks with golden grain heads)
  for (let row = 0; row < 2; row++) {
    const step = row === 0 ? 18 : 13;
    const baseLine = height * (row === 0 ? 0.75 : 0.83);
    ctx.lineWidth = row === 0 ? 2 : 2.6;
    for (let x = 0; x < width + 20; x += step) {
      const sway = Math.sin(time * 2.0 + x * 0.03 + row) * 6;
      const h = (row === 0 ? 24 : 34) + ((x * 7) % 14);
      const y0 = baseLine + Math.sin(x * 0.009 + row) * 10;
      ctx.strokeStyle = x % 26 === 0 ? '#facc15' : '#ca8a04';
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.quadraticCurveTo(x + sway * 0.45, y0 - h * 0.6, x + sway, y0 - h);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(x + sway, y0 - h, 2.2, 4.5, sway * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Textured rocky & grassy hero mound (foreground cliff matching showcase!)
  const moundX = width * 0.48;
  const moundY = height * 0.775;
  const rockG = ctx.createLinearGradient(0, moundY, 0, height);
  rockG.addColorStop(0, '#5f462c');
  rockG.addColorStop(0.38, '#3f2b18');
  rockG.addColorStop(1, '#1e1208');
  ctx.fillStyle = rockG;
  ctx.beginPath();
  ctx.moveTo(width * 0.18, height);
  ctx.bezierCurveTo(width * 0.25, height * 0.81, width * 0.36, moundY - 4, moundX, moundY - 2);
  ctx.bezierCurveTo(width * 0.62, moundY, width * 0.74, height * 0.82, width * 0.84, height);
  ctx.closePath();
  ctx.fill();

  // Rocky facets
  ctx.fillStyle = 'rgba(205, 162, 102, 0.16)';
  ctx.beginPath();
  ctx.moveTo(width * 0.34, moundY + 28);
  ctx.lineTo(width * 0.46, moundY + 18);
  ctx.lineTo(width * 0.42, height);
  ctx.lineTo(width * 0.28, height);
  ctx.closePath();
  ctx.fill();

  // Mossy grass cap hugging the hero ledge
  ctx.fillStyle = '#5c9134';
  ctx.beginPath();
  ctx.moveTo(width * 0.28, moundY + 26);
  ctx.bezierCurveTo(width * 0.37, moundY - 8, width * 0.56, moundY - 8, width * 0.69, moundY + 28);
  ctx.bezierCurveTo(width * 0.58, moundY + 14, width * 0.39, moundY + 14, width * 0.28, moundY + 26);
  ctx.closePath();
  ctx.fill();

  // Grass tuft highlights along ridge
  ctx.strokeStyle = '#a3e635';
  ctx.lineWidth = 2;
  for (let gx = width * 0.32; gx < width * 0.66; gx += 16) {
    const gy = moundY + Math.pow((gx - moundX) / (width * 0.24), 2) * 20;
    ctx.beginPath();
    ctx.moveTo(gx, gy + 4);
    ctx.lineTo(gx - 3, gy - 6);
    ctx.moveTo(gx, gy + 4);
    ctx.lineTo(gx + 4, gy - 7);
    ctx.stroke();
  }

  // Hero Aru & Sacred White Bull on the mossy ledge
  const heroScale = clampScale(Math.min(width / 1180, height / 690), 0.78, 1.22);
  const heroX = width * 0.425 + panX * 0.1;
  const heroY = moundY + 4;

  // Wooden fence behind Aru
  drawFence(ctx, heroX - 110 * heroScale, heroY + 4, 0.85 * heroScale);

  // Sacred White Bull (sculpted Nandi with marigold garland & gold-tassel cloth)
  drawSacredBull(ctx, heroX + 106 * heroScale, heroY + 8, 1.18 * heroScale, time, true);

  // Aru rendered cleanly in local coordinates (scarf attached directly to neck!)
  ctx.save();
  ctx.translate(heroX, heroY);
  ctx.scale(heroScale * 1.24, heroScale * 1.24);
  const localScarf: Vec2[] = [];
  for (let i = 0; i < 6; i++) {
    localScarf.push({
      x: -4 - i * 11,
      y: -44 + Math.sin(time * 3.8 - i * 0.7) * (2.5 + i * 1.8) + i * 1.5,
    });
  }
  drawAruSprite(
    ctx,
    {
      x: -17,
      y: -58,
      w: 34,
      h: 58,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      scaleX: 1,
      scaleY: 1,
      walkCycle: 0,
      castTimer: 0,
      castKind: null,
      invulnTimer: 0,
      scarf: localScarf,
      victoryPose: false,
    },
    time,
    true
  );
  ctx.restore();

  // Gentle left-side warm vignette for crystal-clear title contrast
  const leftScrim = ctx.createLinearGradient(0, 0, width * 0.42, 0);
  leftScrim.addColorStop(0, 'rgba(30, 17, 7, 0.62)');
  leftScrim.addColorStop(0.55, 'rgba(30, 17, 7, 0.25)');
  leftScrim.addColorStop(1, 'rgba(30, 17, 7, 0)');
  ctx.fillStyle = leftScrim;
  ctx.fillRect(0, 0, width * 0.44, height);

  // Drifting golden pollen motes
  ctx.fillStyle = '#fff5bd';
  for (let i = 0; i < 24; i++) {
    const px = ((i * 197 + time * (15 + (i % 4) * 6)) % (width + 40)) - 20;
    const py = ((i * 113 + Math.sin(time * 0.9 + i) * 28) % (height * 0.85)) + 20;
    ctx.globalAlpha = 0.28 + 0.45 * Math.sin(time * 2.1 + i);
    ctx.beginPath();
    ctx.arc(px, py, 1.8 + (i % 3) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Soaring birds near the sun
  for (let b = 0; b < 3; b++) {
    const bx = ((width * 0.34 + time * (24 + b * 8) + b * 150) % (width + 120)) - 60;
    const by = height * (0.2 + b * 0.05) + Math.sin(time * 2.2 + b) * 10;
    const wing = Math.sin(time * 6.5 + b * 2) * 5;
    ctx.strokeStyle = 'rgba(72, 42, 18, 0.62)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx - 10, by + wing);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 10, by + wing);
    ctx.stroke();
  }
}

function clampScale(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function renderGameFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderContextState
): void {
  const { zone, time } = state;
  const sky = THEME_SKY[zone.theme];

  // Sky backdrop
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, sky.top);
  g.addColorStop(0.55, sky.mid);
  g.addColorStop(1, sky.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  // Sun / celestial orb (fast radial gradient, zero shadowBlur)
  const sunX = width * 0.62 - state.cameraX * 0.04;
  const sunY = height * (zone.theme === 'sanctuary' ? 0.30 : 0.24);
  drawGlowDisc(ctx, sunX, sunY, Math.min(width, height) * 0.38, sky.sunGlow, 'rgba(255,255,255,0)');
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, zone.theme === 'sanctuary' ? 72 : 52, 0, Math.PI * 2);
  ctx.fill();

  // Soft clouds
  drawCloud(ctx, ((width * 0.2 - state.cameraX * 0.06 + time * 5) % (width + 260)) - 130, height * 0.16, 0.9, zone.theme === 'sanctuary' ? '#fed7aa' : '#fff8e1');
  drawCloud(ctx, ((width * 0.75 - state.cameraX * 0.05 + time * 3) % (width + 280)) - 140, height * 0.21, 1.1, zone.theme === 'temple' ? '#fde68a' : '#fffbeb');

  // Parallax hills
  ctx.fillStyle = sky.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let sx = 0; sx <= width + 80; sx += 80) {
    const wx = sx + state.cameraX * 0.14;
    const sy = height * 0.56 + Math.sin(wx * 0.0032) * 52 + Math.cos(wx * 0.007) * 20;
    ctx.lineTo(sx, sy);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = sky.hillMid;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let sx = 0; sx <= width + 60; sx += 60) {
    const wx = sx + state.cameraX * 0.28;
    const sy = height * 0.66 + Math.sin(wx * 0.0045 + 1.2) * 38 + Math.cos(wx * 0.011) * 14;
    ctx.lineTo(sx, sy);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // World-space transform
  ctx.save();
  ctx.translate(-Math.round(state.cameraX + state.shakeX), -Math.round(state.cameraY + state.shakeY));

  if (zone.theme === 'river') {
    drawRiverWater(ctx, 0, 588, zone.worldWidth, 240, time, state.waterWheelRestored);
  } else if (zone.theme === 'paddy') {
    drawRiverWater(ctx, 940, 608, 300, 140, time, state.restorables.some((r) => r.id === 'gf-r3' && r.restored));
  }

  for (const dec of zone.decorations) {
    drawDecoration(ctx, dec, time, state.waterWheelRestored, state.victoryCelebration);
  }

  // Sun Beam puzzle source & beam
  if (zone.sunBeamPuzzle) {
    const p = zone.sunBeamPuzzle;
    drawGlowDisc(ctx, p.sourceX, p.sourceY, 48, 'rgba(251, 191, 36, 0.72)', 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(p.sourceX, p.sourceY, 15, 0, Math.PI * 2);
    ctx.fill();

    for (const seg of state.beamSegments) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = state.beamSolved ? 'rgba(254, 240, 138, 0.52)' : 'rgba(251, 191, 36, 0.34)';
      ctx.lineWidth = state.beamSolved ? 22 : 16;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      ctx.strokeStyle = state.beamSolved ? '#fffef0' : '#fde047';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  for (const plat of state.platforms) {
    if (!plat.visible) continue;
    drawPlatform(ctx, plat.def, plat.x, plat.y, zone.theme, time);
  }

  for (const spot of state.growthSpots) {
    drawGrowthSpot(ctx, spot, time);
  }
  for (const growth of state.activeGrowths) {
    drawActiveGrowth(ctx, growth, time);
  }

  for (const prop of state.restorables) {
    drawRestorableProp(ctx, prop, prop.restored, time);
  }

  if (zone.portalOut) {
    drawPortal(ctx, zone.portalOut.x, zone.portalOut.y, time, zone.portalOut.label);
  }

  for (const item of state.interactables) {
    drawInteractable(ctx, item, state, time, state.nearInteractableId === item.id);
  }

  for (const col of state.collectibles) {
    if (col.collected) continue;
    drawCollectible(ctx, col, time);
  }

  for (const enemy of state.enemies) {
    drawEnemy(ctx, enemy, time);
  }

  if (state.boss && state.boss.active) {
    drawBoss(ctx, state.boss, time);
  }

  for (const proj of state.projectiles) {
    drawProjectile(ctx, proj, time);
  }

  for (const pulse of state.pulses) {
    const t = pulse.life / pulse.maxLife;
    ctx.save();
    ctx.strokeStyle = pulse.color;
    ctx.globalAlpha = Math.max(0, 1 - t) * 0.9;
    ctx.lineWidth = Math.max(2, (1 - t) * 14);
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, pulse.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = Math.max(0, 1 - t) * 0.22;
    ctx.fillStyle = pulse.color;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, pulse.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Player Aru
  ctx.save();
  const px = state.player.x + state.player.w / 2;
  const py = state.player.y + state.player.h;
  ctx.translate(px, py);
  ctx.scale(state.player.scaleX, state.player.scaleY);
  const localScarf = state.player.scarf.map((pt) => ({
    x: (pt.x - px) / (state.player.scaleX || 1),
    y: (pt.y - py) / (state.player.scaleY || 1),
  }));
  drawAruSprite(
    ctx,
    {
      ...state.player,
      x: -state.player.w / 2,
      y: -state.player.h,
      scarf: localScarf,
    },
    time,
    false
  );
  ctx.restore();

  // Particles
  for (let i = 0; i < state.particles.length; i++) {
    const pt = state.particles[i];
    if (!pt.active) continue;
    const ratio = 1 - pt.life / pt.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, ratio * pt.alpha);
    ctx.fillStyle = pt.color;
    if (pt.kind === 'leaf' || pt.kind === 'petal') {
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.life * 6 + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size * 1.4, pt.size * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (1 + pt.life * 4), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(1, pt.size * ratio), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Ambient fireflies / golden pollen
  const flyColor = zone.theme === 'forest' ? '#a7f3d0' : zone.theme === 'sanctuary' ? '#fde68a' : '#fff5c2';
  for (let i = 0; i < 20; i++) {
    const fx = (i * 173 + time * 14) % zone.worldWidth;
    const fy = 160 + (i * 97) % 380 + Math.sin(time * 2 + i) * 20;
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.45 * Math.sin(time * 3 + i * 1.7);
    ctx.fillStyle = flyColor;
    ctx.beginPath();
    ctx.arc(fx, fy, 2.2 + (i % 2) * 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  const fogG = ctx.createLinearGradient(0, height - 100, 0, height);
  fogG.addColorStop(0, 'rgba(0,0,0,0)');
  fogG.addColorStop(1, sky.fog);
  ctx.fillStyle = fogG;
  ctx.fillRect(0, height - 100, width, 100);
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.arc(28, -11, 33, 0, Math.PI * 2);
  ctx.arc(64, -2, 24, 0, Math.PI * 2);
  ctx.arc(-28, 6, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(-40, 8, 120, 12);
  ctx.restore();
}

function drawPalmTree(ctx: CanvasRenderingContext2D, x: number, baseY: number, s: number, lean: number): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  const topX = lean * 120;
  const topY = -125;
  ctx.strokeStyle = '#6c492c';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(topX * 0.25, topY * 0.55, topX, topY);
  ctx.stroke();

  // Flowing curved palm fronds
  const fronds = [-1.4, -0.75, -0.25, 0.25, 0.8, 1.4];
  for (const ang of fronds) {
    ctx.strokeStyle = ang < 0 ? '#3f7328' : '#569135';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    const fx = topX + Math.sin(ang) * 58;
    const fy = topY - Math.cos(ang) * 18 + Math.abs(ang) * 26;
    ctx.quadraticCurveTo(topX + Math.sin(ang) * 32, topY - 24, fx, fy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCanopyTree(ctx: CanvasRenderingContext2D, x: number, baseY: number, s: number, color: string): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  ctx.fillStyle = '#5c3b1e';
  ctx.fillRect(-7, -42, 14, 42);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, -56, 28, 0, Math.PI * 2);
  ctx.arc(-22, -46, 20, 0, Math.PI * 2);
  ctx.arc(22, -46, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#84cc16';
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(-6, -64, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFloatingIsland(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const g = ctx.createLinearGradient(0, -10, 0, 75);
  g.addColorStop(0, '#96714d');
  g.addColorStop(1, '#4c382b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-66, 0);
  ctx.lineTo(66, 0);
  ctx.lineTo(44, 34);
  ctx.lineTo(10, 76);
  ctx.lineTo(-22, 48);
  ctx.lineTo(-52, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5c9140';
  ctx.beginPath();
  ctx.ellipse(0, 0, 70, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0be85';
  ctx.fillRect(-10, -24, 20, 24);
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(-14, -24);
  ctx.lineTo(0, -48);
  ctx.lineTo(14, -24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3f6212';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-40, 8);
  ctx.lineTo(-42, 44);
  ctx.moveTo(35, 8);
  ctx.lineTo(38, 38);
  ctx.stroke();
  ctx.restore();
}

function drawGopuram(ctx: CanvasRenderingContext2D, x: number, baseY: number, s: number, time: number, withered: boolean): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);

  const tiers = 6;
  const baseW = 166;
  const lightStone = withered ? '#6b626c' : '#e5b976';
  const darkStone = withered ? '#433a44' : '#a86f34';
  const goldTrim = withered ? '#9a8b6d' : '#fde047';

  // Soft sunlit glow halo behind temple crown
  if (!withered) {
    drawGlowDisc(ctx, 0, -140, 118, 'rgba(255, 240, 168, 0.32)', 'rgba(255, 240, 168, 0)');
  }

  // Ornate stone plinth base
  ctx.fillStyle = darkStone;
  ctx.fillRect(-baseW * 0.56, -12, baseW * 1.12, 16);

  for (let i = 0; i < tiers; i++) {
    const w = baseW * (1 - i * 0.145);
    const h = 25;
    const ty = -12 - h * (i + 1);
    const tg = ctx.createLinearGradient(-w / 2, ty, w / 2, ty);
    tg.addColorStop(0, darkStone);
    tg.addColorStop(0.45, lightStone);
    tg.addColorStop(1, darkStone);
    ctx.fillStyle = tg;
    ctx.fillRect(-w / 2, ty, w, h);

    // Flared overhanging curved eave (kapota)
    ctx.fillStyle = goldTrim;
    ctx.fillRect(-w / 2 - 5, ty, w + 10, 4);
    ctx.fillStyle = '#7c4516';
    ctx.fillRect(-w / 2 - 3, ty + 4, w + 6, 3);

    // Carved pilaster niches along tier
    const niches = Math.max(3, 7 - i);
    for (let n = 0; n < niches; n++) {
      const nx = -w / 2 + ((n + 0.5) * w) / niches;
      ctx.fillStyle = withered ? '#2f2730' : '#733f18';
      ctx.beginPath();
      ctx.roundRect(nx - 4.5, ty + 10, 9, 13, [4, 4, 0, 0]);
      ctx.fill();
      ctx.fillStyle = goldTrim;
      ctx.fillRect(nx - 6, ty + 8, 12, 2);
    }
  }

  // Main arched gateway entrance
  ctx.fillStyle = '#47250e';
  ctx.beginPath();
  ctx.roundRect(-18, -50, 36, 40, [14, 14, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.globalAlpha = 0.28 + 0.08 * Math.sin(time * 2.5);
  ctx.beginPath();
  ctx.roundRect(-12, -44, 24, 34, [10, 10, 0, 0]);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Barrel crest roof (sala) & golden kalasam finials
  const topY = -12 - tiers * 25;
  const cg = ctx.createLinearGradient(0, topY - 26, 0, topY);
  cg.addColorStop(0, '#fff4b8');
  cg.addColorStop(1, '#d97706');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(-34, topY);
  ctx.quadraticCurveTo(0, topY - 28, 34, topY);
  ctx.closePath();
  ctx.fill();
  for (let k = -2; k <= 2; k++) {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(k * 10, topY - 22 + Math.abs(k) * 3.5, k === 0 ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWaterfall(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number): void {
  ctx.save();
  // Soft turquoise cascade
  const wg = ctx.createLinearGradient(x, y, x, y + h);
  wg.addColorStop(0, '#e0f2fe');
  wg.addColorStop(0.25, '#67e8f9');
  wg.addColorStop(0.85, '#38bdf8');
  wg.addColorStop(1, '#f0f9ff');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.moveTo(x + 8, y);
  ctx.lineTo(x + w - 8, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();

  // Falling foam ribbons
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  for (let i = 0; i < 6; i++) {
    const fy = y + ((time * 130 + i * 38) % h);
    ctx.fillRect(x + 7 + (i * (w - 14)) / 5.5, fy, 4, Math.min(28, y + h - fy));
  }

  // Billowing mist clouds at base
  ctx.fillStyle = 'rgba(240, 249, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h, w * 0.95, 16, 0, 0, Math.PI * 2);
  ctx.arc(x + 8, y + h - 4, 14, 0, Math.PI * 2);
  ctx.arc(x + w - 8, y + h - 4, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHut(ctx: CanvasRenderingContext2D, x: number, baseY: number, s: number, flip: boolean): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(flip ? -s : s, s);
  // Warm mud-plaster wall
  const wallG = ctx.createLinearGradient(-50, -58, 50, -58);
  wallG.addColorStop(0, '#c89b63');
  wallG.addColorStop(0.5, '#f0d7ac');
  wallG.addColorStop(1, '#c4965f');
  ctx.fillStyle = wallG;
  ctx.fillRect(-52, -56, 104, 56);
  // Wooden doorway & warm lantern window
  ctx.fillStyle = '#4a2a12';
  ctx.beginPath();
  ctx.roundRect(-14, -38, 28, 38, [9, 9, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.fillRect(24, -38, 16, 16);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, -38, 16, 16);
  // Layered thatched golden roof
  const rg = ctx.createLinearGradient(0, -110, 0, -50);
  rg.addColorStop(0, '#e39434');
  rg.addColorStop(1, '#824212');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(-68, -50);
  ctx.quadraticCurveTo(0, -124, 68, -50);
  ctx.closePath();
  ctx.fill();
  // Eave highlight & finial
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-64, -52);
  ctx.quadraticCurveTo(0, -118, 64, -52);
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(0, -90, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFence(ctx: CanvasRenderingContext2D, x: number, baseY: number, s: number): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  ctx.fillStyle = '#4e2f16';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(i * 34, -38, 8, 38);
  }
  ctx.fillStyle = '#6c421e';
  ctx.fillRect(-6, -30, 118, 6);
  ctx.fillRect(-6, -15, 118, 6);
  ctx.restore();
}

function drawRiverWater(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number, clear: boolean): void {
  ctx.save();
  const wg = ctx.createLinearGradient(0, y, 0, y + h);
  if (clear) {
    wg.addColorStop(0, '#2dd4bf');
    wg.addColorStop(0.5, '#0ea5e9');
    wg.addColorStop(1, '#0c4a6e');
  } else {
    wg.addColorStop(0, '#78716c');
    wg.addColorStop(1, '#44403c');
  }
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let rx = x; rx <= x + w; rx += 28) {
    ctx.lineTo(rx, y + Math.sin(rx * 0.04 + time * 3.5) * 4);
  }
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDecoration(ctx: CanvasRenderingContext2D, dec: DecorationDef, time: number, wheelActive: boolean, festival: boolean): void {
  const s = dec.scale ?? 1;
  ctx.save();
  switch (dec.kind) {
    case 'hut':
      drawHut(ctx, dec.x, dec.y, s, Boolean(dec.flip));
      break;
    case 'gopuram':
      drawGopuram(ctx, dec.x, dec.y, s, time, false);
      break;
    case 'fence':
      drawFence(ctx, dec.x, dec.y, s);
      break;
    case 'floating-island':
      drawFloatingIsland(ctx, dec.x, dec.y + Math.sin(time * 0.9 + dec.x) * 5, s);
      break;
    case 'waterfall':
      drawWaterfall(ctx, dec.x, dec.y, 46 * s, 360 * s, time);
      break;
    case 'waterwheel-bg': {
      ctx.translate(dec.x, dec.y - 68 * s);
      ctx.rotate(wheelActive ? time * 1.15 : 0.2);
      ctx.strokeStyle = '#6d4320';
      ctx.lineWidth = 10 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 58 * s, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(-4 * s, -62 * s, 8 * s, 124 * s);
      }
      ctx.fillStyle = '#c88d42';
      ctx.beginPath();
      ctx.arc(0, 0, 12 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'windmill': {
      ctx.translate(dec.x, dec.y);
      ctx.fillStyle = '#b98b56';
      ctx.beginPath();
      ctx.moveTo(-26 * s, 0);
      ctx.lineTo(-12 * s, -120 * s);
      ctx.lineTo(12 * s, -120 * s);
      ctx.lineTo(26 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.translate(0, -110 * s);
      ctx.rotate(time * 0.8);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-6 * s, -64 * s, 18 * s, 58 * s);
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.strokeRect(-6 * s, -64 * s, 18 * s, 58 * s);
      }
      break;
    }
    case 'banyan': {
      ctx.translate(dec.x, dec.y);
      ctx.scale(dec.flip ? -s : s, s);
      ctx.fillStyle = '#4c321c';
      ctx.fillRect(-20, -135, 40, 135);
      ctx.strokeStyle = '#654321';
      ctx.lineWidth = 3;
      for (let r = -60; r <= 60; r += 30) {
        ctx.beginPath();
        ctx.moveTo(r, -110);
        ctx.lineTo(r + (r > 0 ? 4 : -4), 0);
        ctx.stroke();
      }
      ctx.fillStyle = '#2d6a38';
      ctx.beginPath();
      ctx.arc(0, -155, 86, 0, Math.PI * 2);
      ctx.arc(-55, -135, 58, 0, Math.PI * 2);
      ctx.arc(58, -132, 60, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'sugarcane-bg': {
      ctx.translate(dec.x, dec.y);
      for (let i = -2; i <= 2; i++) {
        const sway = Math.sin(time * 1.4 + i) * 6;
        ctx.strokeStyle = i % 2 === 0 ? '#4d7c0f' : '#65a30d';
        ctx.lineWidth = 10 * s;
        ctx.beginPath();
        ctx.moveTo(i * 18 * s, 0);
        ctx.quadraticCurveTo(i * 18 * s + sway, -120 * s, i * 20 * s + sway * 1.5, -240 * s);
        ctx.stroke();
      }
      break;
    }
    case 'mushroom': {
      ctx.translate(dec.x, dec.y);
      drawGlowDisc(ctx, 0, -34 * s, 38 * s, 'rgba(45, 212, 191, 0.25)', 'rgba(45, 212, 191, 0)');
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(-8 * s, -36 * s, 16 * s, 36 * s);
      ctx.fillStyle = '#2dd4bf';
      ctx.beginPath();
      ctx.arc(0, -34 * s, 26 * s, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'pillar': {
      ctx.translate(dec.x, dec.y);
      ctx.fillStyle = '#a0794d';
      ctx.fillRect(-20 * s, -220 * s, 40 * s, 220 * s);
      ctx.fillStyle = '#d4a363';
      ctx.fillRect(-26 * s, -228 * s, 52 * s, 18 * s);
      ctx.fillRect(-26 * s, -16 * s, 52 * s, 16 * s);
      break;
    }
    case 'statue': {
      ctx.translate(dec.x, dec.y);
      ctx.fillStyle = '#8b6f47';
      ctx.fillRect(-38, -28, 76, 28);
      ctx.fillStyle = '#d6a461';
      ctx.beginPath();
      ctx.arc(0, -68, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-24, -50, 48, 26);
      break;
    }
    case 'scarecrow': {
      ctx.translate(dec.x, dec.y);
      ctx.fillStyle = '#6b4226';
      ctx.fillRect(-4, -84, 8, 84);
      ctx.fillRect(-32, -62, 64, 7);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-14, -64, 28, 30);
      ctx.fillStyle = '#f5d0a9';
      ctx.beginPath();
      ctx.arc(0, -82, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(-18, -88);
      ctx.lineTo(0, -104);
      ctx.lineTo(18, -88);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'chicken': {
      ctx.translate(dec.x, dec.y + Math.sin(time * 5) * 1.5);
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.ellipse(0, -10, 12, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(9, -18, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(9, -24, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(14, -18);
      ctx.lineTo(20, -16);
      ctx.lineTo(14, -14);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'banner-arch': {
      ctx.translate(dec.x, dec.y);
      ctx.strokeStyle = '#65a30d';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-78, 0);
      ctx.lineTo(-78, -118);
      ctx.moveTo(78, 0);
      ctx.lineTo(78, -118);
      ctx.stroke();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-78, -110);
      ctx.quadraticCurveTo(0, -76, 78, -110);
      ctx.stroke();
      for (let m = -60; m <= 60; m += 20) {
        ctx.fillStyle = festival || Math.abs(m) % 40 === 0 ? '#facc15' : '#22c55e';
        ctx.beginPath();
        ctx.arc(m, -92 + Math.abs(m) * -0.18, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'temple-lamp': {
      ctx.translate(dec.x, dec.y);
      drawGlowDisc(ctx, 0, -56, 36, 'rgba(253, 224, 71, 0.4)', 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-10, -48, 20, 48);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(0, -56, 8, 12 + Math.sin(time * 8) * 2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

function drawPlatform(
  ctx: CanvasRenderingContext2D,
  plat: PlatformDef,
  x: number,
  y: number,
  theme: ZoneDef['theme'],
  time: number
): void {
  ctx.save();
  if (plat.kind === 'ground') {
    const soil = ctx.createLinearGradient(x, y, x, y + plat.h);
    soil.addColorStop(0, theme === 'forest' ? '#3d2c1b' : '#6c4726');
    soil.addColorStop(1, '#26170c');
    ctx.fillStyle = soil;
    ctx.fillRect(x, y, plat.w, plat.h);
    ctx.fillStyle = theme === 'forest' ? '#3f8f4e' : theme === 'river' ? '#4fa857' : '#8cb83e';
    ctx.fillRect(x, y, plat.w, 16);
    ctx.fillStyle = theme === 'forest' ? '#65d07a' : '#b7d952';
    ctx.fillRect(x, y, plat.w, 5);
  } else if (plat.kind === 'terrace') {
    ctx.fillStyle = '#6c4829';
    ctx.beginPath();
    ctx.roundRect(x, y, plat.w, plat.h, 8);
    ctx.fill();
    ctx.fillStyle = '#7db03b';
    ctx.beginPath();
    ctx.roundRect(x - 4, y - 3, plat.w + 8, 12, 6);
    ctx.fill();
  } else if (plat.kind === 'wood-bridge') {
    ctx.fillStyle = '#8b572a';
    ctx.fillRect(x, y, plat.w, plat.h * 0.75);
    ctx.strokeStyle = '#4e2f16';
    ctx.lineWidth = 2;
    for (let bx = x; bx < x + plat.w; bx += 22) {
      ctx.strokeRect(bx, y, 22, plat.h * 0.75);
    }
  } else if (plat.kind === 'stone') {
    const sg = ctx.createLinearGradient(x, y, x, y + plat.h);
    sg.addColorStop(0, '#c4a472');
    sg.addColorStop(1, '#6b5338');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.roundRect(x, y, plat.w, plat.h, 6);
    ctx.fill();
    ctx.strokeStyle = '#e7c994';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 2, y + 2, plat.w - 4, plat.h - 4);
  } else if (plat.kind === 'lotus') {
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.ellipse(x + plat.w / 2, y + 10, plat.w / 2, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(x + plat.w / 2, y + 7, plat.w * 0.42, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(x + 24, y + 2, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (plat.kind === 'floating-gold') {
    const pulse = 0.65 + 0.35 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(251, 191, 36, ${0.22 * pulse})`;
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 6, plat.w + 12, plat.h + 12, 12);
    ctx.fill();
    ctx.fillStyle = '#d9982c';
    ctx.beginPath();
    ctx.roundRect(x, y, plat.w, plat.h, 8);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + 8, y + 3, plat.w - 16, 4);
  }
  ctx.restore();
}

function drawGrowthSpot(ctx: CanvasRenderingContext2D, spot: GrowthSpotDef, time: number): void {
  ctx.save();
  const pulse = 0.7 + 0.3 * Math.sin(time * 4 + spot.x);
  ctx.fillStyle = '#14532d';
  ctx.beginPath();
  ctx.ellipse(spot.x, spot.y, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(74, 222, 128, ${0.42 * pulse})`;
  ctx.beginPath();
  ctx.arc(spot.x, spot.y - 12, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(spot.x, spot.y);
  ctx.quadraticCurveTo(spot.x - 10, spot.y - 18, spot.x - 14, spot.y - 22);
  ctx.moveTo(spot.x, spot.y);
  ctx.quadraticCurveTo(spot.x + 10, spot.y - 18, spot.x + 14, spot.y - 22);
  ctx.stroke();
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bbf7d0';
  ctx.fillText('[K]', spot.x, spot.y - 30);
  ctx.restore();
}

function drawActiveGrowth(ctx: CanvasRenderingContext2D, g: ActiveGrowth, time: number): void {
  ctx.save();
  const topY = g.y - g.h;
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(g.x - 10, topY + 12, 20, Math.max(0, g.h - 12));
  ctx.fillStyle = '#86efac';
  for (let ny = g.y - 20; ny > topY + 18; ny -= 26) {
    ctx.fillRect(g.x - 11, ny, 22, 4);
  }
  const alpha = g.duration - g.timer < 2 ? 0.55 + 0.45 * Math.sin(time * 16) : 1;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.roundRect(g.x - g.w / 2, topY, g.w, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#bbf7d0';
  ctx.fillRect(g.x - g.w / 2 + 10, topY + 3, g.w - 20, 4);
  ctx.restore();
}

function drawRestorableProp(
  ctx: CanvasRenderingContext2D,
  prop: RestorableProp,
  restored: boolean,
  time: number
): void {
  ctx.save();
  const cx = prop.x + prop.w / 2;
  const bottomY = prop.y + prop.h;
  if (prop.kind === 'paddy') {
    for (let i = 0; i < 8; i++) {
      const rx = prop.x + 8 + (i * (prop.w - 16)) / 7;
      const sway = restored ? Math.sin(time * 2.5 + i) * 6 : 2;
      ctx.strokeStyle = restored ? '#facc15' : '#6b655a';
      ctx.lineWidth = restored ? 4 : 3;
      ctx.beginPath();
      ctx.moveTo(rx, bottomY);
      ctx.quadraticCurveTo(rx + sway * 0.5, bottomY - prop.h * 0.6, rx + sway, bottomY - (restored ? prop.h : prop.h * 0.55));
      ctx.stroke();
      if (restored) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(rx + sway, bottomY - prop.h, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (prop.kind === 'flowers') {
    const count = 4;
    for (let i = 0; i < count; i++) {
      const fx = prop.x + 12 + (i * (prop.w - 24)) / (count - 1);
      ctx.strokeStyle = restored ? '#22c55e' : '#57534e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx, bottomY);
      ctx.lineTo(fx, bottomY - (restored ? 32 : 16));
      ctx.stroke();
      ctx.fillStyle = restored ? (i % 2 === 0 ? '#f59e0b' : '#f472b6') : '#78716c';
      ctx.beginPath();
      ctx.arc(fx, bottomY - (restored ? 34 : 18), restored ? 9 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (prop.kind === 'lamp') {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(cx - 8, bottomY - 38, 16, 38);
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(cx, bottomY - 38, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (restored) {
      drawGlowDisc(ctx, cx, bottomY - 48, 30, 'rgba(253, 224, 71, 0.45)', 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(cx, bottomY - 48, 7, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (prop.kind === 'tree') {
    ctx.fillStyle = '#5c3a1e';
    ctx.fillRect(cx - 10, bottomY - 58, 20, 58);
    ctx.fillStyle = restored ? '#22c55e' : '#57534e';
    ctx.beginPath();
    ctx.arc(cx, bottomY - 68, restored ? 36 : 22, 0, Math.PI * 2);
    ctx.fill();
    if (restored) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(cx - 12, bottomY - 76, 5, 0, Math.PI * 2);
      ctx.arc(cx + 15, bottomY - 62, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (prop.kind === 'sugarcane-patch') {
    for (let i = 0; i < 4; i++) {
      const sx = prop.x + 14 + i * 18;
      ctx.strokeStyle = restored ? '#4ade80' : '#6b655a';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(sx, bottomY);
      ctx.lineTo(sx, bottomY - (restored ? 62 : 28));
      ctx.stroke();
    }
  } else if (prop.kind === 'lotus-bud') {
    ctx.fillStyle = restored ? '#f472b6' : '#57534e';
    ctx.beginPath();
    ctx.ellipse(cx, bottomY - 14, restored ? 24 : 10, restored ? 14 : 16, 0, 0, Math.PI * 2);
    ctx.fill();
    if (restored) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx, bottomY - 16, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (prop.kind === 'water-channel') {
    ctx.fillStyle = restored ? '#38bdf8' : '#78716c';
    ctx.fillRect(prop.x, bottomY - 12, prop.w, 12);
    if (restored) {
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(prop.x + ((time * 60) % (prop.w - 30)), bottomY - 11, 24, 4);
    }
  }

  if (!restored) {
    ctx.strokeStyle = `rgba(74, 222, 128, ${0.32 + 0.25 * Math.sin(time * 3.5 + prop.x)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, bottomY - 24, 18, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawInteractable(
  ctx: CanvasRenderingContext2D,
  item: InteractableDef,
  state: RenderContextState,
  time: number,
  isNear: boolean
): void {
  ctx.save();
  const { x, y } = item;

  if (item.kind === 'npc-elder' || item.kind === 'npc-farmer') {
    ctx.fillStyle = item.kind === 'npc-elder' ? '#fef3c7' : '#d9f99d';
    ctx.beginPath();
    ctx.roundRect(x - 14, y - 48, 28, 48, 8);
    ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.fillRect(x - 15, y - 28, 30, 6);
    ctx.fillStyle = '#c68a5c';
    ctx.beginPath();
    ctx.arc(x, y - 56, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = item.kind === 'npc-elder' ? '#f3f4f6' : '#f59e0b';
    ctx.beginPath();
    ctx.arc(x, y - 62, 12, Math.PI, 0);
    ctx.fill();
  } else if (item.kind === 'sacred-calf') {
    drawSacredBull(ctx, x, y, 0.85, time, state.rescuedCalf);
  } else if (item.kind === 'pongal-pot') {
    ctx.strokeStyle = '#4d7c0f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - 36, y);
    ctx.lineTo(x, y - 82);
    ctx.lineTo(x + 36, y);
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(x, y - 6, 16, 8 + Math.sin(time * 9) * 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(x, y - 28, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97706';
    ctx.fillRect(x - 14, y - 52, 28, 10);
    ctx.fillStyle = state.cookedPongal ? '#fef08a' : '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(x, y - 52, 18, 7 + Math.sin(time * 5) * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'kolam-shrine') {
    const solved = item.puzzleId ? state.completedPuzzles.has(item.puzzleId) : false;
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x - 30, y - 52, 60, 52);
    ctx.strokeStyle = solved ? '#4ade80' : '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y - 26, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = solved ? '#4ade80' : '#fef3c7';
    ctx.beginPath();
    ctx.arc(x, y - 26, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'sun-mirror') {
    const angle = (state.mirrorAngles[item.id] ?? item.mirrorAngle ?? 0) % 2;
    ctx.fillStyle = '#5a432b';
    ctx.fillRect(x - 10, y + 18, 20, 42);
    ctx.translate(x, y);
    ctx.rotate(angle === 0 ? -Math.PI / 4 : Math.PI / 4);
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.fillRect(-26, -6, 52, 12);
    ctx.strokeRect(-26, -6, 52, 12);
  } else if (item.kind === 'sun-receptor') {
    const glow = state.beamSolved;
    ctx.fillStyle = '#4e3522';
    ctx.fillRect(x - 18, y - 24, 36, 95);
    if (glow) {
      drawGlowDisc(ctx, x, y, 42, 'rgba(254, 240, 138, 0.72)', 'rgba(254, 240, 138, 0)');
    }
    ctx.fillStyle = glow ? '#fef08a' : '#78350f';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (item.kind === 'water-wheel') {
    ctx.fillStyle = state.waterWheelRestored ? '#2dd4bf' : '#78716c';
    ctx.beginPath();
    ctx.arc(x, y - 28, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (item.kind === 'sunlight-altar') {
    const by = y - 56 + Math.sin(time * 3) * 5;
    drawGlowDisc(ctx, x, by, 42, 'rgba(251, 191, 36, 0.55)', 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = '#78461c';
    ctx.fillRect(x - 28, y - 28, 56, 28);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(x, by, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'checkpoint') {
    const active = state.activeCheckpointId === item.id;
    drawGlowDisc(ctx, x, y - 62, active ? 30 : 18, active ? 'rgba(74, 222, 128, 0.5)' : 'rgba(251, 191, 36, 0.3)', 'rgba(0,0,0,0)');
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x - 6, y - 56, 12, 56);
    ctx.fillStyle = active ? '#4ade80' : '#fbbf24';
    ctx.beginPath();
    ctx.arc(x, y - 62, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isNear) {
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y - 40, 38 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPortal(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, label: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 52, Math.PI, 0);
  ctx.lineTo(52, 60);
  ctx.moveTo(-52, 0);
  ctx.lineTo(-52, 60);
  ctx.stroke();

  const pg = ctx.createRadialGradient(0, 12, 8, 0, 12, 52);
  pg.addColorStop(0, '#fffef0');
  pg.addColorStop(0.5, 'rgba(74, 222, 128, 0.72)');
  pg.addColorStop(1, 'rgba(251, 191, 36, 0.15)');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.ellipse(0, 10, 40 + Math.sin(time * 4) * 3, 52, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef9c3';
  ctx.fillText(label, 0, -68 + Math.sin(time * 3) * 3);
  ctx.restore();
}

function drawCollectible(ctx: CanvasRenderingContext2D, col: CollectibleDef, time: number): void {
  const bob = Math.sin(time * 3.8 + col.x * 0.05) * 6;
  ctx.save();
  ctx.translate(col.x, col.y + bob);
  if (col.itemId === 'harvest-crystal') {
    drawGlowDisc(ctx, 0, 0, 22, 'rgba(251, 191, 36, 0.45)', 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = '#f5b731';
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fill();
  } else if (col.itemId === 'sacred-rice') {
    drawGlowDisc(ctx, 0, 0, 24, 'rgba(253, 230, 138, 0.45)', 'rgba(253, 230, 138, 0)');
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-5, -2, 10, 4);
  } else if (col.itemId === 'sacred-sugarcane') {
    drawGlowDisc(ctx, 0, 0, 24, 'rgba(74, 222, 128, 0.4)', 'rgba(74, 222, 128, 0)');
    ctx.rotate(-0.4);
    ctx.fillStyle = '#4ade80';
    ctx.strokeStyle = '#166534';
    ctx.lineWidth = 2;
    ctx.fillRect(-5, -16, 10, 32);
    ctx.strokeRect(-5, -16, 10, 32);
  } else {
    drawGlowDisc(ctx, 0, 0, 28, 'rgba(253, 224, 71, 0.5)', 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = col.itemId === 'lotus-idol' ? '#2dd4bf' : '#fcd34d';
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 16);
    ctx.lineTo(-13, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSacredBull(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  time: number,
  blessed: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const breathe = Math.sin(time * 2.2) * 1.4;

  // Ground shadow
  ctx.fillStyle = 'rgba(20, 12, 4, 0.34)';
  ctx.beginPath();
  ctx.ellipse(2, 2, 48, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back legs (shaded slightly darker for volume)
  ctx.fillStyle = '#d9cfbe';
  ctx.beginPath();
  ctx.roundRect(-29, -24, 11, 25, 4);
  ctx.roundRect(14, -24, 11, 25, 4);
  ctx.fill();

  // Tail swishing gently
  ctx.strokeStyle = '#e7dcc8';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-40, -40 + breathe);
  ctx.quadraticCurveTo(-56, -28 + Math.sin(time * 3) * 4, -50, -14);
  ctx.stroke();
  ctx.fillStyle = '#4e3522';
  ctx.beginPath();
  ctx.arc(-50, -12, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted warm-cream bull body with gentle belly shading
  const bodyG = ctx.createLinearGradient(0, -68 + breathe, 0, -16 + breathe);
  bodyG.addColorStop(0, '#fffdf7');
  bodyG.addColorStop(0.7, '#f2e8d5');
  bodyG.addColorStop(1, '#d9ccb2');
  ctx.fillStyle = bodyG;
  ctx.beginPath();
  ctx.ellipse(-2, -38 + breathe, 44, 24, -0.04, 0, Math.PI * 2);
  ctx.fill();

  // Sacred Nandi hump
  ctx.beginPath();
  ctx.ellipse(18, -56 + breathe, 16, 12, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Front legs & hooves
  ctx.fillStyle = '#efe5d3';
  ctx.beginPath();
  ctx.roundRect(-14, -24, 10, 26, 4);
  ctx.roundRect(22, -24, 11, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#5c4128';
  ctx.fillRect(-14, -3, 10, 4);
  ctx.fillRect(22, -3, 11, 4);
  ctx.fillRect(-29, -3, 11, 4);
  ctx.fillRect(14, -3, 11, 4);

  // Ornate crimson & gold festival saddle drape
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(-29, -56 + breathe);
  ctx.lineTo(15, -56 + breathe);
  ctx.lineTo(20, -26 + breathe);
  ctx.quadraticCurveTo(-7, -20 + breathe, -33, -27 + breathe);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Gold embroidered diamond motif
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(-7, -48 + breathe);
  ctx.lineTo(2, -39 + breathe);
  ctx.lineTo(-7, -30 + breathe);
  ctx.lineTo(-16, -39 + breathe);
  ctx.closePath();
  ctx.fill();

  // Sculpted head & gentle muzzle
  ctx.fillStyle = '#faf5ea';
  ctx.beginPath();
  ctx.ellipse(42, -52 + breathe, 20, 14, 0.28, 0, Math.PI * 2);
  ctx.fill();
  // Ear
  ctx.fillStyle = '#e7dac2';
  ctx.beginPath();
  ctx.ellipse(30, -56 + breathe, 7, 4, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Painted Pongal golden horns curving gracefully
  ctx.strokeStyle = '#e59a1a';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(35, -62 + breathe);
  ctx.quadraticCurveTo(28, -80 + breathe, 40, -84 + breathe);
  ctx.moveTo(46, -61 + breathe);
  ctx.quadraticCurveTo(54, -80 + breathe, 63, -76 + breathe);
  ctx.stroke();
  // Painted crimson tips
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(40, -84 + breathe, 2.5, 0, Math.PI * 2);
  ctx.arc(63, -76 + breathe, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Expressive eye & warm forehead tilak
  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.arc(46, -54 + breathe, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(52, -57 + breathe, 2, 5);

  // Festive marigold neck garland & brass collar bell
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(26, -48 + breathe);
  ctx.quadraticCurveTo(36, -34 + breathe, 45, -42 + breathe);
  ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(36, -35 + breathe, 4.5, 0, Math.PI * 2);
  ctx.fill();

  if (blessed) {
    drawGlowDisc(ctx, 42, -52 + breathe, 22, 'rgba(254, 240, 138, 0.22)', 'rgba(254, 240, 138, 0)');
  }
  ctx.restore();
}

function drawAruSprite(
  ctx: CanvasRenderingContext2D,
  p: PlayerRenderState,
  time: number,
  isTitle: boolean
): void {
  if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0 && !isTitle) {
    ctx.globalAlpha = 0.55;
  }

  // Flowing multi-segment physics crimson scarf behind Aru
  if (p.scarf.length >= 2) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(p.scarf[0].x, p.scarf[0].y);
    for (let i = 1; i < p.scarf.length; i++) {
      ctx.lineTo(p.scarf[i].x, p.scarf[i].y);
    }
    ctx.stroke();

    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(p.x + p.w / 2, p.y + p.h);
  ctx.scale(p.facing, 1);

  const bob = p.grounded && Math.abs(p.vx) > 20 ? Math.abs(Math.sin(p.walkCycle)) * -3.5 : Math.sin(time * 2.8) * 1.2;
  const legSwing = p.grounded && Math.abs(p.vx) > 20 ? Math.sin(p.walkCycle) * 10 : 0;

  if (p.grounded) {
    ctx.fillStyle = 'rgba(20, 12, 4, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 15, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs & sandals
  ctx.fillStyle = '#c47b4a';
  ctx.save();
  ctx.translate(-4, -14);
  ctx.rotate((legSwing * Math.PI) / 180);
  ctx.fillRect(-3.5, 0, 7, 14);
  ctx.restore();
  ctx.save();
  ctx.translate(4, -14);
  ctx.rotate((-legSwing * Math.PI) / 180);
  ctx.fillRect(-3.5, 0, 7, 14);
  ctx.restore();

  // Traditional white-cream & gold-bordered dhoti/vesti
  ctx.fillStyle = '#fdf8ee';
  ctx.beginPath();
  ctx.moveTo(-11, -30 + bob);
  ctx.lineTo(11, -30 + bob);
  ctx.lineTo(14 + (p.grounded ? 0 : 2), -10 + bob);
  ctx.lineTo(-14 - (p.grounded ? 0 : 2), -10 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-13, -13 + bob, 26, 3);

  // Crimson sash waistband
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(-11, -32 + bob, 22, 6);

  // Upper tunic
  ctx.fillStyle = '#fff9f0';
  ctx.beginPath();
  ctx.roundRect(-10, -45 + bob, 20, 16, 4);
  ctx.fill();

  // Crimson shoulder scarf collar wrap (connects smoothly to flowing scarf)
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(0, -44 + bob, 11.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Casting hand & emerald nature crystal orb
  const castReach = p.castTimer > 0 || p.victoryPose ? 18 : 11;
  ctx.fillStyle = '#c47b4a';
  ctx.beginPath();
  ctx.arc(castReach, p.victoryPose ? -54 + bob : -35 + bob, 4.2, 0, Math.PI * 2);
  ctx.fill();

  if (p.castTimer > 0 || p.victoryPose) {
    const auraColor = p.castKind === 'sunlightBurst' ? 'rgba(253, 224, 71, 0.7)' : 'rgba(74, 222, 128, 0.7)';
    drawGlowDisc(ctx, castReach + 4, p.victoryPose ? -58 + bob : -35 + bob, 20, auraColor, 'rgba(0,0,0,0)');
    ctx.fillStyle = p.castKind === 'sunlightBurst' ? '#fde047' : '#4ade80';
    ctx.beginPath();
    ctx.arc(castReach + 4, p.victoryPose ? -58 + bob : -35 + bob, 7.5 + Math.sin(time * 24) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = '#c98456';
  ctx.beginPath();
  ctx.arc(0, -54 + bob, 11, 0, Math.PI * 2);
  ctx.fill();

  // Expressive swept dark hair
  ctx.fillStyle = '#1f1612';
  ctx.beginPath();
  ctx.arc(-1, -57 + bob, 11.5, Math.PI * 0.9, Math.PI * 2.15);
  ctx.lineTo(-10, -50 + bob);
  ctx.lineTo(-16, -54 + bob);
  ctx.closePath();
  ctx.fill();

  if (Math.sin(time * 0.9) > -0.96) {
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.ellipse(5, -53 + bob, 2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(5.6, -54 + bob, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyState, time: number): void {
  ctx.save();
  if (e.state === 'ko') {
    ctx.globalAlpha = Math.max(0, 1 - e.koTimer * 2.5);
  }
  const cx = e.x + e.w / 2;
  const cy = e.y + e.h / 2;
  const flash = e.hitFlash > 0;
  const telegraph = e.state === 'telegraph';

  if (e.kind === 'shadow-sprite') {
    ctx.translate(cx, cy + Math.sin(time * 5 + e.animTime) * 6);
    if (telegraph) {
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 30 + Math.sin(time * 24) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = flash ? '#ffffff' : e.restored ? '#4ade80' : '#311b4a';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    const wing = Math.sin(time * 12) * 8;
    ctx.fillStyle = flash ? '#fff' : '#4c1d95';
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-32, -12 + wing);
    ctx.lineTo(-22, 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(32, -12 + wing);
    ctx.lineTo(22, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = telegraph ? '#fda4af' : '#f43f5e';
    ctx.beginPath();
    ctx.arc(-6, -2, 3, 0, Math.PI * 2);
    ctx.arc(6, -2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'withered-guardian') {
    ctx.translate(cx, e.y + e.h);
    if (telegraph) {
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -34, 48, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = flash ? '#ffffff' : '#3b2e3c';
    ctx.beginPath();
    ctx.roundRect(-24, -64, 48, 64, 12);
    ctx.fill();
    ctx.strokeStyle = '#9333ea';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = telegraph ? '#fef08a' : '#f97316';
    ctx.fillRect(-12, -48, 8, 6);
    ctx.fillRect(4, -48, 8, 6);
  } else {
    ctx.translate(cx, e.y + e.h);
    const sway = Math.sin(time * 4 + e.animTime) * 6;
    ctx.strokeStyle = flash ? '#ffffff' : e.restored ? '#22c55e' : '#581c87';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway * 2, -26, sway, -54);
    ctx.stroke();
    ctx.fillStyle = telegraph ? '#fb7185' : e.restored ? '#fde047' : '#a855f7';
    ctx.beginPath();
    ctx.arc(sway, -56, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBoss(ctx: CanvasRenderingContext2D, b: BossState, time: number): void {
  ctx.save();
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h;
  const breathe = Math.sin(time * 2.4) * 5;
  const restoring = b.action === 'restoring' || b.action === 'defeated';
  const vulnerable = b.action === 'vulnerable';
  const flash = b.hitFlash > 0;

  ctx.translate(cx, cy);

  // Pedestal base
  ctx.fillStyle = '#4a3525';
  ctx.fillRect(-120, -18, 240, 22);
  ctx.strokeStyle = restoring ? '#fde047' : '#a86f34';
  ctx.lineWidth = 2;
  ctx.strokeRect(-120, -18, 240, 22);

  // Radiant swirl ring
  drawGlowDisc(ctx, 0, -110, 145, restoring ? 'rgba(254, 240, 138, 0.35)' : 'rgba(251, 146, 60, 0.25)', 'rgba(0,0,0,0)');
  ctx.strokeStyle = restoring
    ? 'rgba(254, 240, 138, 0.85)'
    : vulnerable
      ? 'rgba(74, 222, 128, 0.8)'
      : 'rgba(251, 146, 60, 0.58)';
  ctx.lineWidth = vulnerable ? 5 : 3;
  ctx.beginPath();
  ctx.ellipse(0, -108, 128 + Math.sin(time * 3) * 8, 96, 0.12 * Math.sin(time * 2), 0, Math.PI * 2);
  ctx.stroke();

  // Armored stone bull body
  ctx.fillStyle = flash ? '#fff8e1' : restoring ? '#f5d07a' : '#3a2d40';
  ctx.beginPath();
  ctx.ellipse(12, -96 + breathe, 88, 66, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-52, -56, 26, 42);
  ctx.fillRect(36, -56, 28, 42);

  // Bull head facing left toward Aru
  ctx.fillStyle = flash ? '#ffffff' : restoring ? '#fef08a' : '#4a394f';
  ctx.beginPath();
  ctx.ellipse(-56, -126 + breathe, 44, 34, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Sweeping glowing golden rune horns
  ctx.strokeStyle = restoring ? '#fef9c3' : '#fbbf24';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-68, -148 + breathe);
  ctx.quadraticCurveTo(-112, -192 + breathe, -86, -218 + breathe);
  ctx.moveTo(-40, -152 + breathe);
  ctx.quadraticCurveTo(-18, -206 + breathe, -44, -220 + breathe);
  ctx.stroke();

  // Golden fracture veins across stone hide
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-36, -108 + breathe);
  ctx.lineTo(12, -126 + breathe);
  ctx.lineTo(54, -92 + breathe);
  ctx.moveTo(-12, -88 + breathe);
  ctx.lineTo(38, -72 + breathe);
  ctx.stroke();

  // Glowing eye
  ctx.fillStyle = vulnerable ? '#4ade80' : restoring ? '#fffef0' : '#f97316';
  ctx.beginPath();
  ctx.arc(-74, -128 + breathe, 6.5, 0, Math.PI * 2);
  ctx.fill();

  if (vulnerable) {
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#bbf7d0';
    ctx.fillText('VULNERABLE · Strike with Magic [J / L]', 0, -242);
  }
  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile, time: number): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.kind === 'sun-bolt') {
    drawGlowDisc(ctx, 0, 0, p.r * 2.5, 'rgba(253, 224, 71, 0.72)', 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = '#fffef0';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.9, p.r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'shockwave') {
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-p.r, 8);
    ctx.lineTo(0, -p.r * 1.4 - Math.sin(time * 20) * 3);
    ctx.lineTo(p.r, 8);
    ctx.closePath();
    ctx.fill();
  } else {
    drawGlowDisc(ctx, 0, 0, p.r * 1.8, 'rgba(168, 85, 247, 0.55)', 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = '#581c87';
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(0, 0, p.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
