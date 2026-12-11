import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundEngine } from '../game/audio';
import { PLAYER_SKINS } from '../game/voxel/blocks';
import { createPlayerAvatarModel, disposeObject3D } from '../game/voxel/models3d';
import { CharacterCustomization, PlayerSkinId } from '../game/voxel/types3d';

interface MenuCharacter3DProps {
  skinId: PlayerSkinId;
  character?: CharacterCustomization;
  className?: string;
}

function isSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software Rasterizer|Microsoft Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

function createVoxelDiamondSword(): THREE.Group {
  const sword = new THREE.Group();
  const makePart = (w: number, h: number, d: number, color: number, emissive = 0) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.28,
        metalness: 0.35,
        emissive,
        emissiveIntensity: emissive ? 0.35 : 0,
      })
    );
    return m;
  };

  // Hilt & pommel
  const pommel = makePart(0.09, 0.08, 0.08, 0x0e7490);
  const grip = makePart(0.06, 0.2, 0.06, 0x78350f);
  grip.position.y = 0.12;

  // Crossguard
  const guard = makePart(0.26, 0.07, 0.08, 0x06b6d4, 0x0891b2);
  guard.position.y = 0.24;

  // Stepped glowing diamond pixel blade
  const bladeCore = makePart(0.11, 0.56, 0.055, 0x22d3ee, 0x06b6d4);
  bladeCore.position.y = 0.54;
  const bladeEdge = makePart(0.06, 0.54, 0.062, 0xa5f3fc, 0x67e8f9);
  bladeEdge.position.y = 0.55;
  const bladeTip = makePart(0.07, 0.1, 0.055, 0xe0f2fe, 0x67e8f9);
  bladeTip.position.y = 0.85;

  sword.add(pommel, grip, guard, bladeCore, bladeEdge, bladeTip);
  return sword;
}

function createCompanionWolfModel(): {
  root: THREE.Group;
  headPivot: THREE.Group;
  tailPivot: THREE.Group;
} {
  const root = new THREE.Group();
  const box = (w: number, h: number, d: number, color: number) =>
    new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.05 })
    );

  // Sitting torso
  const body = box(0.34, 0.34, 0.42, 0xcbd5e1);
  body.position.set(0, 0.29, -0.02);
  body.rotation.x = -0.34;
  root.add(body);

  const backPatch = box(0.3, 0.22, 0.28, 0x64748b);
  backPatch.position.set(0, 0.35, -0.08);
  backPatch.rotation.x = -0.34;
  root.add(backPatch);

  // Fluffy chest ruff
  const chestRuff = box(0.38, 0.28, 0.24, 0xf1f5f9);
  chestRuff.position.set(0, 0.37, 0.11);
  root.add(chestRuff);

  // Red collar + gold tag
  const collar = box(0.36, 0.08, 0.3, 0xef4444);
  collar.position.set(0, 0.47, 0.11);
  const tag = box(0.07, 0.07, 0.04, 0xfacc15);
  tag.position.set(0, 0.43, 0.27);
  root.add(collar, tag);

  // Front legs + hind haunches
  const legFL = box(0.11, 0.28, 0.11, 0xe2e8f0);
  legFL.position.set(-0.11, 0.14, 0.15);
  const legFR = box(0.11, 0.28, 0.11, 0xe2e8f0);
  legFR.position.set(0.11, 0.14, 0.15);
  const hindL = box(0.12, 0.16, 0.2, 0x94a3b8);
  hindL.position.set(-0.14, 0.08, -0.14);
  const hindR = box(0.12, 0.16, 0.2, 0x94a3b8);
  hindR.position.set(0.14, 0.08, -0.14);
  root.add(legFL, legFR, hindL, hindR);

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.56, 0.14);

  const skull = box(0.32, 0.28, 0.3, 0xdbe3ec);
  skull.position.set(0, 0.12, 0.03);
  const maskTop = box(0.28, 0.1, 0.26, 0x64748b);
  maskTop.position.set(0, 0.23, 0.02);
  const snout = box(0.16, 0.12, 0.16, 0xf8fafc);
  snout.position.set(0, 0.05, 0.22);
  const nose = box(0.08, 0.05, 0.04, 0x0f172a);
  nose.position.set(0, 0.09, 0.3);
  const tongue = box(0.06, 0.05, 0.04, 0xf43f5e);
  tongue.position.set(0.02, -0.01, 0.25);

  const earL = box(0.09, 0.12, 0.07, 0x64748b);
  earL.position.set(-0.11, 0.31, 0);
  const earR = box(0.09, 0.12, 0.07, 0x64748b);
  earR.position.set(0.11, 0.31, 0);

  const eyeL = box(0.06, 0.06, 0.03, 0x0f172a);
  eyeL.position.set(-0.08, 0.14, 0.185);
  const eyeR = box(0.06, 0.06, 0.03, 0x0f172a);
  eyeR.position.set(0.08, 0.14, 0.185);
  const glintL = box(0.025, 0.025, 0.035, 0xffffff);
  glintL.position.set(-0.09, 0.15, 0.188);
  const glintR = box(0.025, 0.025, 0.035, 0xffffff);
  glintR.position.set(0.07, 0.15, 0.188);

  headPivot.add(skull, maskTop, snout, nose, tongue, earL, earR, eyeL, eyeR, glintL, glintR);
  root.add(headPivot);

  // Wagging Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.2, -0.22);
  const tail = box(0.1, 0.12, 0.28, 0xcbd5e1);
  tail.position.set(0, 0.05, -0.14);
  tail.rotation.x = 0.55;
  const tailTip = box(0.09, 0.1, 0.1, 0xf8fafc);
  tailTip.position.set(0, 0.12, -0.25);
  tailPivot.add(tail, tailTip);
  root.add(tailPivot);

  return { root, headPivot, tailPivot };
}

