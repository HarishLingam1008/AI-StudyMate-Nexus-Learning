import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { NavSection } from '../../types/app';
import {
  buildAmbientParticles,
  buildArchitecturalBackdrop,
  buildThemeComposition,
  createSkyDome,
  createVolumetricRays,
  getEnvThemeForNav,
  getThemePalette,
  type EnvThemeKey,
} from './environmentModels';
import {
  createStudioRenderer,
  disposeObjectTree,
  isCoarsePointer,
  isSoftwareWebGL,
  isWebGLSupported,
  prefersReducedMotion,
  scheduleAfterDraw,
  setupStudioEnvironment,
} from './webglUtils';

export interface ImmersiveEnvironmentProps {
  activeNav: NavSection;
  isDark: boolean;
  overrideTheme?: EnvThemeKey;
}

const _targetColor = new THREE.Color();

export const ImmersiveEnvironment: React.FC<ImmersiveEnvironmentProps> = ({
  activeNav,
  isDark,
  overrideTheme,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [supported, setSupported] = useState<boolean>(() => isWebGLSupported());

  const themeKey: EnvThemeKey = overrideTheme ?? getEnvThemeForNav(activeNav);
  const stateRef = useRef({ themeKey, isDark });
  const applyThemeRef = useRef<((nextTheme: EnvThemeKey, nextDark: boolean) => void) | null>(null);

  useEffect(() => {
    stateRef.current = { themeKey, isDark };
    applyThemeRef.current?.(themeKey, isDark);
  }, [themeKey, isDark]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !isWebGLSupported()) {
      setSupported(false);
      return;
    }

    const isSoftware = isSoftwareWebGL();
    const isMobile = isCoarsePointer();
    const reduceMotion = prefersReducedMotion();

    const width = Math.max(window.innerWidth, 320);
    const height = Math.max(window.innerHeight, 320);

    const scene = new THREE.Scene();
    const initialPalette = getThemePalette(stateRef.current.themeKey, stateRef.current.isDark);
    const fog = new THREE.FogExp2(initialPalette.fog, initialPalette.fogDensity);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 85);
    camera.position.set(0, 0.4, 8.8);
    camera.lookAt(0, 0, -4.5);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createStudioRenderer({ alpha: false, isSoftware });
    } catch {
      setSupported(false);
      return;
    }

    const maxDpr = isSoftware ? 1 : isMobile ? 1.35 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height);
    renderer.toneMappingExposure = stateRef.current.isDark ? 1.15 : 1.06;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const envTex = setupStudioEnvironment(renderer, scene);

    const hemi = new THREE.HemisphereLight(
      stateRef.current.isDark ? 0x62b88f : 0xfdf8ea,
      stateRef.current.isDark ? 0x05150e : initialPalette.floorTint,
      stateRef.current.isDark ? 0.92 : 1.2
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d4, stateRef.current.isDark ? 1.85 : 2.1);
    keyLight.position.set(8, 11, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(initialPalette.rimColor, 1.55);
    rimLight.position.set(-8, 5, -7);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(initialPalette.accentColor, 2.6, 26, 2);
    accentPoint.position.set(-9.5, -2.2, -3.5);
    scene.add(accentPoint);

    const sky = createSkyDome(initialPalette);
    scene.add(sky.mesh);

    const rays = createVolumetricRays(initialPalette.rayColor);
    scene.add(rays.group);

    let arch = buildArchitecturalBackdrop(isSoftware, stateRef.current.isDark, initialPalette.floorTint);
    scene.add(arch.group);

    const particleCount = isSoftware ? 44 : isMobile ? 52 : 84;
    const particles = buildAmbientParticles(particleCount, isSoftware);
    scene.add(particles.mesh);

    const worldHolder = new THREE.Group();
    scene.add(worldHolder);

    let currentWorld = buildThemeComposition(
      stateRef.current.themeKey,
      isSoftware,
      stateRef.current.isDark
    );
    worldHolder.add(currentWorld.group);
    let transitionProgress = 1;
    let builtTheme = stateRef.current.themeKey;
    let builtDark = stateRef.current.isDark;
    let targetPalette = initialPalette;

    // Dispose previous page's entire 3D geometry/material subtree on route switch (zero leaks!)
    const rebuildWorld = (nextTheme: EnvThemeKey, nextDark: boolean) => {
      targetPalette = getThemePalette(nextTheme, nextDark);
      const darkChanged = nextDark !== builtDark;

      if (nextTheme !== builtTheme || darkChanged) {
        scene.remove(arch.group);
        disposeObjectTree(arch.group);
        arch = buildArchitecturalBackdrop(isSoftware, nextDark, targetPalette.floorTint);
        scene.add(arch.group);

        hemi.color.setHex(nextDark ? 0x62b88f : 0xfdf8ea);
        hemi.groundColor.setHex(nextDark ? 0x05150e : targetPalette.floorTint);
        hemi.intensity = nextDark ? 0.92 : 1.2;
        keyLight.intensity = nextDark ? 1.85 : 2.1;
        renderer.toneMappingExposure = nextDark ? 1.15 : 1.06;

        worldHolder.remove(currentWorld.group);
        disposeObjectTree(currentWorld.group);
        currentWorld = buildThemeComposition(nextTheme, isSoftware, nextDark);
        worldHolder.add(currentWorld.group);
        worldHolder.scale.setScalar(0.84);
        transitionProgress = 0;

        builtTheme = nextTheme;
        builtDark = nextDark;
      }
    };
    applyThemeRef.current = rebuildWorld;

    if (!isSoftware) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // Non-fatal
      }
    }

    let pointerX = 0;
    let pointerY = 0;
    let scrollY = window.scrollY || 0;

    const onPointerMove = (e: PointerEvent) => {
      if (isMobile) return;
      pointerX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointerY = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };
    const onScroll = () => {
      scrollY = window.scrollY || 0;
    };
    const onResize = () => {
      const w = Math.max(window.innerWidth, 320);
      const h = Math.max(window.innerHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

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

      const lerpRate = Math.min(1, delta * 2.4);
      sky.material.uniforms.uTop.value.lerp(_targetColor.setHex(targetPalette.skyTop), lerpRate);
      sky.material.uniforms.uMid.value.lerp(_targetColor.setHex(targetPalette.skyMid), lerpRate);
      sky.material.uniforms.uHorizon.value.lerp(_targetColor.setHex(targetPalette.skyHorizon), lerpRate);
      sky.material.uniforms.uAccent.value.lerp(_targetColor.setHex(targetPalette.accentColor), lerpRate);
      sky.material.uniforms.uTime.value = elapsed;

      fog.color.lerp(_targetColor.setHex(targetPalette.fog), lerpRate);
      fog.density = THREE.MathUtils.damp(fog.density, targetPalette.fogDensity, 2.5, delta);
      rimLight.color.lerp(_targetColor.setHex(targetPalette.rimColor), lerpRate);
      accentPoint.color.lerp(_targetColor.setHex(targetPalette.accentColor), lerpRate);

      for (const m of rays.materials) {
        m.uniforms.uColor.value.lerp(_targetColor.setHex(targetPalette.rayColor), lerpRate);
      }
      rays.update(elapsed);

      // Cinematic gentle orbit/dolly when on Login/Signup welcome mode
      const isAuthMode = stateRef.current.themeKey === 'auth';
      const scrollNorm = Math.min(scrollY / 900, 1.5);
      const targetCamX = isAuthMode
        ? Math.sin(elapsed * 0.22) * 1.15
        : pointerX * 0.72 + Math.sin(elapsed * 0.16) * 0.25;
      const targetCamY = isAuthMode
        ? 0.55 + Math.cos(elapsed * 0.18) * 0.28
        : 0.4 - pointerY * 0.34 - scrollNorm * 0.65;
      const targetCamZ = isAuthMode ? 7.6 + Math.sin(elapsed * 0.2) * 0.35 : 8.8 + Math.sin(elapsed * 0.12) * 0.22;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 2.2, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 2.2, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 2.0, delta);
      camera.lookAt(isAuthMode ? 0 : pointerX * 0.18, isAuthMode ? 0 : -scrollNorm * 0.28, -4.5);

      if (transitionProgress < 1) {
        transitionProgress = Math.min(1, transitionProgress + delta * 1.9);
        const s = THREE.MathUtils.damp(worldHolder.scale.x, 1, 5.2, delta);
        worldHolder.scale.setScalar(s);
      }

      arch.update(elapsed);
      particles.update(elapsed);
      for (const fn of currentWorld.updaters) {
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
      arch.update(0.8);
      particles.update(0.8);
      for (const fn of currentWorld.updaters) fn(0.8, 0.016);
      renderer.render(scene, camera);
    } else {
      tick();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      timers.forEach((id) => clearTimeout(id));
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      applyThemeRef.current = null;
      disposeObjectTree(scene);
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  if (!supported) {
    return (
      <div
        aria-hidden="true"
        className="immersive-env-fallback pointer-events-none fixed inset-0 z-0"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`immersive-env-layer pointer-events-none fixed inset-0 overflow-hidden transition-all duration-300 ${
        overrideTheme === 'auth' ? 'z-[45]' : 'z-0'
      }`}
    >
      <div ref={mountRef} className="h-full w-full" />
      <div
        className={`pointer-events-none absolute inset-0 transition-colors duration-500 ${
          overrideTheme === 'auth'
            ? 'bg-[radial-gradient(ellipse_62%_64%_at_50%_50%,rgba(6,24,16,0.34)_0%,rgba(5,18,12,0.58)_100%)]'
            : isDark
              ? 'bg-[radial-gradient(ellipse_78%_72%_at_50%_46%,rgba(5,20,14,0.16)_0%,rgba(4,16,11,0.48)_100%)]'
              : 'bg-[radial-gradient(ellipse_82%_76%_at_50%_48%,rgba(248,244,234,0.08)_0%,rgba(13,58,38,0.18)_100%)]'
        }`}
      />
    </div>
  );
};

export default ImmersiveEnvironment;
