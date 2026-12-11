import * as THREE from 'three';
import { ATLAS_GRID, BLOCKS, ITEMS3D, getBlockAtlas, getSkinById, resolveCharacterCustomization } from './blocks';
import { BlockId, CharacterCustomization, CreatureKind, ItemKey, PlayerSkinId, VoicePeerBadge } from './types3d';

export function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => {
          if (m.map && !m.userData?.sharedMap) m.map.dispose();
          m.dispose();
        });
      } else if (child.material) {
        if (child.material.map && !child.material.userData?.sharedMap) {
          child.material.map.dispose();
        }
        child.material.dispose();
      }
    } else if (child instanceof THREE.Sprite) {
      child.material.map?.dispose();
      child.material.dispose();
    }
  });
}

function makeBoxPart(
  w: number,
  h: number,
  d: number,
  color: string | number,
  opts?: {
    emissive?: number;
    emissiveIntensity?: number;
    roughness?: number;
    metalness?: number;
    transparent?: boolean;
    opacity?: number;
  }
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts?.roughness ?? 0.72,
    metalness: opts?.metalness ?? 0.08,
    emissive: opts?.emissive ?? 0x000000,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function paintNameplateCanvas(canvas: HTMLCanvasElement, name: string, badge: VoicePeerBadge) {
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = badge === 'speaking' ? 'rgba(6, 78, 59, 0.88)' : 'rgba(10, 15, 22, 0.78)';
  ctx.fillRect(10, 12, 236, 40);
  ctx.strokeStyle =
    badge === 'speaking'
      ? 'rgba(74, 222, 128, 0.95)'
      : badge === 'muted'
        ? 'rgba(244, 63, 94, 0.75)'
        : 'rgba(251, 191, 36, 0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 12, 236, 40);

  if (badge !== 'none') {
    ctx.beginPath();
    ctx.arc(30, 32, 8, 0, Math.PI * 2);
    ctx.fillStyle = badge === 'speaking' ? '#4ade80' : '#f43f5e';
    ctx.fill();
  }

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 15), badge !== 'none' ? 138 : 128, 32);
}

export function createNameplateSprite(name: string, badge: VoicePeerBadge = 'none'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  paintNameplateCanvas(canvas, name, badge);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.5, 0.38, 1);
  sprite.position.set(0, 2.25, 0);
  sprite.userData = { nameplateCanvas: canvas, name, badge };
  return sprite;
}

export function updateNameplateBadge(
  sprite: THREE.Sprite,
  name: string,
  badge: VoicePeerBadge
) {
  const ud = sprite.userData as { nameplateCanvas?: HTMLCanvasElement; name?: string; badge?: VoicePeerBadge };
  if (ud.badge === badge && ud.name === name) return;
  const canvas = ud.nameplateCanvas;
  if (!canvas) return;
  paintNameplateCanvas(canvas, name, badge);
  ud.badge = badge;
  ud.name = name;
  if (sprite.material.map) {
    sprite.material.map.needsUpdate = true;
  }
}

