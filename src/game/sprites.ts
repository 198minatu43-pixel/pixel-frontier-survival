import {
  AnimalEntity,
  CropId,
  DefenseStructure,
  Direction,
  MonsterEntity,
  PlayerState,
  ToolId,
  WorldResource,
} from './types';

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawHero(
  ctx: CanvasRenderingContext2D,
  player: Pick<
    PlayerState,
    'dir' | 'isMoving' | 'animTime' | 'invulnTimer' | 'buffTimer' | 'actionTimer' | 'actionDuration' | 'actionTool' | 'swordTier'
  >,
  sx: number,
  sy: number,
  selectedTool: ToolId,
  scarfColor = '#dc2626'
) {
  const walkPhase = player.isMoving ? Math.sin(player.animTime * 11) : 0;
  const bob = player.isMoving ? Math.abs(Math.sin(player.animTime * 11)) * 2 : Math.sin(player.animTime * 2.5) * 0.7;
  const flash = player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0;

  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  ctx.fillStyle = 'rgba(10, 14, 18, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (flash) ctx.globalAlpha = 0.55;

  if (player.buffTimer > 0) {
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 6, 15, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const oy = -Math.round(bob);
  const dir: Direction = player.dir;
  const legL = Math.round(walkPhase * 3);
  const legR = Math.round(-walkPhase * 3);

  if (dir === 'left' || dir === 'right') {
    px(ctx, -3 + legL, 6, 4, 6, '#3e2723');
    px(ctx, -1 + legR, 6, 4, 6, '#5d4037');
  } else {
    px(ctx, -5, 6 + Math.max(0, legL * 0.5), 4, 6, '#3e2723');
    px(ctx, 1, 6 + Math.max(0, legR * 0.5), 4, 6, '#4e342e');
  }

  px(ctx, -7, -6 + oy, 14, 13, '#1e3a2f');
  px(ctx, -6, -5 + oy, 12, 11, '#2d6a4f');
  px(ctx, -4, -5 + oy, 8, 9, '#40916c');
  px(ctx, -6, 2 + oy, 12, 2, '#5c3a21');
  px(ctx, -1, 2 + oy, 2, 2, '#fbbf24');

  const scarfWave = Math.round(Math.sin(player.animTime * 8) * 1.5);
  px(ctx, -6, -7 + oy, 12, 3, scarfColor);
  if (dir === 'left') {
    px(ctx, 4, -6 + oy + scarfWave, 5, 3, scarfColor);
  } else if (dir === 'right') {
    px(ctx, -9, -6 + oy + scarfWave, 5, 3, scarfColor);
  } else if (dir === 'up') {
    px(ctx, -3, -6 + oy + scarfWave, 6, 5, scarfColor);
  } else {
    px(ctx, 2, -5 + oy, 3, 4, scarfColor);
  }

  px(ctx, -6, -18 + oy, 12, 11, '#f3c69f');
  px(ctx, -6, -18 + oy, 12, 2, '#e2ae84');

  if (dir === 'down') {
    px(ctx, -4, -13 + oy, 2, 3, '#1f2937');
    px(ctx, 2, -13 + oy, 2, 3, '#1f2937');
    px(ctx, -4, -13 + oy, 1, 1, '#ffffff');
    px(ctx, 2, -13 + oy, 1, 1, '#ffffff');
    px(ctx, -5, -10 + oy, 2, 1, '#f48fb1');
    px(ctx, 3, -10 + oy, 2, 1, '#f48fb1');
    px(ctx, -6, -17 + oy, 2, 4, '#4a2c18');
    px(ctx, 4, -17 + oy, 2, 4, '#4a2c18');
  } else if (dir === 'up') {
    px(ctx, -6, -18 + oy, 12, 11, '#4a2c18');
    px(ctx, -4, -16 + oy, 8, 7, '#6b3e26');
  } else if (dir === 'left') {
    px(ctx, -5, -13 + oy, 2, 3, '#1f2937');
    px(ctx, -5, -13 + oy, 1, 1, '#ffffff');
    px(ctx, 1, -18 + oy, 5, 10, '#4a2c18');
  } else {
    px(ctx, 3, -13 + oy, 2, 3, '#1f2937');
    px(ctx, 4, -13 + oy, 1, 1, '#ffffff');
    px(ctx, -6, -18 + oy, 5, 10, '#4a2c18');
  }

  px(ctx, -10, -20 + oy, 20, 3, '#d97706');
  px(ctx, -9, -21 + oy, 18, 3, '#f59e0b');
  px(ctx, -6, -26 + oy, 12, 5, '#fbbf24');
  px(ctx, -5, -26 + oy, 10, 2, '#fde68a');
  px(ctx, -6, -22 + oy, 12, 2, scarfColor);

  const armSwing = Math.round(walkPhase * 2);
  px(ctx, -9, -4 + oy + armSwing, 3, 7, '#2d6a4f');
  px(ctx, -9, 2 + oy + armSwing, 3, 2, '#f3c69f');
  px(ctx, 6, -4 + oy - armSwing, 3, 7, '#2d6a4f');
  px(ctx, 6, 2 + oy - armSwing, 3, 2, '#f3c69f');

  if (player.actionTimer > 0) {
    const progress = 1 - player.actionTimer / Math.max(0.01, player.actionDuration);
    const swingAngle = (progress - 0.5) * 2.2;
    let baseAngle = Math.PI / 2;
    if (dir === 'up') baseAngle = -Math.PI / 2;
    if (dir === 'left') baseAngle = Math.PI;
    if (dir === 'right') baseAngle = 0;

    ctx.save();
    ctx.translate(0, -4 + oy);
    ctx.rotate(baseAngle + swingAngle);

    const tool = player.actionTool || selectedTool;
    if (tool === 'sword' || tool === 'scythe') {
      const bladeColor =
        tool === 'sword'
          ? player.swordTier >= 3
            ? '#38bdf8'
            : player.swordTier === 2
              ? '#e2e8f0'
              : '#cbd5e1'
          : '#94a3b8';
      px(ctx, 6, -1, 5, 3, '#78350f');
      px(ctx, 10, -2, 16, 4, bladeColor);
      px(ctx, 12, -1, 12, 1, '#ffffff');
      ctx.strokeStyle = tool === 'sword' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(167, 243, 208, 0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26, -0.5, 0.5);
      ctx.stroke();
    } else if (tool === 'hoe' || tool === 'axe') {
      px(ctx, 6, -1, 14, 2, '#78350f');
      px(ctx, 17, -5, 4, 8, '#94a3b8');
    } else if (tool === 'water') {
      px(ctx, 8, -3, 8, 6, '#3b82f6');
      px(ctx, 16, -2, 4, 2, '#60a5fa');
    }
    ctx.restore();
  }

  ctx.restore();
}

export function drawAnimal(ctx: CanvasRenderingContext2D, a: AnimalEntity, sx: number, sy: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  ctx.fillStyle = 'rgba(10,14,18,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 8, a.type === 'hen' ? 7 : 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const walk = a.state === 'walk' ? Math.sin(a.animTimer * 10) : 0;
  const bob = a.state === 'eat' ? Math.abs(Math.sin(a.animTimer * 9)) * 2 : Math.abs(walk) * 1.5;

  if (a.dir === 'left') ctx.scale(-1, 1);
  if (a.stage === 'young') ctx.scale(0.74, 0.74);

  if (a.type === 'cow') {
    const oy = -Math.round(bob);
    px(ctx, -9, 2 + Math.round(walk * 2), 3, 7, '#e2e8f0');
    px(ctx, -4, 2 - Math.round(walk * 2), 3, 7, '#cbd5e1');
    px(ctx, 4, 2 + Math.round(walk * 2), 3, 7, '#e2e8f0');
    px(ctx, 8, 2 - Math.round(walk * 2), 3, 7, '#cbd5e1');
    px(ctx, -11, -10 + oy, 22, 13, '#f8fafc');
    px(ctx, -8, -8 + oy, 6, 5, '#334155');
    px(ctx, 1, -6 + oy, 5, 6, '#334155');
    px(ctx, -2, 2 + oy, 6, 3, '#fda4af');
    px(ctx, -13, -7 + oy, 2, 7, '#cbd5e1');
    px(ctx, -14, -1 + oy, 3, 3, '#334155');
    px(ctx, 7, -14 + oy, 9, 9, '#f8fafc');
    px(ctx, 9, -12 + oy, 3, 3, '#334155');
    px(ctx, 13, -11 + oy, 2, 2, '#0f172a');
    px(ctx, 11, -7 + oy, 6, 4, '#fda4af');
    px(ctx, 8, -17 + oy, 2, 3, '#fde68a');
    px(ctx, 13, -17 + oy, 2, 3, '#fde68a');
  } else if (a.type === 'goat') {
    const oy = -Math.round(bob);
    px(ctx, -7, 2 + Math.round(walk * 2), 2, 6, '#cbd5e1');
    px(ctx, 5, 2 - Math.round(walk * 2), 2, 6, '#cbd5e1');
    px(ctx, -8, -7 + oy, 16, 10, '#e2e8f0');
    px(ctx, -6, -7 + oy, 7, 5, '#94a3b8');
    px(ctx, 5, -12 + oy, 7, 7, '#f1f5f9');
    px(ctx, 9, -5 + oy, 2, 3, '#cbd5e1');
    px(ctx, 9, -10 + oy, 2, 2, '#1e293b');
    px(ctx, 5, -16 + oy, 2, 4, '#78350f');
    px(ctx, 8, -15 + oy, 2, 3, '#78350f');
  } else {
    const oy = -Math.round(bob);
    px(ctx, -2, 3, 1, 4, '#f59e0b');
    px(ctx, 2, 3, 1, 4, '#f59e0b');
    px(ctx, -6, -5 + oy, 11, 8, '#fef3c7');
    px(ctx, -4, -3 + oy, 6, 4, '#fde68a');
    px(ctx, 3, -9 + oy, 5, 5, '#fef3c7');
    px(ctx, 4, -11 + oy, 3, 2, '#ef4444');
    px(ctx, 8, -7 + oy, 3, 2, '#f59e0b');
    px(ctx, 6, -8 + oy, 1, 1, '#0f172a');
  }

  ctx.restore();

  if (a.heartTimer > 0) {
    const floatY = sy - 24 - (1 - Math.min(1, a.heartTimer)) * 8;
    px(ctx, sx - 4, floatY, 3, 3, '#fb7185');
    px(ctx, sx + 1, floatY, 3, 3, '#fb7185');
    px(ctx, sx - 3, floatY + 2, 6, 3, '#f43f5e');
    px(ctx, sx - 1, floatY + 5, 2, 2, '#f43f5e');
  } else if (a.hasProduce) {
    const pulse = Math.sin(performance.now() * 0.006) * 2;
    const by = sy - 25 + pulse;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(Math.round(sx - 7), Math.round(by - 7), 14, 13);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(Math.round(sx - 7), Math.round(by - 7), 14, 13);
    if (a.type === 'hen') {
      px(ctx, sx - 2, by - 4, 4, 6, '#fef3c7');
    } else {
      px(ctx, sx - 2, by - 3, 4, 6, '#f8fafc');
      px(ctx, sx - 1, by - 5, 2, 2, '#38bdf8');
    }
  } else if (a.hunger < 30) {
    const by = sy - 23;
    ctx.fillStyle = 'rgba(127, 29, 29, 0.85)';
    ctx.fillRect(Math.round(sx - 6), Math.round(by - 6), 12, 11);
    px(ctx, sx - 1, by - 4, 2, 4, '#fde047');
    px(ctx, sx - 1, by + 2, 2, 2, '#fde047');
  }
}

export function drawCrop(
  ctx: CanvasRenderingContext2D,
  cropId: CropId,
  growth: number,
  sx: number,
  sy: number,
  time: number
) {
  const stage = growth >= 1 ? 3 : growth >= 0.6 ? 2 : growth >= 0.25 ? 1 : 0;
  const sway = Math.sin(time * 2.4 + sx * 0.1) * (stage >= 2 ? 1.5 : 0.5);

  ctx.save();
  ctx.translate(Math.round(sx + sway), Math.round(sy));

  if (stage === 0) {
    px(ctx, -6, 2, 2, 2, '#d97706');
    px(ctx, 2, -1, 2, 2, '#d97706');
    px(ctx, -2, -4, 2, 2, '#b45309');
    ctx.restore();
    return;
  }

  if (stage === 1) {
    px(ctx, -1, -4, 2, 7, '#4ade80');
    px(ctx, -5, -5, 4, 3, '#22c55e');
    px(ctx, 1, -6, 4, 3, '#86efac');
    ctx.restore();
    return;
  }

  if (stage === 2) {
    px(ctx, -6, -6, 12, 9, '#15803d');
    px(ctx, -4, -9, 8, 8, '#22c55e');
    px(ctx, -2, -11, 4, 4, '#4ade80');
    ctx.restore();
    return;
  }

  if (cropId === 'wheat') {
    for (let i = -8; i <= 6; i += 4) {
      px(ctx, i, -8, 2, 12, '#ca8a04');
      px(ctx, i - 1, -13, 4, 6, '#facc15');
    }
  } else if (cropId === 'turnip') {
    px(ctx, -6, -12, 12, 6, '#16a34a');
    px(ctx, -3, -14, 6, 4, '#4ade80');
    px(ctx, -5, -5, 10, 9, '#f8fafc');
    px(ctx, -5, -5, 10, 4, '#a855f7');
  } else if (cropId === 'moonberry') {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.arc(0, -4, 13, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -7, -10, 14, 12, '#0f766e');
    px(ctx, -5, -12, 10, 8, '#14b8a6');
    px(ctx, -5, -8, 4, 4, '#38bdf8');
    px(ctx, 2, -6, 4, 4, '#7dd3fc');
    px(ctx, -1, -11, 3, 3, '#e0f2fe');
  } else if (cropId === 'sunblossom') {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
    ctx.beginPath();
    ctx.arc(0, -6, 14, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -1, -6, 2, 10, '#15803d');
    px(ctx, -6, -15, 12, 10, '#f59e0b');
    px(ctx, -8, -13, 16, 6, '#fbbf24');
    px(ctx, -3, -12, 6, 4, '#78350f');
  } else if (cropId === 'emberchili') {
    ctx.fillStyle = 'rgba(249, 115, 22, 0.26)';
    ctx.beginPath();
    ctx.arc(0, -5, 13, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -6, -12, 12, 10, '#166534');
    px(ctx, -5, -7, 4, 8, '#ef4444');
    px(ctx, 1, -6, 4, 9, '#f97316');
    px(ctx, 2, 1, 2, 3, '#fde047');
  } else if (cropId === 'crystalroot') {
    ctx.fillStyle = 'rgba(192, 132, 252, 0.34)';
    ctx.beginPath();
    ctx.arc(0, -6, 15, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -5, -14, 4, 14, '#a855f7');
    px(ctx, 1, -12, 4, 12, '#c084fc');
    px(ctx, -2, -17, 5, 15, '#e9d5ff');
  }

  if (Math.sin(time * 5 + sx) > 0.35) {
    px(ctx, 5, -14, 2, 2, '#ffffff');
  }

  ctx.restore();
}

export function drawMonster(ctx: CanvasRenderingContext2D, m: MonsterEntity, sx: number, sy: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  ctx.fillStyle = 'rgba(10, 10, 18, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 9, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounce = Math.abs(Math.sin(m.animTimer * 8)) * 3;
  const flash = m.hitFlash > 0;

  if (m.type === 'slime') {
    const oy = -Math.round(bounce);
    px(ctx, -9, -6 + oy, 18, 12, flash ? '#ffffff' : '#581c87');
    px(ctx, -7, -9 + oy, 14, 11, flash ? '#ffffff' : '#7e22ce');
    px(ctx, -5, -7 + oy, 6, 4, flash ? '#ffffff' : '#a855f7');
    px(ctx, -5, -3 + oy, 3, 3, '#fde047');
    px(ctx, 2, -3 + oy, 3, 3, '#fde047');
  } else if (m.type === 'stalker') {
    const oy = -Math.round(bounce * 0.7);
    px(ctx, -7, -15 + oy, 14, 20, flash ? '#ffffff' : '#1e1b4b');
    px(ctx, -5, -17 + oy, 10, 16, flash ? '#ffffff' : '#312e81');
    px(ctx, -4, -12 + oy, 8, 6, '#090d16');
    px(ctx, -3, -10 + oy, 2, 2, '#38bdf8');
    px(ctx, 1, -10 + oy, 2, 2, '#38bdf8');
    px(ctx, -10, -3 + oy, 4, 3, '#94a3b8');
    px(ctx, 6, -3 + oy, 4, 3, '#94a3b8');
  } else if (m.type === 'boar') {
    const oy = -Math.round(bounce * 0.8);
    if (m.dir === 'left') ctx.scale(-1, 1);
    px(ctx, -11, -8 + oy, 22, 13, flash ? '#ffffff' : '#3f2e26');
    px(ctx, -8, -10 + oy, 14, 6, flash ? '#ffffff' : '#573b2c');
    px(ctx, 9, -4 + oy, 5, 4, '#f43f5e');
    px(ctx, 10, -7 + oy, 2, 3, '#fef08a');
    px(ctx, 6, -7 + oy, 2, 2, '#ef4444');
  } else {
    const hover = Math.sin(m.animTimer * 5) * 4;
    ctx.fillStyle = 'rgba(129, 140, 248, 0.26)';
    ctx.beginPath();
    ctx.arc(0, -8 + hover, 14, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -5, -14 + hover, 10, 12, flash ? '#ffffff' : '#4338ca');
    px(ctx, -3, -12 + hover, 6, 8, flash ? '#ffffff' : '#818cf8');
    px(ctx, -2, -10 + hover, 2, 2, '#fef08a');
    px(ctx, 1, -10 + hover, 2, 2, '#fef08a');
  }

  ctx.restore();

  if (m.hp < m.maxHp) {
    const w = 22;
    const ratio = Math.max(0, m.hp / m.maxHp);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(Math.round(sx - w / 2), Math.round(sy - 24), w, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(Math.round(sx - w / 2 + 1), Math.round(sy - 23), Math.round((w - 2) * ratio), 2);
  }
}

export function drawResource(ctx: CanvasRenderingContext2D, r: WorldResource, sx: number, sy: number, time: number) {
  if (r.hp <= 0) return;
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));
  const shake = r.hitFlash > 0 ? Math.sin(time * 60) * 2 : 0;
  ctx.translate(shake, 0);

  if (r.kind === 'tree') {
    ctx.fillStyle = 'rgba(10, 14, 18, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -4, -6, 8, 17, '#5c3a21');
    px(ctx, -2, -6, 3, 17, '#784c2a');
    px(ctx, -16, -26, 32, 22, '#14532d');
    px(ctx, -14, -32, 28, 20, '#166534');
    px(ctx, -10, -37, 20, 14, '#22c55e');
    px(ctx, -6, -34, 8, 5, '#4ade80');
  } else if (r.kind === 'pine') {
    ctx.fillStyle = 'rgba(10, 14, 18, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -3, -4, 6, 15, '#451a03');
    px(ctx, -14, -14, 28, 12, '#064e3b');
    px(ctx, -11, -24, 22, 12, '#065f46');
    px(ctx, -7, -34, 14, 12, '#047857');
    px(ctx, -3, -40, 6, 8, '#10b981');
  } else if (r.kind === 'rock') {
    ctx.fillStyle = 'rgba(10, 14, 18, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 7, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -11, -7, 22, 14, '#475569');
    px(ctx, -9, -10, 16, 12, '#64748b');
    px(ctx, -6, -9, 8, 5, '#94a3b8');
  } else if (r.kind === 'iron') {
    ctx.fillStyle = 'rgba(10, 14, 18, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 7, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -11, -7, 22, 14, '#334155');
    px(ctx, -9, -10, 18, 12, '#475569');
    px(ctx, -6, -7, 4, 4, '#e2e8f0');
    px(ctx, 2, -5, 5, 4, '#cbd5e1');
    px(ctx, -1, -2, 4, 3, '#f59e0b');
  } else if (r.kind === 'coal') {
    ctx.fillStyle = 'rgba(10, 14, 18, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 7, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -10, -7, 20, 14, '#1e293b');
    px(ctx, -8, -10, 16, 12, '#334155');
    px(ctx, -5, -7, 5, 5, '#090d12');
    px(ctx, 2, -4, 4, 4, '#090d12');
  } else if (r.kind === 'crystal') {
    ctx.fillStyle = 'rgba(192, 132, 252, 0.28)';
    ctx.beginPath();
    ctx.arc(0, -6, 15, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -7, -14, 5, 16, '#7e22ce');
    px(ctx, -1, -19, 6, 21, '#a855f7');
    px(ctx, 5, -12, 4, 14, '#c084fc');
    px(ctx, 0, -17, 2, 10, '#f3e8ff');
  } else if (r.kind === 'chest') {
    ctx.fillStyle = 'rgba(10, 14, 18, 0.3)';
    ctx.fillRect(-12, 4, 24, 6);
    px(ctx, -11, -8, 22, 14, '#78350f');
    px(ctx, -11, -8, 22, 5, '#92400e');
    px(ctx, -11, -3, 22, 2, '#fbbf24');
    px(ctx, -2, -5, 4, 5, '#fde047');
  } else {
    px(ctx, -9, -6, 18, 11, '#15803d');
    px(ctx, -7, -9, 14, 8, '#22c55e');
    px(ctx, -4, -6, 2, 2, '#fbbf24');
    px(ctx, 3, -5, 2, 2, '#fb7185');
  }

  ctx.restore();
}

