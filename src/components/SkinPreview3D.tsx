import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createPlayerAvatarModel, disposeObject3D } from '../game/voxel/models3d';
import { CharacterCustomization, PlayerSkinId } from '../game/voxel/types3d';

interface SkinPreview3DProps {
  skinId: PlayerSkinId;
  character?: CharacterCustomization;
  className?: string;
}

export const SkinPreview3D: React.FC<SkinPreview3DProps> = ({
  skinId,
  character,
  className = 'w-28 h-36',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const w = el.clientWidth || 112;
    const h = el.clientHeight || 144;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 20);
    camera.position.set(0, 1.08, 3.2);
    camera.lookAt(0, 0.92, 0);

    const hemi = new THREE.HemisphereLight(0xfffbeb, 0x334155, 1.15);
    const dir = new THREE.DirectionalLight(0xffffff, 1.1);
    dir.position.set(2, 3, 2.5);
    scene.add(hemi, dir);

    const avatar = createPlayerAvatarModel(skinId, undefined, character);
    scene.add(avatar);

    let raf = 0;
    let angle = 0.4;
    const renderTick = () => {
      angle += 0.015;
      avatar.rotation.y = angle;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(renderTick);
    };
    raf = requestAnimationFrame(renderTick);

    return () => {
      cancelAnimationFrame(raf);
      disposeObject3D(avatar);
      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [skinId, character]);

  return (
    <div
      ref={containerRef}
      className={`bg-[#0e141b] border border-white/15 flex items-center justify-center overflow-hidden ${className}`}
    />
  );
};