export function createPlayerAvatarModel(
  skinId: PlayerSkinId,
  name?: string,
  custom?: CharacterCustomization
): THREE.Group {
  const fallbackSkin = getSkinById(skinId);
  const cfg = custom ?? resolveCharacterCustomization(skinId);
  const shirtColor = cfg.primaryColor || fallbackSkin.shirtColor;
  const pantsColor = cfg.pantsColor || fallbackSkin.pantsColor;
  const accentColor = cfg.accentColor || fallbackSkin.accentColor;
  const skinColor = cfg.skinTone || fallbackSkin.skinColor;
  const hairColor = cfg.hairColor || fallbackSkin.hairColor;

  const root = new THREE.Group();

  // Legs + Boots/Sneaker Trim (pivot at hip y = 0.72)
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.12, 0.72, 0);
  const leftLeg = makeBoxPart(0.22, 0.6, 0.24, pantsColor);
  leftLeg.position.y = -0.3;
  const leftBoot = makeBoxPart(0.23, 0.14, 0.26, accentColor, { roughness: 0.45 });
  leftBoot.position.set(0, -0.65, 0.01);
  const leftSole = makeBoxPart(0.235, 0.05, 0.265, '#f8fafc', { roughness: 0.5 });
  leftSole.position.set(0, -0.7, 0.01);
  const leftStripe = makeBoxPart(0.23, 0.22, 0.06, accentColor, { emissive: 0x06b6d4, emissiveIntensity: 0.12 });
  leftStripe.position.set(0, -0.4, 0.1);
  leftLegPivot.add(leftLeg, leftBoot, leftSole, leftStripe);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.12, 0.72, 0);
  const rightLeg = makeBoxPart(0.22, 0.6, 0.24, pantsColor);
  rightLeg.position.y = -0.3;
  const rightBoot = makeBoxPart(0.23, 0.14, 0.26, accentColor, { roughness: 0.45 });
  rightBoot.position.set(0, -0.65, 0.01);
  const rightSole = makeBoxPart(0.235, 0.05, 0.265, '#f8fafc', { roughness: 0.5 });
  rightSole.position.set(0, -0.7, 0.01);
  const rightStripe = makeBoxPart(0.23, 0.22, 0.06, accentColor, { emissive: 0x06b6d4, emissiveIntensity: 0.12 });
  rightStripe.position.set(0, -0.4, 0.1);
  rightLegPivot.add(rightLeg, rightBoot, rightSole, rightStripe);

  // Torso + Outfit Detail + Accent Sash/Belt
  const torso = makeBoxPart(0.48, 0.66, 0.26, shirtColor, {
    metalness: cfg.outfitStyle === 'armor' ? 0.55 : 0.08,
    roughness: cfg.outfitStyle === 'armor' ? 0.35 : 0.72,
  });
  torso.position.set(0, 1.05, 0);
  const belt = makeBoxPart(0.5, 0.09, 0.28, accentColor, { roughness: 0.45, metalness: 0.25 });
  belt.position.set(0, 0.79, 0);

  const torsoGroup = new THREE.Group();
  torsoGroup.add(torso, belt);

  if (cfg.outfitStyle === 'hoodie') {
    // Iconic Sushil "S" voxel emblem + hood collar
    const sTop = makeBoxPart(0.18, 0.05, 0.03, accentColor);
    sTop.position.set(0, 1.18, 0.135);
    const sMid = makeBoxPart(0.18, 0.05, 0.03, accentColor);
    sMid.position.set(0, 1.09, 0.135);
    const sBot = makeBoxPart(0.18, 0.05, 0.03, accentColor);
    sBot.position.set(0, 1.0, 0.135);
    const sLeft = makeBoxPart(0.05, 0.11, 0.03, accentColor);
    sLeft.position.set(-0.065, 1.135, 0.135);
    const sRight = makeBoxPart(0.05, 0.11, 0.03, accentColor);
    sRight.position.set(0.065, 1.045, 0.135);
    const hoodCollar = makeBoxPart(0.46, 0.1, 0.2, shirtColor);
    hoodCollar.position.set(0, 1.37, -0.07);
    torsoGroup.add(sTop, sMid, sBot, sLeft, sRight, hoodCollar);
  } else if (cfg.outfitStyle === 'overalls') {
    const strapL = makeBoxPart(0.08, 0.56, 0.28, pantsColor);
    strapL.position.set(-0.14, 1.09, 0);
    const strapR = makeBoxPart(0.08, 0.56, 0.28, pantsColor);
    strapR.position.set(0.14, 1.09, 0);
    const bib = makeBoxPart(0.32, 0.26, 0.28, pantsColor);
    bib.position.set(0, 0.94, 0);
    torsoGroup.add(strapL, strapR, bib);
  } else if (cfg.outfitStyle === 'armor') {
    const chestPlate = makeBoxPart(0.44, 0.36, 0.3, '#cbd5e1', { metalness: 0.72, roughness: 0.3 });
    chestPlate.position.set(0, 1.14, 0);
    const crest = makeBoxPart(0.14, 0.14, 0.32, accentColor, { metalness: 0.4 });
    crest.position.set(0, 1.14, 0);
    torsoGroup.add(chestPlate, crest);
  } else if (cfg.outfitStyle === 'jacket') {
    const lapel = makeBoxPart(0.12, 0.58, 0.28, '#f8fafc');
    lapel.position.set(0, 1.06, 0);
    const collar = makeBoxPart(0.46, 0.08, 0.28, accentColor);
    collar.position.set(0, 1.35, 0);
    torsoGroup.add(lapel, collar);
  } else if (cfg.outfitStyle === 'cloak') {
    const cape = makeBoxPart(0.46, 0.76, 0.06, accentColor, { roughness: 0.8 });
    cape.position.set(0, 0.98, -0.15);
    const clasp = makeBoxPart(0.16, 0.08, 0.28, '#fbbf24', { metalness: 0.6 });
    clasp.position.set(0, 1.32, 0);
    torsoGroup.add(cape, clasp);
  } else {
    // Classic Ranger Tunic sash
    const sash = makeBoxPart(0.12, 0.66, 0.28, accentColor);
    sash.position.set(0, 1.05, 0);
    torsoGroup.add(sash);
  }

  // Arms (pivot at shoulder y = 1.34)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.34, 1.34, 0);
  const leftArm = makeBoxPart(0.18, 0.48, 0.2, shirtColor);
  leftArm.position.y = -0.2;
  const leftCuff = makeBoxPart(0.19, 0.08, 0.21, accentColor);
  leftCuff.position.y = -0.42;
  const leftHand = makeBoxPart(0.17, 0.16, 0.19, skinColor);
  leftHand.position.y = -0.54;
  leftArmPivot.add(leftArm, leftCuff, leftHand);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.34, 1.34, 0);
  const rightArm = makeBoxPart(0.18, 0.48, 0.2, shirtColor);
  rightArm.position.y = -0.2;
  const rightCuff = makeBoxPart(0.19, 0.08, 0.21, accentColor);
  rightCuff.position.y = -0.42;
  const rightHand = makeBoxPart(0.17, 0.16, 0.19, skinColor);
  rightHand.position.y = -0.54;
  const rightHandAnchor = new THREE.Group();
  rightHandAnchor.position.set(0, -0.56, 0.06);
  rightArmPivot.add(rightArm, rightCuff, rightHand, rightHandAnchor);

  // Head + Hair Styles + Expressive Eyes
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.38, 0);
  const head = makeBoxPart(0.44, 0.44, 0.44, skinColor);
  head.position.y = 0.22;

  const hairCap = makeBoxPart(0.47, 0.14, 0.47, hairColor);
  hairCap.position.y = 0.41;
  const hairBack = makeBoxPart(0.47, 0.34, 0.1, hairColor);
  hairBack.position.set(0, 0.27, -0.2);

  headPivot.add(head, hairCap, hairBack);

  if (cfg.hairStyle === 'swept') {
    const bang1 = makeBoxPart(0.22, 0.09, 0.06, hairColor);
    bang1.position.set(-0.08, 0.35, 0.22);
    const bang2 = makeBoxPart(0.16, 0.07, 0.06, hairColor);
    bang2.position.set(0.12, 0.36, 0.22);
    const sideL = makeBoxPart(0.05, 0.18, 0.32, hairColor);
    sideL.position.set(-0.23, 0.3, -0.04);
    const sideR = makeBoxPart(0.05, 0.18, 0.32, hairColor);
    sideR.position.set(0.23, 0.3, -0.04);
    headPivot.add(bang1, bang2, sideL, sideR);
  } else if (cfg.hairStyle === 'spiky') {
    for (const [sx, sz, h] of [
      [-0.12, 0.08, 0.14],
      [0.02, 0.12, 0.16],
      [0.14, 0.04, 0.13],
      [-0.04, -0.1, 0.14],
    ] as [number, number, number][]) {
      const spike = makeBoxPart(0.12, h, 0.12, hairColor);
      spike.position.set(sx, 0.48 + h * 0.25, sz);
      headPivot.add(spike);
    }
  } else if (cfg.hairStyle === 'bob') {
    const sideL = makeBoxPart(0.08, 0.34, 0.38, hairColor);
    sideL.position.set(-0.24, 0.22, -0.02);
    const sideR = makeBoxPart(0.08, 0.34, 0.38, hairColor);
    sideR.position.set(0.24, 0.22, -0.02);
    const fringe = makeBoxPart(0.46, 0.08, 0.06, hairColor);
    fringe.position.set(0, 0.36, 0.22);
    headPivot.add(sideL, sideR, fringe);
  } else if (cfg.hairStyle === 'long') {
    const longBack = makeBoxPart(0.48, 0.56, 0.12, hairColor);
    longBack.position.set(0, 0.14, -0.22);
    const sideL = makeBoxPart(0.07, 0.44, 0.2, hairColor);
    sideL.position.set(-0.24, 0.16, 0.04);
    const sideR = makeBoxPart(0.07, 0.44, 0.2, hairColor);
    sideR.position.set(0.24, 0.16, 0.04);
    headPivot.add(longBack, sideL, sideR);
  } else if (cfg.hairStyle === 'crownCut') {
    const crest = makeBoxPart(0.28, 0.1, 0.38, hairColor);
    crest.position.set(0, 0.49, 0.02);
    headPivot.add(crest);
  }

  // Crisp bright eyes
  const eyeWhiteL = makeBoxPart(0.09, 0.08, 0.02, '#ffffff', { roughness: 0.4 });
  eyeWhiteL.position.set(-0.11, 0.21, 0.221);
  const eyeWhiteR = makeBoxPart(0.09, 0.08, 0.02, '#ffffff', { roughness: 0.4 });
  eyeWhiteR.position.set(0.11, 0.21, 0.221);
  const eyeL = makeBoxPart(0.06, 0.07, 0.03, cfg.outfitStyle === 'hoodie' ? '#0284c7' : '#0f172a');
  eyeL.position.set(-0.1, 0.21, 0.225);
  const eyeR = makeBoxPart(0.06, 0.07, 0.03, cfg.outfitStyle === 'hoodie' ? '#0284c7' : '#0f172a');
  eyeR.position.set(0.1, 0.21, 0.225);
  headPivot.add(eyeWhiteL, eyeWhiteR, eyeL, eyeR);

  // Accessories
  if (cfg.accessory === 'shades') {
    const lensL = makeBoxPart(0.14, 0.09, 0.05, '#0f172a', { roughness: 0.2, metalness: 0.6 });
    lensL.position.set(-0.11, 0.22, 0.24);
    const lensR = makeBoxPart(0.14, 0.09, 0.05, '#0f172a', { roughness: 0.2, metalness: 0.6 });
    lensR.position.set(0.11, 0.22, 0.24);
    const bridge = makeBoxPart(0.46, 0.03, 0.04, '#38bdf8');
    bridge.position.set(0, 0.24, 0.24);
    headPivot.add(lensL, lensR, bridge);
  } else if (cfg.accessory === 'crown') {
    const band = makeBoxPart(0.48, 0.08, 0.48, '#facc15', { metalness: 0.65, roughness: 0.28 });
    band.position.set(0, 0.48, 0);
    for (const [cx, cz] of [
      [-0.18, 0.18],
      [0.18, 0.18],
      [0, 0.2],
      [-0.18, -0.18],
      [0.18, -0.18],
    ]) {
      const point = makeBoxPart(0.08, 0.1, 0.08, '#fde047', { metalness: 0.65, roughness: 0.25 });
      point.position.set(cx, 0.56, cz);
      headPivot.add(point);
    }
    const jewel = makeBoxPart(0.08, 0.06, 0.04, '#06b6d4', { emissive: 0x06b6d4, emissiveIntensity: 0.6 });
    jewel.position.set(0, 0.49, 0.245);
    headPivot.add(band, jewel);
  } else if (cfg.accessory === 'headband') {
    const band = makeBoxPart(0.48, 0.08, 0.48, accentColor);
    band.position.set(0, 0.34, 0);
    headPivot.add(band);
  } else if (cfg.accessory === 'scarf') {
    const scarf = makeBoxPart(0.52, 0.11, 0.34, accentColor);
    scarf.position.set(0, 1.38, 0.01);
    const tail = makeBoxPart(0.14, 0.26, 0.06, accentColor);
    tail.position.set(0.12, 1.24, 0.16);
    torsoGroup.add(scarf, tail);
  } else if (cfg.accessory === 'backpack') {
    const pack = makeBoxPart(0.38, 0.46, 0.2, '#8b5a2b');
    pack.position.set(0, 1.07, -0.22);
    const flap = makeBoxPart(0.4, 0.12, 0.22, '#a16207');
    flap.position.set(0, 1.26, -0.22);
    const buckle = makeBoxPart(0.08, 0.08, 0.04, '#facc15');
    buckle.position.set(0, 1.18, -0.33);
    torsoGroup.add(pack, flap, buckle);
  }

  let nameplate: THREE.Sprite | null = null;
  root.add(leftLegPivot, rightLegPivot, torsoGroup, leftArmPivot, rightArmPivot, headPivot);
  if (name) {
    nameplate = createNameplateSprite(name);
    root.add(nameplate);
  }

  root.userData = {
    leftLeg: leftLegPivot,
    rightLeg: rightLegPivot,
    leftArm: leftArmPivot,
    rightArm: rightArmPivot,
    rightHandAnchor,
    head: headPivot,
    torso: torsoGroup,
    belt,
    eyes: [eyeL, eyeR],
    nameplate,
    heldItemKey: null as string | null,
  };
  return root;
}