export function drawDefense(ctx: CanvasRenderingContext2D, d: DefenseStructure, sx: number, sy: number, isNight: boolean, time: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  if (d.type === 'wood_floor') {
    px(ctx, -16, -16, 32, 32, '#92400e');
    px(ctx, -15, -15, 30, 7, '#b45309');
    px(ctx, -15, -7, 30, 7, '#a16207');
    px(ctx, -15, 1, 30, 7, '#b45309');
    px(ctx, -15, 9, 30, 6, '#a16207');
    px(ctx, -1, -15, 1, 30, '#78350f');
  } else if (d.type === 'wood_wall') {
    px(ctx, -16, -16, 32, 32, '#5c3a21');
    px(ctx, -14, -14, 28, 18, '#92400e');
    px(ctx, -12, -12, 24, 6, '#b45309');
    px(ctx, -14, 4, 28, 10, '#78350f');
  } else if (d.type === 'stone_wall') {
    px(ctx, -16, -16, 32, 32, '#334155');
    px(ctx, -14, -14, 28, 18, '#64748b');
    px(ctx, -12, -12, 11, 7, '#94a3b8');
    px(ctx, 1, -12, 11, 7, '#94a3b8');
    px(ctx, -14, 4, 28, 10, '#475569');
  } else if (d.type === 'torch') {
    px(ctx, -2, -8, 4, 14, '#78350f');
    const flame = Math.sin(time * 14 + sx) > 0 ? '#fde047' : '#f97316';
    px(ctx, -3, -13, 6, 6, flame);
    px(ctx, -1, -15, 2, 4, '#ffffff');
    const grad = ctx.createRadialGradient(0, -10, 4, 0, -10, isNight ? 115 : 55);
    grad.addColorStop(0, isNight ? 'rgba(251, 146, 60, 0.42)' : 'rgba(251, 146, 60, 0.16)');
    grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -10, isNight ? 115 : 55, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.type === 'fence') {
    px(ctx, -14, -6, 28, 12, '#5c3a21');
    px(ctx, -13, -10, 6, 18, '#78350f');
    px(ctx, 7, -10, 6, 18, '#78350f');
    px(ctx, -15, -4, 30, 4, '#92400e');
    px(ctx, -15, 2, 30, 4, '#92400e');
  } else if (d.type === 'lantern') {
    px(ctx, -3, -14, 6, 22, '#5c3a21');
    px(ctx, -2, -20, 10, 4, '#78350f');
    px(ctx, 3, -17, 6, 8, '#1e293b');
    const flicker = Math.sin(time * 10 + sx) > 0 ? '#fef08a' : '#fbbf24';
    px(ctx, 4, -15, 4, 5, flicker);
    if (isNight) {
      const grad = ctx.createRadialGradient(6, -12, 4, 6, -12, 95);
      grad.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(6, -12, 95, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (d.type === 'tower') {
    ctx.fillStyle = 'rgba(10, 14, 18, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -13, -8, 26, 18, '#475569');
    px(ctx, -11, -6, 22, 14, '#64748b');
    px(ctx, -14, -22, 28, 15, '#78350f');
    px(ctx, -12, -20, 24, 10, '#92400e');
    px(ctx, -16, -28, 32, 7, '#b45309');
    px(ctx, -4, -30, 8, 4, '#f59e0b');
  }

  ctx.restore();

  if (d.hp < d.maxHp) {
    const w = 24;
    const ratio = Math.max(0, d.hp / d.maxHp);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(Math.round(sx - w / 2), Math.round(sy - 34), w, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(Math.round(sx - w / 2 + 1), Math.round(sy - 33), Math.round((w - 2) * ratio), 2);
  }
}

export function drawFarmhouse(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  isNight: boolean,
  time: number,
  roof = { main: '#991b1b', mid: '#b91c1c', light: '#dc2626' },
  ownerLabel?: string
) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  ctx.fillStyle = 'rgba(10,14,18,0.35)';
  ctx.fillRect(-52, 26, 104, 12);

  // Stone chimney + rising pixel smoke puffs
  px(ctx, 24, -64, 14, 28, '#475569');
  px(ctx, 22, -66, 18, 4, '#64748b');
  for (let i = 0; i < 3; i++) {
    const p = (time * 0.4 + i * 0.33) % 1;
    ctx.fillStyle = `rgba(226, 232, 240, ${(1 - p) * 0.45})`;
    ctx.beginPath();
    ctx.arc(31 + Math.sin(time * 2 + i) * 4, -70 - p * 26, 4 + p * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timber & plaster walls
  px(ctx, -48, -22, 96, 52, '#d6c3a5');
  px(ctx, -48, -22, 96, 6, '#92400e');
  px(ctx, -48, -22, 6, 52, '#78350f');
  px(ctx, 42, -22, 6, 52, '#78350f');
  px(ctx, -48, 24, 96, 6, '#5c3a21');

  // Custom side-by-side roof palette
  px(ctx, -56, -42, 112, 22, roof.main);
  px(ctx, -50, -52, 100, 12, roof.mid);
  px(ctx, -40, -58, 80, 8, roof.light);

  // Cozy front doorway with warm inviting threshold mat
  px(ctx, -13, 0, 26, 30, '#451a03');
  px(ctx, -10, 3, 20, 27, '#78350f');
  px(ctx, -8, 6, 16, 24, '#92400e');
  px(ctx, 4, 16, 3, 3, '#fbbf24');
  // Porch lantern & doormat
  const porchGlow = Math.sin(time * 6) > 0 ? '#fde047' : '#fbbf24';
  px(ctx, 15, 6, 5, 7, '#1e293b');
  px(ctx, 16, 8, 3, 4, porchGlow);
  px(ctx, -12, 30, 24, 6, '#b45309');
  px(ctx, -9, 31, 18, 4, '#d97706');

  // Glowing windows
  const winColor = isNight ? '#fde047' : '#bae6fd';
  px(ctx, -36, -6, 16, 14, '#451a03');
  px(ctx, -34, -4, 12, 10, winColor);
  px(ctx, -29, -4, 2, 10, '#451a03');
  px(ctx, -34, 0, 12, 2, '#451a03');

  px(ctx, 20, -6, 16, 14, '#451a03');
  px(ctx, 22, -4, 12, 10, winColor);
  px(ctx, 27, -4, 2, 10, '#451a03');
  px(ctx, 22, 0, 12, 2, '#451a03');

  // Owner sign banner
  if (ownerLabel) {
    ctx.font = 'bold 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const textW = Math.min(104, ctx.measureText(ownerLabel).width + 10);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(Math.round(-textW / 2), -74, Math.round(textW), 13);
    ctx.strokeStyle = roof.light;
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(-textW / 2), -74, Math.round(textW), 13);
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(ownerLabel, 0, -65);
  }

  ctx.restore();
}

export function drawMarketStall(ctx: CanvasRenderingContext2D, sx: number, sy: number, time: number, isNight = false) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  ctx.fillStyle = 'rgba(10,14,18,0.35)';
  ctx.fillRect(-52, 24, 104, 12);

  // Shop main wooden & plaster storefront
  px(ctx, -48, -22, 96, 50, '#e7d5b8');
  px(ctx, -48, -22, 6, 50, '#78350f');
  px(ctx, 42, -22, 6, 50, '#78350f');
  px(ctx, -48, 22, 96, 6, '#5c3a21');

  // Slanted roof + Chimney
  px(ctx, -54, -44, 108, 16, '#1e3a8a');
  px(ctx, -48, -54, 96, 12, '#1d4ed8');
  px(ctx, -38, -60, 76, 8, '#3b82f6');

  // Striped Shop Awning
  for (let i = -48; i < 48; i += 12) {
    const isRed = Math.floor((i + 48) / 12) % 2 === 0;
    px(ctx, i, -28, 12, 12, isRed ? '#dc2626' : '#fef3c7');
  }
  px(ctx, -50, -30, 100, 3, '#78350f');

  // Swinging "SHOP" sign
  const swing = Math.sin(time * 2.2) * 1.5;
  px(ctx, -20, -49 + swing * 0.3, 40, 13, '#fef3c7');
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-20, Math.round(-49 + swing * 0.3), 40, 13);
  ctx.font = 'bold 8px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#991b1b';
  ctx.fillText('SHOP', 0, Math.round(-40 + swing * 0.3));

  // Display Windows with goods
  const winGlow = isNight ? '#fde047' : '#bae6fd';
  px(ctx, -39, -6, 20, 16, '#451a03');
  px(ctx, -37, -4, 16, 12, winGlow);
  px(ctx, -35, 2, 5, 5, '#ef4444');
  px(ctx, -28, 1, 5, 6, '#fbbf24');

  px(ctx, 19, -6, 20, 16, '#451a03');
  px(ctx, 21, -4, 16, 12, winGlow);
  px(ctx, 23, 2, 5, 5, '#38bdf8');
  px(ctx, 30, 1, 5, 6, '#4ade80');

  // Walkable Open Double Door + Welcome Mat
  px(ctx, -14, -4, 28, 32, '#451a03');
  px(ctx, -11, -1, 22, 29, '#1e1b18');
  // Warm interior glow spilling through doorway
  px(ctx, -9, 1, 18, 27, '#78350f');
  px(ctx, -13, 28, 26, 6, '#dc2626');
  px(ctx, -10, 29, 20, 4, '#fbbf24');

  ctx.restore();
}

export function drawWaterWell(ctx: CanvasRenderingContext2D, sx: number, sy: number, time: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  ctx.fillStyle = 'rgba(10,14,18,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  px(ctx, -15, -4, 30, 16, '#64748b');
  px(ctx, -13, -6, 26, 10, '#94a3b8');
  px(ctx, -10, -4, 20, 6, Math.sin(time * 4) > 0 ? '#0284c7' : '#0ea5e9');
  px(ctx, -13, -26, 4, 22, '#78350f');
  px(ctx, 9, -26, 4, 22, '#78350f');
  px(ctx, -17, -34, 34, 9, '#92400e');
  px(ctx, -13, -38, 26, 5, '#b45309');

  ctx.restore();
}

export function drawPetDog(
  ctx: CanvasRenderingContext2D,
  dog: { name: string; dir: 'left' | 'right'; animTimer: number; heartTimer: number; vx: number; vy: number },
  sx: number,
  sy: number
) {
  const moving = Math.hypot(dog.vx, dog.vy) > 2;
  const walk = moving ? Math.sin(dog.animTimer * 14) : 0;
  const tailWag = Math.sin(dog.animTimer * 18) * 2;
  const bob = moving ? Math.abs(walk) * 1.5 : Math.sin(dog.animTimer * 3) * 0.5;

  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  ctx.fillStyle = 'rgba(10, 14, 18, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 8, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  if (dog.dir === 'left') ctx.scale(-1, 1);

  const oy = -Math.round(bob);
  // Legs
  px(ctx, -6, 2 + Math.round(walk * 2), 2, 5, '#b45309');
  px(ctx, 4, 2 - Math.round(walk * 2), 2, 5, '#b45309');
  // Golden coat body
  px(ctx, -7, -4 + oy, 13, 7, '#d97706');
  px(ctx, -5, -3 + oy, 9, 4, '#f59e0b');
  // Wagging tail
  px(ctx, -10, -6 + oy + tailWag, 4, 2, '#f59e0b');
  // Head & floppy ear
  px(ctx, 3, -9 + oy, 7, 7, '#f59e0b');
  px(ctx, 2, -8 + oy, 3, 4, '#92400e');
  px(ctx, 8, -7 + oy, 2, 2, '#0f172a');
  px(ctx, 10, -5 + oy, 2, 2, '#1e293b');
  // Red collar
  px(ctx, 3, -3 + oy, 5, 2, '#ef4444');

  ctx.restore();

  if (dog.heartTimer > 0) {
    const fy = sy - 18 - (1 - Math.min(1, dog.heartTimer)) * 7;
    px(ctx, sx - 3, fy, 2, 2, '#fb7185');
    px(ctx, sx + 1, fy, 2, 2, '#fb7185');
    px(ctx, sx - 2, fy + 2, 4, 2, '#f43f5e');
  }
}

export function drawCrystalShrine(ctx: CanvasRenderingContext2D, sx: number, sy: number, time: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  const pulse = 0.75 + Math.sin(time * 3) * 0.25;
  const grad = ctx.createRadialGradient(0, -14, 6, 0, -14, 54);
  grad.addColorStop(0, `rgba(192, 132, 252, ${0.38 * pulse})`);
  grad.addColorStop(1, 'rgba(192, 132, 252, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -14, 54, 0, Math.PI * 2);
  ctx.fill();

  // Stone pedestal
  px(ctx, -18, 2, 36, 10, '#334155');
  px(ctx, -14, -4, 28, 7, '#475569');
  px(ctx, -10, -8, 20, 5, '#64748b');

  // Floating crystal
  const hover = Math.sin(time * 3.5) * 3;
  px(ctx, -6, -30 + hover, 12, 18, '#a855f7');
  px(ctx, -3, -34 + hover, 6, 22, '#e9d5ff');
  px(ctx, -1, -30 + hover, 2, 14, '#ffffff');

  ctx.restore();
}

export function drawAnimalBarn(ctx: CanvasRenderingContext2D, sx: number, sy: number, isNight: boolean, time: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  ctx.fillStyle = 'rgba(10,14,18,0.34)';
  ctx.fillRect(-50, 22, 100, 12);

  // Red timber barn body
  px(ctx, -46, -18, 92, 44, '#991b1b');
  px(ctx, -46, -18, 6, 44, '#fef3c7');
  px(ctx, 40, -18, 6, 44, '#fef3c7');
  px(ctx, -46, 20, 92, 6, '#5c3a21');

  // Gambrel barn roof
  px(ctx, -52, -34, 104, 18, '#451a03');
  px(ctx, -46, -46, 92, 14, '#78350f');
  px(ctx, -32, -54, 64, 10, '#92400e');

  // Hayloft window & golden hay bale
  px(ctx, -10, -32, 20, 14, '#1e293b');
  px(ctx, -7, -26, 14, 7, '#eab308');

  // Wide wooden barn doors with X crossbeams
  px(ctx, -18, -2, 36, 28, '#5c3a21');
  px(ctx, -15, 0, 14, 24, '#78350f');
  px(ctx, 1, 0, 14, 24, '#78350f');
  px(ctx, -1, 0, 2, 24, '#fef3c7');
  // Milk pails outside door
  px(ctx, 24, 14, 7, 10, '#cbd5e1');
  px(ctx, 25, 15, 5, 3, '#f8fafc');
  px(ctx, 33, 16, 6, 8, '#cbd5e1');

  // Hanging lantern
  if (isNight || Math.sin(time * 4) > -1) {
    px(ctx, -26, 4, 5, 7, '#1e293b');
    px(ctx, -25, 6, 3, 4, isNight ? '#fde047' : '#fbbf24');
  }

  ctx.font = 'bold 8px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(-34, -68, 68, 13);
  ctx.fillStyle = '#fef3c7';
  ctx.fillText('Dairy Barn', 0, -59);

  ctx.restore();
}

export function drawChickenCoop(ctx: CanvasRenderingContext2D, sx: number, sy: number, hasEggs: boolean, time: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  ctx.fillStyle = 'rgba(10,14,18,0.28)';
  ctx.fillRect(-34, 14, 68, 10);

  // Cedar wood coop cabin
  px(ctx, -30, -14, 60, 30, '#b45309');
  px(ctx, -30, 12, 60, 4, '#78350f');
  px(ctx, -34, -24, 68, 12, '#78350f');
  px(ctx, -24, -30, 48, 8, '#92400e');

  // Ramp & dark coop doorway
  px(ctx, -10, -2, 16, 18, '#1e1b18');
  px(ctx, -8, 12, 12, 8, '#d97706');

  // Side nesting box & cozy eggs
  px(ctx, 12, -2, 16, 14, '#78350f');
  px(ctx, 14, 4, 12, 5, '#eab308');
  if (hasEggs) {
    const glow = Math.sin(time * 6) > 0 ? '#fde047' : '#fef3c7';
    px(ctx, 15, 1, 4, 5, glow);
    px(ctx, 21, 1, 4, 5, glow);
  }

  ctx.font = 'bold 8px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(-36, -44, 72, 13);
  ctx.fillStyle = '#fde68a';
  ctx.fillText('Chicken Coop', 0, -35);

  ctx.restore();
}

export function drawFeedTrough(ctx: CanvasRenderingContext2D, sx: number, sy: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));
  px(ctx, -18, -6, 36, 14, '#5c3a21');
  px(ctx, -16, -4, 32, 9, '#78350f');
  px(ctx, -14, -5, 28, 6, '#eab308');
  px(ctx, -10, -7, 18, 4, '#facc15');
  ctx.restore();
}

export function drawWaterTrough(ctx: CanvasRenderingContext2D, sx: number, sy: number, time: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));
  px(ctx, -18, -6, 36, 14, '#475569');
  px(ctx, -15, -4, 30, 8, Math.sin(time * 3) > 0 ? '#0ea5e9' : '#0284c7');
  px(ctx, -10, -2, 8, 2, '#bae6fd');
  ctx.restore();
}

