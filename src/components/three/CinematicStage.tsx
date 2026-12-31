import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  buildCompanionCharacter,
  type Companion3DMood,
} from './companionModel';
import {
  buildFloatingMathSymbols,
  buildGlowingBulb,
  buildGraduationCap,
  buildNeuralBrain,
  buildOpeningBook,
  buildQuizCardDeck,
  buildRotatingGlobe,
  buildStudyGroupProfiles,
  buildTrophy3D,
  buildWritingNotebook,
  type AnimatedModelHandle,
} from './eduModels';
import { createContactShadowTexture } from './proceduralTextures';
import {
  ACCENT_COLORS,
  createStudioLights,
  createStudioRenderer,
  disposeObjectTree,
  isSoftwareWebGL,
  isWebGLSupported,
  prefersReducedMotion,
  scheduleAfterDraw,
  setupStudioEnvironment,
  type StudioAccentTone,
} from './webglUtils';

export type CinematicSceneType =
  | 'hero'
  | 'tutor'
  | 'library'
  | 'planner'
  | 'quiz'
  | 'flashcards'
  | 'progress'
  | 'social'
  | 'analytics'
  | 'companion';

export interface CinematicStageProps {
  scene: CinematicSceneType;
  className?: string;
  accent?: StudioAccentTone;
  mood?: Companion3DMood;
  interactive?: boolean;
  showSwatches?: boolean;
  fallback?: React.ReactNode;
}

const STAGE_CAMERA: Record<CinematicSceneType, { z: number; y: number; startZ: number; fov: number }> = {
  hero: { z: 4.55, y: 0.72, startZ: 6.2, fov: 36 },
  tutor: { z: 3.35, y: 0.2, startZ: 4.4, fov: 38 },
  library: { z: 3.35, y: 1.05, startZ: 4.5, fov: 38 },
  planner: { z: 3.45, y: 0.85, startZ: 4.5, fov: 38 },
  quiz: { z: 3.45, y: 0.25, startZ: 4.5, fov: 38 },
  flashcards: { z: 2.95, y: 0.15, startZ: 4.0, fov: 38 },
  progress: { z: 3.4, y: 0.35, startZ: 4.5, fov: 36 },
  social: { z: 3.35, y: 0.3, startZ: 4.5, fov: 38 },
  analytics: { z: 3.4, y: 0.28, startZ: 4.4, fov: 38 },
  companion: { z: 3.05, y: 0.42, startZ: 3.8, fov: 36 },
};

const SWATCH_LIST: Array<{ id: StudioAccentTone; label: string; dot: string }> = [
  { id: 'emerald', label: 'Emerald', dot: '#2FB073' },
  { id: 'brass', label: 'Brass', dot: '#F5C563' },
  { id: 'vermilion', label: 'Vermilion', dot: '#E34234' },
];