function createGrassPedestal(): THREE.Group {
  const pedestal = new THREE.Group();
  const block = (w: number, h: number, d: number, color: number) =>
    new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.04 })
    );

  // Dirt base blocks
  const dirtMain = block(1.75, 0.44, 1.35, 0x734525);
  dirtMain.position.set(0.12, -0.28, 0);
  const dirtLower = block(1.45, 0.36, 1.1, 0x5c361b);
  dirtLower.position.set(0.08, -0.64, -0.04);

  // Vibrant Grass Top Layer
  const grassTop = block(1.82, 0.14, 1.42, 0x54be3d);
  grassTop.position.set(0.12, -0.03, 0);
  const grassRim = block(1.84, 0.06, 1.44, 0x3b962a);
  grassRim.position.set(0.12, -0.11, 0);

  // Cute stepped corner moss block & yellow flower
  const stepBlock = block(0.54, 0.22, 0.54, 0x54be3d);
  stepBlock.position.set(-0.62, -0.22, 0.42);
  const flowerStem = block(0.05, 0.14, 0.05, 0x15803d);
  flowerStem.position.set(0.84, 0.1, 0.44);
  const flowerTop = block(0.12, 0.08, 0.12, 0xfacc15);
  flowerTop.position.set(0.84, 0.18, 0.44);

  pedestal.add(dirtMain, dirtLower, grassTop, grassRim, stepBlock, flowerStem, flowerTop);
  return pedestal;
}