export function drawFarmIrrigationBarrel(ctx: CanvasRenderingContext2D, sx: number, sy: number, time: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));
  ctx.fillStyle = 'rgba(10,14,18,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  px(ctx, -11, -12, 22, 22, '#78350f');
  px(ctx, -12, -8, 24, 3, '#475569');
  px(ctx, -12, 2, 24, 3, '#475569');
  px(ctx, -8, -10, 16, 4, Math.sin(time * 4) > 0 ? '#38bdf8' : '#0284c7');
  ctx.restore();
}

export function drawStorageWarehouse(ctx: CanvasRenderingContext2D, sx: number, sy: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  ctx.fillStyle = 'rgba(10,14,18,0.34)';
  ctx.fillRect(-46, 20, 92, 10);

  // Stone foundation & plank warehouse walls
  px(ctx, -42, -16, 84, 38, '#a16207');
  px(ctx, -42, 12, 84, 10, '#64748b');
  px(ctx, -46, -30, 92, 16, '#475569');
  px(ctx, -38, -38, 76, 10, '#64748b');

  // Double cargo bay doors + crates outside
  px(ctx, -16, -4, 32, 24, '#451a03');
  px(ctx, -13, -1, 12, 21, '#78350f');
  px(ctx, 1, -1, 12, 21, '#78350f');
  px(ctx, -34, 8, 12, 12, '#b45309');
  px(ctx, 22, 8, 12, 12, '#b45309');

  ctx.font = 'bold 8px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(-38, -52, 76, 13);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('Warehouse', 0, -43);

  ctx.restore();
}