export const CinematicStage: React.FC<CinematicStageProps> = ({
  scene: sceneType,
  className = '',
  accent: accentProp = 'emerald',
  mood = 'welcome',
  interactive = true,
  showSwatches = false,
  fallback = null,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [accentState, setAccentState] = useState<StudioAccentTone>(accentProp);
  const [supported, setSupported] = useState<boolean>(() => isWebGLSupported());

  const accentRef = useRef<StudioAccentTone>(accentState);
  const moodRef = useRef<Companion3DMood>(mood);
  const setLightAccentRef = useRef<((tone: StudioAccentTone) => void) | null>(null);

  useEffect(() => {
    setAccentState(accentProp);
  }, [accentProp]);

  useEffect(() => {
    accentRef.current = accentState;
    setLightAccentRef.current?.(accentState);
  }, [accentState]);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !isWebGLSupported()) {
      setSupported(false);
      return;
    }

    const isSoftware = isSoftwareWebGL();
    const reduceMotion = prefersReducedMotion();
    const camCfg = STAGE_CAMERA[sceneType];

    const scene = new THREE.Scene();
    const width = Math.max(container.clientWidth, 120);
    const height = Math.max(container.clientHeight, 120);

    const camera = new THREE.PerspectiveCamera(camCfg.fov, width / height, 0.1, 40);
    camera.position.set(0, camCfg.y, reduceMotion ? camCfg.z : camCfg.startZ);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createStudioRenderer({ alpha: true, isSoftware });
    } catch {
      setSupported(false);
      return;
    }

    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const envTex = setupStudioEnvironment(renderer, scene);
    const lightRig = createStudioLights(scene, accentRef.current, isSoftware);
    setLightAccentRef.current = lightRig.setAccent;

    // Ground contact shadow plane
    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3.6),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: sceneType === 'companion' ? 0.55 : 0.42,
      })
    );
    shadowPlane.rotation.x = -Math.PI * 0.5;
    shadowPlane.position.y = sceneType === 'companion' ? -0.92 : -1.08;
    scene.add(shadowPlane);

    // Master stage pivot for smooth mouse drag/parallax & cinematic intro dolly
    const stagePivot = new THREE.Group();
    scene.add(stagePivot);

    const updaters: Array<(elapsed: number, delta: number) => void> = [];
    const registerModel = (handle: AnimatedModelHandle, pos?: [number, number, number], scale = 1) => {
      if (pos) handle.group.position.set(pos[0], pos[1], pos[2]);
      if (scale !== 1) handle.group.scale.setScalar(scale);
      stagePivot.add(handle.group);
      updaters.push((t, dt) => handle.update(t, dt, ACCENT_COLORS[accentRef.current].rim));
    };

    if (sceneType === 'hero') {
      // SERPENT-inspired centerpiece composition: Hero opening book + rotating grad cap + glowing bulb + globe + math medallions
      const book = buildOpeningBook();
      book.group.rotation.x = 0.28;
      registerModel(book, [-0.15, -0.35, 0.2], 0.92);

      const cap = buildGraduationCap();
      registerModel(cap, [-1.1, 0.72, -0.35], 0.62);

      const bulb = buildGlowingBulb(isSoftware);
      registerModel(bulb, [1.18, 0.55, -0.15], 0.58);

      const globe = buildRotatingGlobe();
      registerModel(globe, [1.12, -0.52, -0.82], 0.48);

      const math = buildFloatingMathSymbols();
      registerModel(math, [0, 0.15, -0.1], 0.92);
    } else if (sceneType === 'tutor') {
      registerModel(buildNeuralBrain(), [0, 0.08, 0], 0.98);
    } else if (sceneType === 'library') {
      const book = buildOpeningBook();
      book.group.rotation.x = 0.34;
      registerModel(book, [0, -0.05, 0], 0.98);
    } else if (sceneType === 'planner') {
      registerModel(buildWritingNotebook(), [0, 0.02, 0], 0.88);
    } else if (sceneType === 'quiz') {
      registerModel(buildQuizCardDeck(false), [0, 0.04, 0], 0.95);
    } else if (sceneType === 'flashcards') {
      registerModel(buildQuizCardDeck(true), [0, 0.02, 0], 1.1);
    } else if (sceneType === 'progress') {
      registerModel(buildTrophy3D(), [0, 0.06, 0], 1.0);
    } else if (sceneType === 'social') {
      registerModel(buildStudyGroupProfiles(), [0, 0.04, 0], 0.98);
    } else if (sceneType === 'analytics') {
      registerModel(buildRotatingGlobe(), [0, 0.04, 0], 0.98);
    } else if (sceneType === 'companion') {
      const char = buildCompanionCharacter();
      stagePivot.add(char.group);
      updaters.push((t, dt) => char.update(t, dt, moodRef.current));
    }

    // Pre-compile shaders on real GPUs to prevent first-frame stutter
    if (!isSoftware) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // Non-fatal fallback
      }
    }

    // Smooth pointer parallax + click-drag orbit interaction
    let pointerX = 0;
    let pointerY = 0;
    let dragging = false;
    let dragStartX = 0;
    let dragRotY = 0;
    let targetRotY = 0;
    let targetRotX = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      pointerY = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
      if (dragging) {
        const dx = e.clientX - dragStartX;
        targetRotY = dragRotY + dx * 0.012;
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      dragging = true;
      dragStartX = e.clientX;
      dragRotY = targetRotY;
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onPointerLeave = () => {
      dragging = false;
      pointerX = 0;
      pointerY = 0;
    };

    if (interactive) {
      container.addEventListener('pointermove', onPointerMove, { passive: true });
      container.addEventListener('pointerdown', onPointerDown, { passive: true });
      window.addEventListener('pointerup', onPointerUp, { passive: true });
      container.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    // Responsive ResizeObserver
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 80);
        const h = Math.max(entry.contentRect.height, 80);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    // Animation loop with exponential camera damping & software-WebGL safe pacing
    let frameId = 0;
    const timers: number[] = [];
    let disposed = false;
    const clock = new THREE.Clock();

    const registerTimer = (id: number) => {
      if (!disposed) timers.push(id);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Cinematic short dolly-in on arrival (~1.0s settle)
      camera.position.z = THREE.MathUtils.damp(camera.position.z, camCfg.z, 2.8, delta);

      // Gentle pointer parallax layered on drag orbit
      if (!dragging) {
        targetRotY = THREE.MathUtils.damp(targetRotY, pointerX * 0.28, 2.4, delta);
      }
      targetRotX = THREE.MathUtils.damp(targetRotX, pointerY * 0.12, 3.0, delta);

      stagePivot.rotation.y = THREE.MathUtils.damp(stagePivot.rotation.y, targetRotY, 4.5, delta);
      stagePivot.rotation.x = THREE.MathUtils.damp(stagePivot.rotation.x, targetRotX, 4.5, delta);

      // Subtle living vertical float for non-companion hero assemblies
      if (sceneType !== 'companion') {
        stagePivot.position.y = Math.sin(elapsed * 1.15) * 0.045;
      }

      for (const fn of updaters) {
        fn(elapsed, delta);
      }

      renderer.render(scene, camera);

      if (reduceMotion) return;
      if (isSoftware) {
        scheduleAfterDraw(renderer, tick, registerTimer);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (reduceMotion) {
      // Single pristine rendered frame respecting reduced-motion preference
      for (const fn of updaters) fn(0.8, 0.016);
      renderer.render(scene, camera);
    } else {
      tick();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      timers.forEach((id) => clearTimeout(id));
      ro.disconnect();
      if (interactive) {
        container.removeEventListener('pointermove', onPointerMove);
        container.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        container.removeEventListener('pointerleave', onPointerLeave);
      }
      setLightAccentRef.current = null;
      disposeObjectTree(scene);
      envTex.dispose();
      renderer.dispose();
    };
  }, [sceneType, interactive]);

  if (!supported) {
    return <>{fallback}</>;
  }

  return (
    <div className={`relative select-none ${className}`}>
      {/* Dedicated isolated WebGL mount div (no React children or backdrop-filter overlays over canvas) */}
      <div
        ref={mountRef}
        className={`h-full w-full ${interactive ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
        aria-hidden="true"
      />

      {/* Minimal SERPENT-inspired studio lighting finish swatches */}
      {showSwatches && (
        <div
          className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/15 bg-[#061F14]/82 px-2.5 py-1.5 shadow-lg"
          role="group"
          aria-label="3D Studio Lighting Finish"
        >
          {SWATCH_LIST.map((sw) => {
            const active = accentState === sw.id;
            return (
              <button
                key={sw.id}
                type="button"
                onClick={() => setAccentState(sw.id)}
                title={`${sw.label} studio lighting`}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white/18 text-[#FCFBF7]'
                    : 'text-[#C8DBD1] hover:bg-white/10 hover:text-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full ring-1 ring-white/40"
                  style={{ backgroundColor: sw.dot }}
                />
                <span className="hidden sm:inline">{sw.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CinematicStage;