function createTexturedBlockMesh(blockId: BlockId, fallbackColor: string): THREE.Mesh {
  const bDef = BLOCKS[blockId];
  const geo = new THREE.BoxGeometry(0.19, 0.19, 0.19);
  if (typeof document !== 'undefined' && bDef) {
    const atlas = getBlockAtlas().texture;
    const uvAttr = geo.getAttribute('uv') as THREE.BufferAttribute;
    // BoxGeometry face order: +X(0), -X(1), +Y(2), -Y(3), +Z(4), -Z(5); 4 verts per face
    const faceTiles = [bDef.uvSide, bDef.uvSide, bDef.uvTop, bDef.uvBottom, bDef.uvSide, bDef.uvSide];
    const pad = 0.002;
    for (let f = 0; f < 6; f++) {
      const tile = faceTiles[f];
      const col = tile % ATLAS_GRID;
      const row = Math.floor(tile / ATLAS_GRID);
      const u0 = col / ATLAS_GRID + pad;
      const u1 = (col + 1) / ATLAS_GRID - pad;
      const v1 = 1 - row / ATLAS_GRID - pad;
      const v0 = 1 - (row + 1) / ATLAS_GRID + pad;
      for (let v = 0; v < 4; v++) {
        const idx = f * 4 + v;
        const oldU = uvAttr.getX(idx);
        const oldV = uvAttr.getY(idx);
        uvAttr.setXY(idx, oldU < 0.5 ? u0 : u1, oldV < 0.5 ? v0 : v1);
      }
    }
    uvAttr.needsUpdate = true;
    const isGlass = blockId === BlockId.GLASS;
    const mat = new THREE.MeshStandardMaterial({
      map: atlas,
      roughness: isGlass ? 0.16 : 0.78,
      metalness: 0.05,
      transparent: isGlass || Boolean(bDef.transparent),
      alphaTest: bDef.transparent && !isGlass ? 0.35 : 0,
      opacity: isGlass ? 0.85 : 1,
      emissive: bDef.emissive ?? 0x000000,
      emissiveIntensity: bDef.emissive ? 0.42 : 0,
    });
    mat.userData.sharedMap = true;
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
  }
  const mat = new THREE.MeshStandardMaterial({ color: fallbackColor, roughness: 0.72 });
  return new THREE.Mesh(geo, mat);
}

/**
 * Creates a detailed multi-part 3D voxel model for any held item, weapon, tool, food, material, or block.
 * Canonical orientation: handle/bottom near (0, -0.1, 0), head/blade pointing +Y, face toward +Z/-Z.
 */