export function drawCraftingWorkshop(ctx: CanvasRenderingContext2D, sx: number, sy: number, isNight: boolean, time: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  ctx.fillStyle = 'rgba(10,14,18,0.34)';
  ctx.fillRect(-46, 20, 92, 11);

  // Brick/stone chimney on left with animated embers
  px(ctx, -42, -48, 16, 68, '#475569');
  px(ctx, -44, -52, 20, 6, '#334155');
  const spark = Math.sin(time * 9) * 2;
  px(ctx, -36 + spark, -58, 3, 3, '#f97316');

  // Workshop timber building
  px(ctx, -28, -16, 68, 38, '#78350f');
  px(ctx, -32, -30, 76, 16, '#334155');
  px(ctx, -24, -38, 60, 10, '#475569');

  // Open forge hearth glow & outdoor anvil
  const glow = Math.sin(time * 10) > 0 ? '#f97316' : '#fbbf24';
  px(ctx, -20, 0, 20, 18, '#1e293b');
  px(ctx, -16, 6, 12, 10, glow);
  if (isNight) {
    const g = ctx.createRadialGradient(-10, 8, 4, -10, 8, 64);
    g.addColorStop(0, 'rgba(249, 115, 22, 0.28)');
    g.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(-10, 8, 64, 0, Math.PI * 2);
    ctx.fill();
  }

  // Anvil + workbench
  px(ctx, 12, 10, 14, 10, '#1e293b');
  px(ctx, 10, 8, 18, 4, '#64748b');

  ctx.font = 'bold 8px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(-34, -52, 76, 13);
  ctx.fillStyle = '#fdba74';
  ctx.fillText('Workshop', 4, -43);

  ctx.restore();
}

