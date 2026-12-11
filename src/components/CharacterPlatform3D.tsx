import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundEngine } from '../game/audio';
import { createPlayerAvatarModel, disposeObject3D } from '../game/voxel/models3d';
import { CharacterCustomization, PlayerSkinId } from '../game/voxel/types3d';

interface CharacterPlatform3DProps {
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

function buildStonePedestal(): THREE.Group {
  const pedestal = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.85, metalness: 0.08 });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9, metalness: 0.06 });
  const mossMat = new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.8 });

  // Bottom tiered stone slab
  const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.24, 1.58), darkStoneMat);
  baseSlab.position.y = -0.34;
  baseSlab.receiveShadow = true;

  // Mid stone plinth
  const midSlab = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 1.36), stoneMat);
  midSlab.position.y = -0.12;
  midSlab.receiveShadow = true;

  // Top carved platform tile
  const topSlab = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.18), new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.82 }));
  topSlab.position.y = 0.01;
  topSlab.receiveShadow = true;

  // Mossy grass patches on pedestal corners
  const moss1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.28), mossMat);
  moss1.position.set(-0.56, 0.01, 0.56);
  const moss2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.22), mossMat);
  moss2.position.set(0.56, -0.02, -0.54);

  pedestal.add(baseSlab, midSlab, topSlab, moss1, moss2);
  return pedestal;
}

export const CharacterPlatform3D: React.FC<CharacterPlatform3DProps> = ({
  skinId,
  character,
  className = 'w-full h-60 sm:h-72',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const targetYawRef = useRef<number>(0.26);
  const dragStateRef = useRef<{ active: boolean; lastX: number; moved: boolean }>({
    active: false,
    lastX: 0,
    moved: false,
  });
  const cheerRef = useRef<number>(0);
  const [webglFailed, setWebglFailed] = useState(false);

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
    const width = Math.max(180, el.clientWidth || 240);
    const height = Math.max(200, el.clientHeight || 260);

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
    scene.environmentIntensity = 0.5;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 25);
    camera.position.set(0, 1.15, 3.85);
    camera.lookAt(0, 0.82, 0);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x3b7a2a, 1.25);
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    keyLight.position.set(2.4, 3.8, 3.2);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-2.5, 2.2, -2.0);
    scene.add(hemi, keyLight, rimLight);

    const stage = new THREE.Group();
    const pedestal = buildStonePedestal();
    const avatar = createPlayerAvatarModel(skinId, undefined, character);
    avatar.position.y = 0.05;
    stage.add(pedestal, avatar);
    stage.rotation.y = targetYawRef.current;
    scene.add(stage);

    const { leftArm, rightArm, head, torso, eyes } = avatar.userData as {
      leftArm?: THREE.Object3D;
      rightArm?: THREE.Object3D;
      head?: THREE.Object3D;
      torso?: THREE.Object3D;
      eyes?: [THREE.Object3D, THREE.Object3D];
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    let raf = 0;
    let contextLost = false;
    let lastDraw = 0;
    let nextBlink = 1.9;
    let blinkProg = -1;
    let cheerProg = -1;
    let seenCheer = cheerRef.current;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!el || !renderer) return;
      const nw = Math.max(160, el.clientWidth || width);
      const nh = Math.max(180, el.clientHeight || height);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    const animate = (nowMs: number) => {
      raf = requestAnimationFrame(animate);
      if (contextLost || !renderer) return;
      if (isSoftware && nowMs - lastDraw < 48) return;
      lastDraw = nowMs;

      const dt = Math.min(clock.getDelta(), 0.1);
      const t = clock.elapsedTime;

      if (cheerRef.current !== seenCheer) {
        seenCheer = cheerRef.current;
        cheerProg = 0;
      }

      if (!reducedMotion) {
        const breath = Math.sin(t * 2.2);
        if (torso) {
          torso.scale.set(1 + breath * 0.015, 1 + breath * 0.016, 1 + breath * 0.024);
        }
        if (head) {
          head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, Math.sin(t * 0.8) * 0.16, 0.08);
          head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, Math.sin(t * 1.1) * 0.06, 0.08);
        }

        if (t >= nextBlink && blinkProg < 0) {
          blinkProg = 0;
          nextBlink = t + 2.4 + Math.random() * 2.5;
        }
        let eyeY = 1;
        if (blinkProg >= 0) {
          blinkProg += dt * 6.5;
          if (blinkProg >= 1) {
            blinkProg = -1;
          } else {
            eyeY = Math.max(0.1, 1 - Math.sin(blinkProg * Math.PI) * 0.9);
          }
        }
        if (eyes) {
          eyes[0].scale.y = eyeY;
          eyes[1].scale.y = eyeY;
        }

        let hopY = 0;
        let wave = 0;
        if (cheerProg >= 0) {
          cheerProg += dt * 2.0;
          if (cheerProg >= 1) {
            cheerProg = -1;
          } else {
            hopY = Math.sin(cheerProg * Math.PI) * 0.18;
            wave = Math.sin(cheerProg * Math.PI * 4) * 0.45;
          }
        }

        avatar.position.y = 0.05 + hopY;
        if (leftArm) leftArm.rotation.z = -0.07 - breath * 0.03;
        if (rightArm) {
          rightArm.rotation.z = cheerProg >= 0 ? 2.3 + wave : THREE.MathUtils.lerp(rightArm.rotation.z, 0.07 + breath * 0.03, 0.16);
        }
      }

      stage.rotation.y = THREE.MathUtils.lerp(stage.rotation.y, targetYawRef.current, 0.16);
      renderer.render(scene, camera);
    };

    if (reducedMotion) {
      renderer.render(scene, camera);
    } else {
      raf = requestAnimationFrame(animate);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer?.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      envTarget.dispose();
      disposeObject3D(pedestal);
      disposeObject3D(avatar);
      renderer?.dispose();
      if (renderer && renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [skinId, character]);

  if (webglFailed) {
    return (
      <div className={`flex items-center justify-center bg-[#0f1f30]/60 border border-[#38bdf8]/40 ${className}`}>
        <span className="font-pixel text-xs text-[#fde047]">3D Hero Ready</span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onPointerDown={(e) => {
        dragStateRef.current = { active: true, lastX: e.clientX, moved: false };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragStateRef.current.active) return;
        const dx = e.clientX - dragStateRef.current.lastX;
        if (Math.abs(dx) > 2) dragStateRef.current.moved = true;
        dragStateRef.current.lastX = e.clientX;
        targetYawRef.current += dx * 0.012;
      }}
      onPointerUp={(e) => {
        const wasTap = dragStateRef.current.active && !dragStateRef.current.moved;
        dragStateRef.current.active = false;
        if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        }
        if (wasTap) {
          cheerRef.current += 1;
          soundEngine.playJump();
        }
      }}
      onPointerCancel={() => {
        dragStateRef.current.active = false;
      }}
      title="Drag to spin · Tap to wave"
      className={`relative touch-none cursor-grab active:cursor-grabbing select-none ${className}`}
    />
  );
};