export function createHeldItemModel3D(itemId: ItemKey, broken = false): THREE.Group {
  const g = new THREE.Group();
  const def = ITEMS3D[itemId];
  if (!def) return g;

  const headColor = broken ? '#64748b' : def.color;
  const tier = def.toolTier ?? 0;
  const isMetal = tier >= 3;
  const isGem = tier >= 5;
  const headOpts = {
    roughness: broken ? 0.8 : isGem ? 0.18 : isMetal ? 0.28 : 0.62,
    metalness: broken ? 0.1 : isGem ? 0.38 : isMetal ? 0.72 : 0.1,
    emissive: !broken && isGem ? new THREE.Color(def.color).getHex() : 0x000000,
    emissiveIntensity: !broken && isGem ? 0.26 : 0,
  };

  if (def.toolKind === 'sword') {
    const pommel = makeBoxPart(0.06, 0.045, 0.055, isGem ? def.color : '#f59e0b', { metalness: 0.6, roughness: 0.3 });
    pommel.position.y = -0.16;
    const grip = makeBoxPart(0.042, 0.13, 0.042, '#6b3e1b', { roughness: 0.8 });
    grip.position.y = -0.08;
    const guard = makeBoxPart(0.18, 0.04, 0.06, isGem ? '#e2e8f0' : '#f59e0b', { metalness: 0.65, roughness: 0.28 });
    guard.position.y = 0.0;
    const blade = makeBoxPart(0.072, 0.32, 0.032, headColor, headOpts);
    blade.position.y = 0.18;
    const fuller = makeBoxPart(0.026, 0.26, 0.038, broken ? '#475569' : def.accent, {
      roughness: 0.22,
      metalness: 0.5,
      emissive: !broken && isGem ? 0x38bdf8 : 0x000000,
      emissiveIntensity: !broken && isGem ? 0.35 : 0,
    });
    fuller.position.y = 0.17;
    const tip = makeBoxPart(0.044, 0.07, 0.026, headColor, headOpts);
    tip.position.y = 0.36;
    g.add(pommel, grip, guard, blade, fuller, tip);
    return g;
  }

  if (def.toolKind === 'pickaxe') {
    const shaft = makeBoxPart(0.044, 0.36, 0.044, '#78350f', { roughness: 0.78 });
    shaft.position.y = 0.0;
    const collar = makeBoxPart(0.07, 0.06, 0.065, '#475569', { metalness: 0.5, roughness: 0.4 });
    collar.position.y = 0.17;
    const centerBar = makeBoxPart(0.14, 0.065, 0.056, headColor, headOpts);
    centerBar.position.y = 0.18;
    const leftPick = makeBoxPart(0.12, 0.05, 0.048, headColor, headOpts);
    leftPick.position.set(-0.11, 0.155, 0);
    leftPick.rotation.z = 0.38;
    const rightPick = makeBoxPart(0.12, 0.05, 0.048, headColor, headOpts);
    rightPick.position.set(0.11, 0.155, 0);
    rightPick.rotation.z = -0.38;
    g.add(shaft, collar, centerBar, leftPick, rightPick);
    return g;
  }

  if (def.toolKind === 'axe') {
    const shaft = makeBoxPart(0.046, 0.36, 0.046, '#78350f', { roughness: 0.78 });
    shaft.position.y = 0.0;
    const poll = makeBoxPart(0.09, 0.075, 0.058, headColor, headOpts);
    poll.position.set(0.01, 0.15, 0);
    const bladeMain = makeBoxPart(0.12, 0.15, 0.046, headColor, headOpts);
    bladeMain.position.set(-0.075, 0.135, 0);
    const edgeLip = makeBoxPart(0.035, 0.165, 0.03, broken ? '#475569' : def.accent, headOpts);
    edgeLip.position.set(-0.14, 0.135, 0);
    g.add(shaft, poll, bladeMain, edgeLip);
    return g;
  }

  if (def.toolKind === 'shovel') {
    const shaft = makeBoxPart(0.042, 0.33, 0.042, '#78350f', { roughness: 0.78 });
    shaft.position.y = -0.02;
    const collar = makeBoxPart(0.065, 0.055, 0.055, '#64748b', { metalness: 0.55 });
    collar.position.y = 0.14;
    const spade = makeBoxPart(0.13, 0.14, 0.032, headColor, headOpts);
    spade.position.y = 0.22;
    const spadeTip = makeBoxPart(0.08, 0.05, 0.028, headColor, headOpts);
    spadeTip.position.y = 0.305;
    g.add(shaft, collar, spade, spadeTip);
    return g;
  }

  if (def.toolKind === 'hoe') {
    const shaft = makeBoxPart(0.042, 0.35, 0.042, '#78350f', { roughness: 0.78 });
    shaft.position.y = 0.0;
    const headBase = makeBoxPart(0.14, 0.055, 0.05, headColor, headOpts);
    headBase.position.set(-0.045, 0.17, 0);
    const bladeTip = makeBoxPart(0.05, 0.09, 0.044, headColor, headOpts);
    bladeTip.position.set(-0.1, 0.125, 0);
    g.add(shaft, headBase, bladeTip);
    return g;
  }

  if (def.toolKind === 'bow') {
    const grip = makeBoxPart(0.048, 0.14, 0.052, '#6b3e1b', { roughness: 0.75 });
    const upperLimb = makeBoxPart(0.04, 0.23, 0.04, '#9a683a', { roughness: 0.7 });
    upperLimb.position.set(0.02, 0.145, 0);
    upperLimb.rotation.z = -0.3;
    const lowerLimb = makeBoxPart(0.04, 0.23, 0.04, '#9a683a', { roughness: 0.7 });
    lowerLimb.position.set(0.02, -0.145, 0);
    lowerLimb.rotation.z = 0.3;
    const stringMesh = makeBoxPart(0.012, 0.48, 0.012, '#e2e8f0', { roughness: 0.45 });
    stringMesh.position.set(-0.045, 0, 0);
    const loadedArrow = new THREE.Group();
    loadedArrow.name = 'bowLoadedArrow';
    const arrShaft = makeBoxPart(0.022, 0.022, 0.34, '#cbd5e1', { roughness: 0.5 });
    const arrHead = makeBoxPart(0.045, 0.045, 0.06, '#e2e8f0', { metalness: 0.65, roughness: 0.3 });
    arrHead.position.z = -0.18;
    const arrFletch = makeBoxPart(0.05, 0.05, 0.06, '#ef4444', { roughness: 0.65 });
    arrFletch.position.z = 0.16;
    loadedArrow.add(arrShaft, arrHead, arrFletch);
    loadedArrow.position.set(-0.01, 0, -0.04);
    g.add(grip, upperLimb, lowerLimb, stringMesh, loadedArrow);
    return g;
  }

  if (def.toolKind === 'fishing_rod') {
    const handle = makeBoxPart(0.048, 0.15, 0.048, '#6b3e1b', { roughness: 0.75 });
    handle.position.y = -0.05;
    const reel = makeBoxPart(0.06, 0.065, 0.065, '#f59e0b', { metalness: 0.65, roughness: 0.3 });
    reel.position.set(0, 0.01, -0.035);
    const pole = makeBoxPart(0.026, 0.34, 0.026, '#b47d49', { roughness: 0.68 });
    pole.position.set(0, 0.18, -0.06);
    pole.rotation.x = 0.35;
    const line = makeBoxPart(0.008, 0.22, 0.008, '#e2e8f0', { roughness: 0.4 });
    line.position.set(0, 0.18, -0.18);
    const bobber = makeBoxPart(0.045, 0.06, 0.045, '#ef4444', { roughness: 0.35 });
    bobber.position.set(0, 0.07, -0.18);
    const bobberWhite = makeBoxPart(0.047, 0.025, 0.047, '#f8fafc', { roughness: 0.35 });
    bobberWhite.position.set(0, 0.055, -0.18);
    g.add(handle, reel, pole, line, bobber, bobberWhite);
    return g;
  }

  if (def.toolKind === 'bucket' || itemId === 'milk_bucket' || itemId === 'empty_bucket' || itemId === 'lava_bucket') {
    const base = makeBoxPart(0.14, 0.03, 0.14, '#94a3b8', { metalness: 0.7, roughness: 0.32 });
    base.position.y = -0.06;
    const rimFront = makeBoxPart(0.16, 0.14, 0.025, '#cbd5e1', { metalness: 0.7, roughness: 0.3 });
    rimFront.position.set(0, 0.02, 0.068);
    const rimBack = makeBoxPart(0.16, 0.14, 0.025, '#cbd5e1', { metalness: 0.7, roughness: 0.3 });
    rimBack.position.set(0, 0.02, -0.068);
    const rimL = makeBoxPart(0.025, 0.14, 0.12, '#94a3b8', { metalness: 0.7, roughness: 0.3 });
    rimL.position.set(-0.068, 0.02, 0);
    const rimR = makeBoxPart(0.025, 0.14, 0.12, '#94a3b8', { metalness: 0.7, roughness: 0.3 });
    rimR.position.set(0.068, 0.02, 0);
    const bail = makeBoxPart(0.17, 0.02, 0.02, '#64748b', { metalness: 0.75 });
    bail.position.y = 0.12;
    g.add(base, rimFront, rimBack, rimL, rimR, bail);
    if (itemId !== 'empty_bucket') {
      const isLava = itemId === 'lava_bucket';
      const isMilk = itemId === 'milk_bucket';
      const liquid = makeBoxPart(
        0.115,
        0.10,
        0.115,
        isLava ? '#f97316' : isMilk ? '#f8fafc' : '#38bdf8',
        {
          roughness: isLava ? 0.35 : 0.18,
          emissive: isLava ? 0xff4500 : itemId === 'water_bucket' ? 0x0284c7 : 0x000000,
          emissiveIntensity: isLava ? 0.85 : isMilk ? 0 : 0.25,
        }
      );
      liquid.position.y = 0.03;
      g.add(liquid);
    }
    return g;
  }

  if (def.toolKind === 'shears' || itemId === 'shears') {
    const gripL = makeBoxPart(0.055, 0.10, 0.03, '#dc2626', { roughness: 0.65 });
    gripL.position.set(-0.045, -0.08, 0);
    const gripR = makeBoxPart(0.055, 0.10, 0.03, '#dc2626', { roughness: 0.65 });
    gripR.position.set(0.045, -0.08, 0);
    const pivot = makeBoxPart(0.06, 0.04, 0.04, '#64748b', { metalness: 0.8, roughness: 0.25 });
    const bladeL = makeBoxPart(0.045, 0.20, 0.024, '#e2e8f0', { metalness: 0.82, roughness: 0.22 });
    bladeL.position.set(-0.035, 0.09, 0.008);
    bladeL.rotation.z = 0.18;
    const bladeR = makeBoxPart(0.045, 0.20, 0.024, '#cbd5e1', { metalness: 0.82, roughness: 0.22 });
    bladeR.position.set(0.035, 0.09, -0.008);
    bladeR.rotation.z = -0.18;
    g.add(gripL, gripR, pivot, bladeL, bladeR);
    return g;
  }

  if (def.toolKind === 'shield' || itemId === 'shield') {
    const board = makeBoxPart(0.24, 0.34, 0.04, broken ? '#64748b' : '#8b5a2b', { roughness: 0.72 });
    const rimTop = makeBoxPart(0.26, 0.03, 0.05, '#94a3b8', { metalness: 0.7, roughness: 0.3 });
    rimTop.position.y = 0.165;
    const rimBot = makeBoxPart(0.26, 0.03, 0.05, '#94a3b8', { metalness: 0.7, roughness: 0.3 });
    rimBot.position.y = -0.165;
    const boss = makeBoxPart(0.09, 0.09, 0.065, '#cbd5e1', { metalness: 0.8, roughness: 0.25 });
    boss.position.z = 0.015;
    g.add(board, rimTop, rimBot, boss);
    return g;
  }

  if (itemId === 'arrow') {
    const shaft = makeBoxPart(0.028, 0.34, 0.028, '#9a683a', { roughness: 0.7 });
    const tip = makeBoxPart(0.065, 0.08, 0.038, '#cbd5e1', { metalness: 0.7, roughness: 0.25 });
    tip.position.y = 0.19;
    const fletch = makeBoxPart(0.08, 0.08, 0.024, '#f8fafc', { roughness: 0.65 });
    fletch.position.y = -0.15;
    g.add(shaft, tip, fletch);
    return g;
  }

  if (itemId === 'torch') {
    const stick = makeBoxPart(0.055, 0.26, 0.055, '#78350f', { roughness: 0.8 });
    stick.position.y = -0.02;
    const collar = makeBoxPart(0.072, 0.04, 0.072, '#1f2937', { roughness: 0.7 });
    collar.position.y = 0.11;
    const flame = makeBoxPart(0.078, 0.085, 0.078, '#fbbf24', {
      emissive: 0xff9800,
      emissiveIntensity: 1.15,
      roughness: 0.25,
    });
    flame.position.y = 0.16;
    const flameCore = makeBoxPart(0.045, 0.05, 0.045, '#fef08a', {
      emissive: 0xfef08a,
      emissiveIntensity: 1.4,
    });
    flameCore.position.y = 0.2;
    g.add(stick, collar, flame, flameCore);
    return g;
  }

  if (itemId === 'minecart') {
    const cartMini = createMinecartModel();
    cartMini.scale.setScalar(0.24);
    g.add(cartMini);
    return g;
  }

  // Foods
  if (itemId === 'bread') {
    const loaf = makeBoxPart(0.15, 0.11, 0.22, '#d97706', { roughness: 0.78 });
    const crustTop = makeBoxPart(0.12, 0.04, 0.19, '#f59e0b', { roughness: 0.7 });
    crustTop.position.y = 0.06;
    const stripe1 = makeBoxPart(0.13, 0.02, 0.03, '#fde68a', { roughness: 0.65 });
    stripe1.position.set(0, 0.08, -0.04);
    const stripe2 = makeBoxPart(0.13, 0.02, 0.03, '#fde68a', { roughness: 0.65 });
    stripe2.position.set(0, 0.08, 0.04);
    g.add(loaf, crustTop, stripe1, stripe2);
    return g;
  }
  if (itemId === 'apple') {
    const body = makeBoxPart(0.14, 0.13, 0.14, '#ef4444', { roughness: 0.42 });
    const stem = makeBoxPart(0.025, 0.05, 0.025, '#78350f', { roughness: 0.8 });
    stem.position.y = 0.085;
    const leaf = makeBoxPart(0.06, 0.02, 0.04, '#4ade80', { roughness: 0.6 });
    leaf.position.set(0.03, 0.095, 0);
    g.add(body, stem, leaf);
    return g;
  }
  if (itemId === 'carrot') {
    const rootTop = makeBoxPart(0.08, 0.12, 0.08, '#f97316', { roughness: 0.58 });
    rootTop.position.y = 0.02;
    const rootTip = makeBoxPart(0.05, 0.1, 0.05, '#ea580c', { roughness: 0.62 });
    rootTip.position.y = -0.07;
    const leaves = makeBoxPart(0.1, 0.08, 0.08, '#22c55e', { roughness: 0.7 });
    leaves.position.y = 0.11;
    g.add(rootTop, rootTip, leaves);
    return g;
  }
  if (itemId === 'raw_beef' || itemId === 'cooked_beef') {
    const meat = makeBoxPart(0.17, 0.07, 0.14, itemId === 'cooked_beef' ? '#78350f' : '#b91c1c', { roughness: 0.6 });
    const marble = makeBoxPart(0.09, 0.074, 0.05, itemId === 'cooked_beef' ? '#d97706' : '#fca5a5', { roughness: 0.55 });
    marble.position.set(0.02, 0, 0.02);
    const bone = makeBoxPart(0.04, 0.074, 0.05, '#fef3c7', { roughness: 0.65 });
    bone.position.set(-0.07, 0, -0.03);
    g.add(meat, marble, bone);
    return g;
  }
  if (itemId === 'raw_fish' || itemId === 'cooked_fish') {
    const cMain = itemId === 'cooked_fish' ? '#d97706' : '#60a5fa';
    const cFin = itemId === 'cooked_fish' ? '#fde68a' : '#bae6fd';
    const body = makeBoxPart(0.07, 0.1, 0.18, cMain, { roughness: 0.48 });
    const tail = makeBoxPart(0.03, 0.11, 0.07, cFin, { roughness: 0.55 });
    tail.position.z = -0.11;
    const fin = makeBoxPart(0.03, 0.045, 0.07, cFin, { roughness: 0.55 });
    fin.position.y = 0.065;
    g.add(body, tail, fin);
    return g;
  }
  if (itemId === 'moonberry') {
    const sprig = makeBoxPart(0.1, 0.06, 0.1, '#16a34a', { roughness: 0.7 });
    sprig.position.y = 0.04;
    const b1 = makeBoxPart(0.075, 0.075, 0.075, '#38bdf8', { emissive: 0x38bdf8, emissiveIntensity: 0.55 });
    b1.position.set(-0.03, -0.01, 0.02);
    const b2 = makeBoxPart(0.065, 0.065, 0.065, '#c084fc', { emissive: 0xa855f7, emissiveIntensity: 0.45 });
    b2.position.set(0.04, -0.02, -0.02);
    g.add(sprig, b1, b2);
    return g;
  }
  if (itemId === 'egg') {
    const base = makeBoxPart(0.11, 0.12, 0.11, '#fef3c7', { roughness: 0.5 });
    const top = makeBoxPart(0.08, 0.05, 0.08, '#fefce8', { roughness: 0.5 });
    top.position.y = 0.075;
    g.add(base, top);
    return g;
  }

  // Gems, Ingots, Materials
  if (
    itemId === 'diamond' ||
    itemId === 'crystal_shard' ||
    itemId === 'emerald' ||
    itemId === 'lapis' ||
    itemId === 'redstone'
  ) {
    const col = def.color;
    const core = makeBoxPart(0.11, 0.16, 0.11, col, {
      roughness: 0.18,
      metalness: 0.32,
      emissive: new THREE.Color(col).getHex(),
      emissiveIntensity: itemId === 'redstone' || itemId === 'crystal_shard' ? 0.48 : 0.3,
    });
    core.rotation.y = Math.PI / 4;
    const shard = makeBoxPart(0.06, 0.11, 0.06, def.accent, {
      roughness: 0.16,
      emissive: new THREE.Color(col).getHex(),
      emissiveIntensity: 0.4,
    });
    shard.position.set(0.05, -0.02, 0.04);
    shard.rotation.z = -0.35;
    g.add(core, shard);
    return g;
  }
  if (
    itemId === 'iron_ingot' ||
    itemId === 'gold_ingot' ||
    itemId === 'copper_ingot' ||
    itemId === 'tin_ingot' ||
    itemId === 'bronze_ingot'
  ) {
    const base = makeBoxPart(0.18, 0.065, 0.10, def.color, { metalness: 0.78, roughness: 0.26 });
    const top = makeBoxPart(0.14, 0.04, 0.075, def.accent, { metalness: 0.8, roughness: 0.22 });
    top.position.y = 0.048;
    g.add(base, top);
    return g;
  }
  if (itemId === 'stick') {
    const rod = makeBoxPart(0.042, 0.32, 0.042, '#8b5a2b', { roughness: 0.8 });
    g.add(rod);
    return g;
  }
  if (itemId === 'bone') {
    const shaft = makeBoxPart(0.04, 0.24, 0.04, '#f1f5f9', { roughness: 0.55 });
    const endA = makeBoxPart(0.085, 0.045, 0.065, '#e2e8f0', { roughness: 0.55 });
    endA.position.y = 0.12;
    const endB = makeBoxPart(0.085, 0.045, 0.065, '#e2e8f0', { roughness: 0.55 });
    endB.position.y = -0.12;
    g.add(shaft, endA, endB);
    return g;
  }
  if (
    itemId === 'coal' ||
    itemId === 'flint' ||
    itemId === 'raw_iron' ||
    itemId === 'raw_gold' ||
    itemId === 'raw_copper' ||
    itemId === 'raw_tin'
  ) {
    const c1 = makeBoxPart(0.12, 0.11, 0.11, def.color, {
      roughness: 0.65,
      metalness: itemId.startsWith('raw_') ? 0.35 : 0.08,
    });
    const c2 = makeBoxPart(0.08, 0.08, 0.09, def.accent, {
      roughness: 0.55,
      metalness: itemId.startsWith('raw_') ? 0.45 : 0.1,
    });
    c2.position.set(0.04, 0.04, 0.03);
    g.add(c1, c2);
    return g;
  }
  if (itemId === 'wheat' || itemId === 'fodder') {
    const bundle = makeBoxPart(0.12, 0.22, 0.12, def.color, { roughness: 0.85 });
    const tie = makeBoxPart(0.135, 0.035, 0.135, '#92400e', { roughness: 0.8 });
    g.add(bundle, tie);
    return g;
  }
  if (itemId === 'wool') {
    const puff = makeBoxPart(0.20, 0.18, 0.20, '#f8fafc', { roughness: 0.92 });
    const tuft = makeBoxPart(0.16, 0.08, 0.16, '#e2e8f0', { roughness: 0.94 });
    tuft.position.y = 0.10;
    g.add(puff, tuft);
    return g;
  }
  if (itemId === 'gunpowder' || itemId === 'clay_ball') {
    const d1 = makeBoxPart(0.13, 0.10, 0.13, def.color, { roughness: 0.86 });
    const d2 = makeBoxPart(0.08, 0.07, 0.08, def.accent, { roughness: 0.82 });
    d2.position.set(0.03, 0.05, 0.02);
    g.add(d1, d2);
    return g;
  }
  if (itemId === 'ender_pearl') {
    const shell = makeBoxPart(0.15, 0.15, 0.15, '#0f766e', {
      roughness: 0.2,
      metalness: 0.25,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.55,
    });
    const pupil = makeBoxPart(0.08, 0.08, 0.16, '#5eead4', {
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.85,
    });
    g.add(shell, pupil);
    return g;
  }
  if (itemId === 'slimeball') {
    const gel = makeBoxPart(0.15, 0.14, 0.15, '#84cc16', {
      roughness: 0.25,
      transparent: true,
      opacity: 0.86,
      emissive: 0x65a30d,
      emissiveIntensity: 0.2,
    });
    const core = makeBoxPart(0.08, 0.08, 0.08, '#4d7c0f', { roughness: 0.4 });
    g.add(gel, core);
    return g;
  }

  // Armor held preview
  if (def.armorSlot) {
    if (def.armorSlot === 'helmet') {
      const dome = makeBoxPart(0.18, 0.12, 0.18, def.color, { metalness: 0.45, roughness: 0.35 });
      const visor = makeBoxPart(0.19, 0.04, 0.19, def.accent, { metalness: 0.45, roughness: 0.35 });
      visor.position.y = -0.04;
      g.add(dome, visor);
    } else if (def.armorSlot === 'boots') {
      const b1 = makeBoxPart(0.08, 0.14, 0.11, def.color, { metalness: 0.4, roughness: 0.4 });
      b1.position.x = -0.05;
      const b2 = makeBoxPart(0.08, 0.14, 0.11, def.color, { metalness: 0.4, roughness: 0.4 });
      b2.position.x = 0.05;
      g.add(b1, b2);
    } else {
      const plate = makeBoxPart(0.18, 0.19, 0.1, def.color, { metalness: 0.45, roughness: 0.35 });
      const trim = makeBoxPart(0.08, 0.08, 0.11, def.accent, { metalness: 0.5, roughness: 0.3 });
      g.add(plate, trim);
    }
    return g;
  }

  // Placeable Blocks (textured directly from the chunk block atlas!)
  if (def.placeBlock !== undefined) {
    const blockMesh = createTexturedBlockMesh(def.placeBlock, def.color);
    g.add(blockMesh);
    return g;
  }

  // Fallback crafted pouch/item (seeds, silk, misc)
  const pouch = makeBoxPart(0.14, 0.14, 0.10, def.color, { roughness: 0.72 });
  const crest = makeBoxPart(0.08, 0.06, 0.11, def.accent, { roughness: 0.55 });
  crest.position.y = 0.05;
  g.add(pouch, crest);
  return g;
}