export function drawProduceMarketStand(ctx: CanvasRenderingContext2D, sx: number, sy: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));

  ctx.fillStyle = 'rgba(10,14,18,0.3)';
  ctx.fillRect(-40, 16, 80, 10);

  // Wooden booth frame & display crates
  px(ctx, -36, -18, 6, 36, '#78350f');
  px(ctx, 30, -18, 6, 36, '#78350f');
  px(ctx, -36, 4, 72, 16, '#92400e');
  px(ctx, -32, 0, 18, 8, '#facc15'); // Wheat crate
  px(ctx, -10, 0, 18, 8, '#c084fc'); // Turnips crate
  px(ctx, 12, 0, 18, 8, '#38bdf8'); // Berries crate

  // Striped green/cream market awning
  for (let i = -38; i < 38; i += 10) {
    const even = Math.floor((i + 38) / 10) % 2 === 0;
    px(ctx, i, -26, 10, 12, even ? '#15803d' : '#fef3c7');
  }

  ctx.font = 'bold 8px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(-42, -41, 84, 13);
  ctx.fillStyle = '#86efac';
  ctx.fillText('Produce Market', 0, -32);

  ctx.restore();
}

export function drawVillageGatePillar(ctx: CanvasRenderingContext2D, sx: number, sy: number, isNight: boolean, time: number) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));
  px(ctx, -10, -18, 20, 30, '#475569');
  px(ctx, -12, -22, 24, 6, '#64748b');
  px(ctx, -8, -14, 16, 18, '#94a3b8');
  const flicker = Math.sin(time * 8 + sx) > 0 ? '#fde047' : '#fbbf24';
  px(ctx, -3, -29, 6, 7, '#1e293b');
  px(ctx, -2, -27, 4, 4, flicker);
  if (isNight) {
    const grad = ctx.createRadialGradient(0, -25, 4, 0, -25, 80);
    grad.addColorStop(0, 'rgba(251, 191, 36, 0.3)');
    grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -25, 80, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