export const MenuCharacter3D: React.FC<MenuCharacter3DProps> = ({
  skinId,
  character,
  className = 'w-44 h-48 sm:w-56 sm:h-64',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cheerTriggerRef = useRef<number>(0);
  const [webglFailed, setWebglFailed] = useState(false);

  const skin = PLAYER_SKINS.find((s) => s.id === skinId) || PLAYER_SKINS[0];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const gl = renderer.getContext();
    const isSoftware = isSoftwareRenderer(gl);
    const width = Math.max(120, el.clientWidth || 200);
    const height = Math.max(120, el.clientHeight || 220);

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.45;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 24);
    camera.position.set(0.15, 1.08, 3.85);
    camera.lookAt(0.08, 0.68, 0);

    // Warm golden sunset key light + cool twilight rim fill
    const hemi = new THREE.HemisphereLight(0xfde68a, 0x2e5e26, 1.08);
    const keyLight = new THREE.DirectionalLight(0xffedd5, 1.55);
    keyLight.position.set(2.4, 3.2, 3.0);
    const rimLight = new THREE.DirectionalLight(0xa78bfa, 0.72);
    rimLight.position.set(-2.8, 2.2, -1.5);
    scene.add(hemi, keyLight, rimLight);

    // Grassy dirt pedestal
    const pedestal = createGrassPedestal();
    pedestal.rotation.y = 0.18;
    scene.add(pedestal);

    // Ground contact shadows on top of grass pedestal
    const shadowGeo = new THREE.CircleGeometry(0.36, 20);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x0f2e12,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const heroShadow = new THREE.Mesh(shadowGeo, shadowMat);
    heroShadow.position.set(-0.22, 0.048, 0.04);
    const wolfShadow = new THREE.Mesh(shadowGeo, shadowMat);
    wolfShadow.scale.setScalar(0.76);
    wolfShadow.position.set(0.56, 0.048, 0.22);
    scene.add(heroShadow, wolfShadow);

    // Hero Avatar standing left-center holding Diamond Sword
    const avatar = createPlayerAvatarModel(skinId, undefined, character);
    avatar.position.set(-0.22, 0.04, 0.04);
    avatar.rotation.y = 0.28;
    scene.add(avatar);

    const {
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      head,
      torso,
      eyes,
    } = avatar.userData as {
      leftLeg?: THREE.Object3D;
      rightLeg?: THREE.Object3D;
      leftArm?: THREE.Object3D;
      rightArm?: THREE.Object3D;
      head?: THREE.Object3D;
      torso?: THREE.Object3D;
      eyes?: [THREE.Object3D, THREE.Object3D];
    };

    const sword = createVoxelDiamondSword();
    if (rightArm) {
      sword.position.set(0.02, -0.58, 0.14);
      sword.rotation.set(Math.PI * 0.36, 0, -0.12);
      rightArm.add(sword);
    }

    // Companion Voxel Wolf sitting on the grass pedestal next to hero
    const wolf = createCompanionWolfModel();
    wolf.root.position.set(0.56, 0.04, 0.22);
    wolf.root.rotation.y = -0.36;
    scene.add(wolf.root);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    let raf = 0;
    let contextLost = false;
    let lastDraw = 0;
    let nextBlinkAt = 2.1;
    let blinkProgress = -1;
    let cheerProgress = -1;
    let lastSeenCheer = cheerTriggerRef.current;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const handleContextRestored = () => {
      contextLost = false;
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const handleResize = () => {
      if (!el || !renderer) return;
      const nw = Math.max(120, el.clientWidth || width);
      const nh = Math.max(120, el.clientHeight || height);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    const animate = (nowMs: number) => {
      raf = requestAnimationFrame(animate);
      if (contextLost || !renderer) return;

      if (isSoftware && nowMs - lastDraw < 48) return;
      lastDraw = nowMs;

      const dt = Math.min(clock.getDelta(), 0.1);
      const t = clock.elapsedTime;

      if (cheerTriggerRef.current !== lastSeenCheer) {
        lastSeenCheer = cheerTriggerRef.current;
        cheerProgress = 0;
      }

      if (!reducedMotion) {
        const breath = Math.sin(t * 2.2);
        const breathBounce = Math.sin(t * 2.2 - 0.5) * 0.014;
        if (torso) {
          torso.scale.set(1 + breath * 0.015, 1 + breath * 0.018, 1 + breath * 0.024);
        }

        const lookYaw = Math.sin(t * 0.72) * 0.22 + Math.sin(t * 1.45) * 0.06;
        const lookPitch = Math.sin(t * 1.05 + 0.6) * 0.07 - 0.02;
        if (head) {
          head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, lookYaw, 0.1);
          head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, lookPitch, 0.1);
          head.position.y = 1.38 + breathBounce * 0.7;
        }

        if (t >= nextBlinkAt && blinkProgress < 0) {
          blinkProgress = 0;
          nextBlinkAt = t + 2.6 + Math.random() * 2.4;
        }
        let eyeScaleY = 1;
        if (blinkProgress >= 0) {
          blinkProgress += dt * 6.5;
          if (blinkProgress >= 1) {
            blinkProgress = -1;
            eyeScaleY = 1;
          } else {
            const closeAmt = Math.sin(blinkProgress * Math.PI);
            eyeScaleY = Math.max(0.1, 1 - closeAmt * 0.9);
          }
        }
        if (eyes) {
          eyes[0].scale.y = eyeScaleY;
          eyes[1].scale.y = eyeScaleY;
        }

        let hopY = 0;
        let cheerWave = 0;
        if (cheerProgress >= 0) {
          cheerProgress += dt * 1.85;
          if (cheerProgress >= 1) {
            cheerProgress = -1;
          } else {
            hopY = Math.sin(cheerProgress * Math.PI) * 0.22;
            cheerWave = Math.sin(cheerProgress * Math.PI * 4) * 0.42;
          }
        }

        avatar.position.y = 0.04 + Math.max(0, breathBounce) + hopY;
        avatar.rotation.y = 0.28 + Math.sin(t * 0.6) * 0.08;
        heroShadow.scale.setScalar(1 - hopY * 0.65);

        if (leftArm) {
          leftArm.rotation.z = -0.1 - breath * 0.03;
          leftArm.rotation.x = Math.sin(t * 1.4) * 0.06;
        }
        if (rightArm) {
          if (cheerProgress >= 0) {
            rightArm.rotation.z = 2.0 + cheerWave;
            rightArm.rotation.x = -0.35;
          } else {
            rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.22 + breath * 0.03, 0.16);
            rightArm.rotation.x = THREE.MathUtils.lerp(
              rightArm.rotation.x,
              -0.38 - Math.sin(t * 1.4) * 0.05,
              0.16
            );
          }
        }
        if (leftLeg && rightLeg) {
          leftLeg.rotation.x = hopY * 0.4;
          rightLeg.rotation.x = -hopY * 0.4;
        }

        // Companion Wolf idle tail wag + curious head tilt + happy bounce on click
        wolf.tailPivot.rotation.y = Math.sin(t * (cheerProgress >= 0 ? 14 : 6.2)) * 0.42;
        wolf.headPivot.rotation.z = Math.sin(t * 1.25) * 0.11;
        wolf.headPivot.rotation.y = Math.sin(t * 0.85) * 0.16;
        wolf.root.position.y = 0.04 + (cheerProgress >= 0 ? hopY * 0.55 : 0);
      }

      renderer.render(scene, camera);
    };

    if (reducedMotion) {
      renderer.render(scene, camera);
    } else {
      raf = requestAnimationFrame(animate);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', handleResize);
      renderer?.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer?.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      envTarget.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      disposeObject3D(pedestal);
      disposeObject3D(avatar);
      disposeObject3D(wolf.root);
      renderer?.dispose();
      if (renderer && renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [skinId, character]);

  const handleCheer = () => {
    cheerTriggerRef.current += 1;
    soundEngine.playJump();
  };

  if (webglFailed) {
    return (
      <button
        type="button"
        onClick={handleCheer}
        aria-label="Voxel Hero and Wolf Companion"
        className={`relative flex items-center justify-center cursor-pointer select-none ${className}`}
      >
        <svg viewBox="0 0 64 56" className="w-full h-full pixelated drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]">
          <rect x="6" y="42" width="52" height="10" fill="#734525" stroke="#291508" strokeWidth="1.5" />
          <rect x="4" y="39" width="56" height="5" fill="#54be3d" stroke="#14532d" strokeWidth="1.5" />
          {/* Hero */}
          <rect x="14" y="27" width="4" height="12" fill={skin.pantsColor} stroke="#1c1917" strokeWidth="1" />
          <rect x="20" y="27" width="4" height="12" fill={skin.pantsColor} stroke="#1c1917" strokeWidth="1" />
          <rect x="13" y="16" width="12" height="12" fill={skin.shirtColor} stroke="#1c1917" strokeWidth="1" />
          <rect x="12" y="5" width="14" height="11" fill={skin.skinColor} stroke="#1c1917" strokeWidth="1" />
          <rect x="12" y="4" width="14" height="4" fill={skin.hairColor} stroke="#1c1917" strokeWidth="1" />
          <rect x="27" y="16" width="12" height="4" transform="rotate(-35 27 16)" fill="#22d3ee" stroke="#083344" strokeWidth="1" />
          {/* Companion Wolf */}
          <rect x="40" y="27" width="12" height="12" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1" />
          <rect x="41" y="27" width="10" height="3" fill="#ef4444" />
          <rect x="39" y="18" width="11" height="9" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1" />
        </svg>
      </button>
    );
  }

  return (
    <div
      ref={containerRef}
      onClick={handleCheer}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCheer();
        }
      }}
      title="Tap hero & wolf companion"
      aria-label="Animated 3D Voxel Hero and Wolf Companion - tap to cheer"
      className={`relative shrink-0 cursor-pointer select-none transition-transform hover:scale-[1.03] active:scale-95 ${className}`}
    />
  );
};