export function createDropVisual3D(itemId: ItemKey): THREE.Object3D {
  const def = ITEMS3D[itemId];
  if (def?.placeBlock !== undefined) {
    const mesh = createTexturedBlockMesh(def.placeBlock, def.color);
    mesh.scale.setScalar(1.45);
    return mesh;
  }
  const model = createHeldItemModel3D(itemId, false);
  model.scale.setScalar(1.18);
  return model;
}

export function attachAvatarHeldItem(
  avatar: THREE.Group,
  itemId: ItemKey | null,
  broken = false
) {
  const anchor = avatar.userData?.rightHandAnchor as THREE.Group | undefined;
  if (!anchor) return;
  const key = itemId ? `${itemId}:${broken ? '0' : 'ok'}` : 'none';
  if (avatar.userData.heldItemKey === key) return;
  avatar.userData.heldItemKey = key;

  while (anchor.children.length > 0) {
    const child = anchor.children.pop()!;
    disposeObject3D(child);
  }
  if (!itemId) return;

  const model = createHeldItemModel3D(itemId, broken);
  const def = ITEMS3D[itemId];
  if (def?.toolKind && def.toolKind !== 'bucket' && def.toolKind !== 'bow') {
    model.rotation.set(Math.PI * 0.42, 0, 0.08);
    model.position.set(0, -0.01, 0.12);
    model.scale.setScalar(1.05);
  } else if (def?.toolKind === 'bow') {
    model.rotation.set(0.1, Math.PI * 0.5, 0);
    model.position.set(0, 0.02, 0.12);
    model.scale.setScalar(1.05);
  } else {
    model.rotation.set(0.25, 0.35, 0);
    model.position.set(0, -0.02, 0.10);
    model.scale.setScalar(0.95);
  }
  anchor.add(model);
}

export function createMinecartModel(): THREE.Group {
  const root = new THREE.Group();

  // Base floor + recessed interior
  const floor = makeBoxPart(0.92, 0.1, 1.15, '#475569', { metalness: 0.65, roughness: 0.4 });
  floor.position.y = 0.18;

  const frontWall = makeBoxPart(0.92, 0.48, 0.1, '#64748b', { metalness: 0.65, roughness: 0.4 });
  frontWall.position.set(0, 0.44, 0.52);

  const backWall = makeBoxPart(0.92, 0.48, 0.1, '#64748b', { metalness: 0.65, roughness: 0.4 });
  backWall.position.set(0, 0.44, -0.52);

  const leftWall = makeBoxPart(0.1, 0.48, 0.96, '#7c8899', { metalness: 0.65, roughness: 0.4 });
  leftWall.position.set(-0.41, 0.44, 0);

  const rightWall = makeBoxPart(0.1, 0.48, 0.96, '#7c8899', { metalness: 0.65, roughness: 0.4 });
  rightWall.position.set(0.41, 0.44, 0);

  // Brass rim + headlamp
  const lamp = makeBoxPart(0.16, 0.14, 0.08, '#fde047', {
    emissive: 0xfbbf24,
    emissiveIntensity: 0.9,
  });
  lamp.position.set(0, 0.48, 0.58);

  // 4 Steel Wheels
  const wheels: THREE.Mesh[] = [];
  const wheelCoords: [number, number][] = [
    [-0.36, 0.34],
    [0.36, 0.34],
    [-0.36, -0.34],
    [0.36, -0.34],
  ];
  for (const [wx, wz] of wheelCoords) {
    const w = makeBoxPart(0.12, 0.22, 0.22, '#1e293b', { metalness: 0.8, roughness: 0.3 });
    w.position.set(wx, 0.11, wz);
    wheels.push(w);
  }

  root.add(floor, frontWall, backWall, leftWall, rightWall, lamp, ...wheels);
  root.userData = { wheels };
  return root;
}

export function createCreatureModel(kind: CreatureKind): THREE.Group {
  const root = new THREE.Group();

  if (kind === 'cow') {
    const body = makeBoxPart(0.68, 0.58, 1.05, '#f8fafc');
    body.position.set(0, 0.68, 0);
    const patch = makeBoxPart(0.7, 0.34, 0.42, '#451a03');
    patch.position.set(0, 0.72, -0.1);
    const head = makeBoxPart(0.44, 0.42, 0.42, '#451a03');
    head.position.set(0, 0.92, 0.64);
    const snout = makeBoxPart(0.32, 0.18, 0.14, '#fda4af');
    snout.position.set(0, 0.8, 0.86);
    const hornL = makeBoxPart(0.08, 0.16, 0.08, '#fde68a');
    hornL.position.set(-0.22, 1.15, 0.62);
    const hornR = makeBoxPart(0.08, 0.16, 0.08, '#fde68a');
    hornR.position.set(0.22, 1.15, 0.62);

    const legs: THREE.Mesh[] = [];
    for (const [lx, lz] of [[-0.22, 0.36], [0.22, 0.36], [-0.22, -0.36], [0.22, -0.36]]) {
      const leg = makeBoxPart(0.18, 0.42, 0.18, '#292524');
      leg.position.set(lx, 0.21, lz);
      legs.push(leg);
    }
    root.add(body, patch, head, snout, hornL, hornR, ...legs);
    root.userData = { legs, head };
  } else if (kind === 'sheep') {
    const wool = makeBoxPart(0.62, 0.54, 0.86, '#f1f5f9');
    wool.position.set(0, 0.62, 0);
    const head = makeBoxPart(0.34, 0.34, 0.36, '#334155');
    head.position.set(0, 0.78, 0.52);
    const crown = makeBoxPart(0.32, 0.12, 0.3, '#f8fafc');
    crown.position.set(0, 0.96, 0.5);
    const legs: THREE.Mesh[] = [];
    for (const [lx, lz] of [[-0.18, 0.28], [0.18, 0.28], [-0.18, -0.28], [0.18, -0.28]]) {
      const leg = makeBoxPart(0.14, 0.36, 0.14, '#475569');
      leg.position.set(lx, 0.18, lz);
      legs.push(leg);
    }
    root.add(wool, head, crown, ...legs);
    root.userData = { legs, head };
  } else if (kind === 'pig') {
    const body = makeBoxPart(0.56, 0.46, 0.82, '#f9a8d4');
    body.position.set(0, 0.52, 0);
    const head = makeBoxPart(0.4, 0.38, 0.38, '#fbcfe8');
    head.position.set(0, 0.64, 0.48);
    const snout = makeBoxPart(0.22, 0.16, 0.1, '#f472b6');
    snout.position.set(0, 0.58, 0.7);
    const legs: THREE.Mesh[] = [];
    for (const [lx, lz] of [[-0.18, 0.26], [0.18, 0.26], [-0.18, -0.26], [0.18, -0.26]]) {
      const leg = makeBoxPart(0.14, 0.3, 0.14, '#f472b6');
      leg.position.set(lx, 0.15, lz);
      legs.push(leg);
    }
    root.add(body, head, snout, ...legs);
    root.userData = { legs, head };
  } else if (kind === 'chicken') {
    const body = makeBoxPart(0.34, 0.3, 0.44, '#ffffff');
    body.position.set(0, 0.36, 0);
    const head = makeBoxPart(0.22, 0.24, 0.22, '#ffffff');
    head.position.set(0, 0.56, 0.2);
    const beak = makeBoxPart(0.1, 0.08, 0.12, '#f59e0b');
    beak.position.set(0, 0.54, 0.34);
    const comb = makeBoxPart(0.08, 0.1, 0.14, '#ef4444');
    comb.position.set(0, 0.7, 0.2);
    const wingL = makeBoxPart(0.06, 0.18, 0.28, '#e2e8f0');
    wingL.position.set(-0.2, 0.38, 0);
    const wingR = makeBoxPart(0.06, 0.18, 0.28, '#e2e8f0');
    wingR.position.set(0.2, 0.38, 0);
    const legL = makeBoxPart(0.06, 0.22, 0.06, '#f59e0b');
    legL.position.set(-0.08, 0.11, 0);
    const legR = makeBoxPart(0.06, 0.22, 0.06, '#f59e0b');
    legR.position.set(0.08, 0.11, 0);
    root.add(body, head, beak, comb, wingL, wingR, legL, legR);
    root.userData = { legs: [legL, legR], wings: [wingL, wingR], head };
  } else if (kind === 'fish') {
    const body = makeBoxPart(0.22, 0.24, 0.46, '#38bdf8');
    body.position.set(0, 0.22, 0);
    const tail = makeBoxPart(0.06, 0.22, 0.18, '#0284c7');
    tail.position.set(0, 0.22, -0.3);
    const fin = makeBoxPart(0.06, 0.12, 0.18, '#f59e0b');
    fin.position.set(0, 0.38, 0);
    root.add(body, tail, fin);
    root.userData = { tail };
  } else if (kind === 'stalker') {
    const torso = makeBoxPart(0.5, 0.78, 0.3, '#1e1b4b');
    torso.position.set(0, 1.08, 0);
    const head = makeBoxPart(0.42, 0.42, 0.42, '#312e81');
    head.position.set(0, 1.68, 0);
    const eyeL = makeBoxPart(0.08, 0.06, 0.05, '#f43f5e', { emissive: 0xf43f5e, emissiveIntensity: 1.5 });
    eyeL.position.set(-0.1, 1.7, 0.21);
    const eyeR = makeBoxPart(0.08, 0.06, 0.05, '#f43f5e', { emissive: 0xf43f5e, emissiveIntensity: 1.5 });
    eyeR.position.set(0.1, 1.7, 0.21);
    const armL = makeBoxPart(0.16, 0.68, 0.16, '#312e81');
    armL.position.set(-0.36, 1.1, 0.18);
    const armR = makeBoxPart(0.16, 0.68, 0.16, '#312e81');
    armR.position.set(0.36, 1.1, 0.18);
    const legL = makeBoxPart(0.18, 0.7, 0.2, '#0f172a');
    legL.position.set(-0.14, 0.35, 0);
    const legR = makeBoxPart(0.18, 0.7, 0.2, '#0f172a');
    legR.position.set(0.14, 0.35, 0);
    root.add(torso, head, eyeL, eyeR, armL, armR, legL, legR);
    root.userData = { legs: [legL, legR], arms: [armL, armR], head };
  } else if (kind === 'golem') {
    const torso = makeBoxPart(0.84, 0.88, 0.56, '#475569');
    torso.position.set(0, 1.15, 0);
    const core = makeBoxPart(0.28, 0.28, 0.6, '#22d3ee', { emissive: 0x22d3ee, emissiveIntensity: 1.2 });
    core.position.set(0, 1.15, 0);
    const head = makeBoxPart(0.46, 0.42, 0.46, '#334155');
    head.position.set(0, 1.8, 0.05);
    const armL = makeBoxPart(0.26, 0.86, 0.26, '#64748b');
    armL.position.set(-0.58, 1.05, 0);
    const armR = makeBoxPart(0.26, 0.86, 0.26, '#64748b');
    armR.position.set(0.58, 1.05, 0);
    const legL = makeBoxPart(0.28, 0.7, 0.3, '#334155');
    legL.position.set(-0.24, 0.35, 0);
    const legR = makeBoxPart(0.28, 0.7, 0.3, '#334155');
    legR.position.set(0.24, 0.35, 0);
    root.add(torso, core, head, armL, armR, legL, legR);
    root.userData = { legs: [legL, legR], arms: [armL, armR], head };
  } else if (kind === 'zombie') {
    const torso = makeBoxPart(0.48, 0.72, 0.26, '#15803d');
    torso.position.set(0, 1.05, 0);
    const head = makeBoxPart(0.42, 0.42, 0.42, '#4ade80');
    head.position.set(0, 1.62, 0);
    const eyeL = makeBoxPart(0.08, 0.06, 0.04, '#0f172a');
    eyeL.position.set(-0.1, 1.64, 0.21);
    const eyeR = makeBoxPart(0.08, 0.06, 0.04, '#0f172a');
    eyeR.position.set(0.1, 1.64, 0.21);
    const armL = makeBoxPart(0.16, 0.62, 0.16, '#22c55e');
    armL.position.set(-0.34, 1.24, 0.28);
    armL.rotation.x = -1.2;
    const armR = makeBoxPart(0.16, 0.62, 0.16, '#22c55e');
    armR.position.set(0.34, 1.24, 0.28);
    armR.rotation.x = -1.2;
    const legL = makeBoxPart(0.18, 0.7, 0.2, '#1e3a8a');
    legL.position.set(-0.12, 0.35, 0);
    const legR = makeBoxPart(0.18, 0.7, 0.2, '#1e3a8a');
    legR.position.set(0.12, 0.35, 0);
    root.add(torso, head, eyeL, eyeR, armL, armR, legL, legR);
    root.userData = { legs: [legL, legR], arms: [armL, armR], head };
  } else if (kind === 'skeleton') {
    const torso = makeBoxPart(0.4, 0.7, 0.22, '#e2e8f0');
    torso.position.set(0, 1.05, 0);
    const head = makeBoxPart(0.4, 0.4, 0.4, '#f8fafc');
    head.position.set(0, 1.62, 0);
    const eyeL = makeBoxPart(0.08, 0.08, 0.04, '#0f172a');
    eyeL.position.set(-0.1, 1.64, 0.21);
    const eyeR = makeBoxPart(0.08, 0.08, 0.04, '#0f172a');
    eyeR.position.set(0.1, 1.64, 0.21);
    const armL = makeBoxPart(0.12, 0.62, 0.12, '#cbd5e1');
    armL.position.set(-0.28, 1.22, 0.18);
    armL.rotation.x = -1.0;
    const armR = makeBoxPart(0.12, 0.62, 0.12, '#cbd5e1');
    armR.position.set(0.28, 1.22, 0.18);
    armR.rotation.x = -1.0;
    const bow = makeBoxPart(0.08, 0.48, 0.08, '#78350f');
    bow.position.set(0.28, 1.18, 0.48);
    const legL = makeBoxPart(0.12, 0.7, 0.12, '#cbd5e1');
    legL.position.set(-0.12, 0.35, 0);
    const legR = makeBoxPart(0.12, 0.7, 0.12, '#cbd5e1');
    legR.position.set(0.12, 0.35, 0);
    root.add(torso, head, eyeL, eyeR, armL, armR, bow, legL, legR);
    root.userData = { legs: [legL, legR], arms: [armL, armR], head };
  } else if (kind === 'spider') {
    const body = makeBoxPart(0.62, 0.34, 0.74, '#1e1b2e');
    body.position.set(0, 0.42, 0);
    const head = makeBoxPart(0.42, 0.32, 0.36, '#27233a');
    head.position.set(0, 0.44, 0.44);
    const eyes = makeBoxPart(0.3, 0.08, 0.04, '#ef4444', { emissive: 0xef4444, emissiveIntensity: 1.4 });
    eyes.position.set(0, 0.48, 0.62);
    const legs: THREE.Mesh[] = [];
    for (const side of [-1, 1]) {
      for (const lz of [-0.28, 0, 0.28]) {
        const leg = makeBoxPart(0.44, 0.1, 0.1, '#111827');
        leg.position.set(side * 0.44, 0.26, lz);
        leg.rotation.z = side * -0.45;
        legs.push(leg);
      }
    }
    root.add(body, head, eyes, ...legs);
    root.userData = { legs, head };
  } else if (kind === 'creeper') {
    const body = makeBoxPart(0.46, 0.88, 0.34, '#22c55e');
    body.position.set(0, 0.78, 0);
    const head = makeBoxPart(0.48, 0.48, 0.48, '#4ade80');
    head.position.set(0, 1.46, 0);
    const eyeL = makeBoxPart(0.1, 0.1, 0.04, '#052e16');
    eyeL.position.set(-0.12, 1.52, 0.24);
    const eyeR = makeBoxPart(0.1, 0.1, 0.04, '#052e16');
    eyeR.position.set(0.12, 1.52, 0.24);
    const mouth = makeBoxPart(0.2, 0.12, 0.04, '#052e16');
    mouth.position.set(0, 1.36, 0.24);
    const legs: THREE.Mesh[] = [];
    for (const [lx, lz] of [[-0.16, 0.2], [0.16, 0.2], [-0.16, -0.2], [0.16, -0.2]]) {
      const leg = makeBoxPart(0.18, 0.38, 0.18, '#16a34a');
      leg.position.set(lx, 0.19, lz);
      legs.push(leg);
    }
    root.add(body, head, eyeL, eyeR, mouth, ...legs);
    root.userData = { legs, head, body };
  } else if (kind === 'enderman') {
    const torso = makeBoxPart(0.44, 0.78, 0.24, '#0f172a');
    torso.position.set(0, 1.68, 0);
    const head = makeBoxPart(0.42, 0.42, 0.42, '#111827');
    head.position.set(0, 2.28, 0);
    const eyeL = makeBoxPart(0.11, 0.05, 0.04, '#e879f9', { emissive: 0xd946ef, emissiveIntensity: 1.5 });
    eyeL.position.set(-0.11, 2.29, 0.21);
    const eyeR = makeBoxPart(0.11, 0.05, 0.04, '#e879f9', { emissive: 0xd946ef, emissiveIntensity: 1.5 });
    eyeR.position.set(0.11, 2.29, 0.21);
    const armL = makeBoxPart(0.1, 1.25, 0.1, '#090d16');
    armL.position.set(-0.30, 1.4, 0.04);
    const armR = makeBoxPart(0.1, 1.25, 0.1, '#090d16');
    armR.position.set(0.30, 1.4, 0.04);
    const legL = makeBoxPart(0.11, 1.32, 0.11, '#090d16');
    legL.position.set(-0.12, 0.66, 0);
    const legR = makeBoxPart(0.11, 1.32, 0.11, '#090d16');
    legR.position.set(0.12, 0.66, 0);
    root.add(torso, head, eyeL, eyeR, armL, armR, legL, legR);
    root.userData = { legs: [legL, legR], arms: [armL, armR], head };
  } else if (kind === 'slime') {
    const outer = makeBoxPart(0.76, 0.74, 0.76, '#84cc16', {
      transparent: true,
      opacity: 0.76,
      roughness: 0.25,
    });
    outer.position.set(0, 0.37, 0);
    const core = makeBoxPart(0.46, 0.44, 0.46, '#4d7c0f');
    core.position.set(0, 0.36, 0);
    const eyeL = makeBoxPart(0.11, 0.11, 0.06, '#052e16');
    eyeL.position.set(-0.15, 0.44, 0.36);
    const eyeR = makeBoxPart(0.11, 0.11, 0.06, '#052e16');
    eyeR.position.set(0.15, 0.44, 0.36);
    root.add(outer, core, eyeL, eyeR);
    root.userData = { core, outer };
  } else if (kind === 'wolf') {
    const body = makeBoxPart(0.46, 0.42, 0.82, '#cbd5e1');
    body.position.set(0, 0.46, 0);
    const mane = makeBoxPart(0.54, 0.48, 0.32, '#e2e8f0');
    mane.position.set(0, 0.49, 0.24);
    const head = makeBoxPart(0.38, 0.34, 0.38, '#cbd5e1');
    head.position.set(0, 0.62, 0.54);
    const snout = makeBoxPart(0.2, 0.14, 0.16, '#94a3b8');
    snout.position.set(0, 0.55, 0.78);
    const earL = makeBoxPart(0.1, 0.14, 0.06, '#94a3b8');
    earL.position.set(-0.13, 0.84, 0.5);
    const earR = makeBoxPart(0.1, 0.14, 0.06, '#94a3b8');
    earR.position.set(0.13, 0.84, 0.5);
    const collar = makeBoxPart(0.42, 0.09, 0.1, '#ef4444');
    collar.position.set(0, 0.52, 0.42);
    collar.visible = false;
    const tail = makeBoxPart(0.14, 0.14, 0.4, '#e2e8f0');
    tail.position.set(0, 0.54, -0.52);
    tail.rotation.x = 0.45;
    const legs: THREE.Mesh[] = [];
    for (const [lx, lz] of [[-0.14, 0.26], [0.14, 0.26], [-0.14, -0.28], [0.14, -0.28]]) {
      const leg = makeBoxPart(0.12, 0.3, 0.12, '#94a3b8');
      leg.position.set(lx, 0.15, lz);
      legs.push(leg);
    }
    root.add(body, mane, head, snout, earL, earR, collar, tail, ...legs);
    root.userData = { legs, head, tail, collar };
  } else if (kind === 'fox') {
    const body = makeBoxPart(0.4, 0.34, 0.74, '#ea580c');
    body.position.set(0, 0.36, 0);
    const head = makeBoxPart(0.36, 0.3, 0.34, '#f97316');
    head.position.set(0, 0.46, 0.48);
    const snout = makeBoxPart(0.18, 0.12, 0.16, '#fff7ed');
    snout.position.set(0, 0.4, 0.7);
    const earL = makeBoxPart(0.1, 0.14, 0.06, '#431407');
    earL.position.set(-0.12, 0.66, 0.46);
    const earR = makeBoxPart(0.1, 0.14, 0.06, '#431407');
    earR.position.set(0.12, 0.66, 0.46);
    const tail = makeBoxPart(0.2, 0.2, 0.48, '#ea580c');
    tail.position.set(0, 0.38, -0.54);
    const tailTip = makeBoxPart(0.21, 0.21, 0.18, '#f8fafc');
    tailTip.position.set(0, 0.38, -0.74);
    const legs: THREE.Mesh[] = [];
    for (const [lx, lz] of [[-0.12, 0.22], [0.12, 0.22], [-0.12, -0.24], [0.12, -0.24]]) {
      const leg = makeBoxPart(0.1, 0.22, 0.1, '#292524');
      leg.position.set(lx, 0.11, lz);
      legs.push(leg);
    }
    root.add(body, head, snout, earL, earR, tail, tailTip, ...legs);
    root.userData = { legs, head, tail };
  } else {
    // Floating Night Wisp
    const core = makeBoxPart(0.42, 0.42, 0.42, '#a855f7', { emissive: 0xc084fc, emissiveIntensity: 1.4 });
    core.position.set(0, 1.1, 0);
    const orb1 = makeBoxPart(0.14, 0.14, 0.14, '#38bdf8', { emissive: 0x38bdf8, emissiveIntensity: 1.2 });
    orb1.position.set(-0.38, 1.1, 0);
    const orb2 = makeBoxPart(0.14, 0.14, 0.14, '#38bdf8', { emissive: 0x38bdf8, emissiveIntensity: 1.2 });
    orb2.position.set(0.38, 1.1, 0);
    root.add(core, orb1, orb2);
    root.userData = { orbs: [orb1, orb2], core };
  }

  return root;
}

export function createBoneProjectileModel(): THREE.Mesh {
  return makeBoxPart(0.12, 0.12, 0.46, '#f8fafc', { roughness: 0.45 });
}

export function createPlayerArrowModel(): THREE.Group {
  const g = new THREE.Group();
  const shaft = makeBoxPart(0.05, 0.05, 0.62, '#9a683a', { roughness: 0.65 });
  const tip = makeBoxPart(0.08, 0.08, 0.14, '#cbd5e1', { metalness: 0.7, roughness: 0.25 });
  tip.position.z = 0.34;
  const fletch = makeBoxPart(0.12, 0.12, 0.14, '#f8fafc', { roughness: 0.6 });
  fletch.position.z = -0.28;
  g.add(shaft, tip, fletch);
  return g;
}

function paintHealthBarCanvas(
  canvas: HTMLCanvasElement,
  hp: number,
  maxHp: number,
  hostile: boolean
) {
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  ctx.fillStyle = 'rgba(10, 15, 22, 0.86)';
  ctx.fillRect(4, 6, 120, 18);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 6, 120, 18);
  const barColor = hostile
    ? ratio > 0.5
      ? '#ef4444'
      : ratio > 0.25
        ? '#f97316'
        : '#f43f5e'
    : ratio > 0.5
      ? '#4ade80'
      : '#fbbf24';
  ctx.fillStyle = barColor;
  ctx.fillRect(7, 9, Math.round(114 * ratio), 12);
}

export function createCreatureHealthBarSprite(
  hp: number,
  maxHp: number,
  hostile: boolean,
  yOffset = 2.05
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 30;
  paintHealthBarCanvas(canvas, hp, maxHp, hostile);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.05, 0.24, 1);
  sprite.position.set(0, yOffset, 0);
  sprite.visible = hp < maxHp;
  sprite.userData = { canvas, hp, maxHp, hostile };
  return sprite;
}

export function updateCreatureHealthBar(
  sprite: THREE.Sprite,
  hp: number,
  maxHp: number,
  hostile: boolean
) {
  const ud = sprite.userData as { canvas?: HTMLCanvasElement; hp?: number; maxHp?: number };
  sprite.visible = hp > 0 && hp < maxHp;
  if (!sprite.visible) return;
  if (ud.hp === hp && ud.maxHp === maxHp) return;
  const canvas = ud.canvas;
  if (!canvas) return;
  paintHealthBarCanvas(canvas, hp, maxHp, hostile);
  ud.hp = hp;
  ud.maxHp = maxHp;
  if (sprite.material.map) {
    sprite.material.map.needsUpdate = true;
  }
}

export function createDamagePopupSprite(amount: number, crit = false): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.font = crit ? 'bold 34px sans-serif' : 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = crit ? `-${amount}!` : `-${amount}`;
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
  ctx.strokeText(label, 64, 32);
  ctx.fillStyle = crit ? '#fde047' : '#fb7185';
  ctx.fillText(label, 64, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    opacity: 1,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(crit ? 0.95 : 0.78, crit ? 0.48 : 0.39, 1);
  return sprite;
}
