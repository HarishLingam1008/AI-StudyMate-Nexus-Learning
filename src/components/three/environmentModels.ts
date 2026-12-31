import * as THREE from 'three';
import type { NavSection } from '../../types/app';
import { createBrushedMetalTexture } from './proceduralTextures';
import { buildUniqueSceneWorld, type UniqueEnvSceneKey } from './sceneBuilders';

export type EnvThemeKey = UniqueEnvSceneKey;

export interface EnvThemePalette {
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  fog: number;
  fogDensity: number;
  rayColor: number;
  rimColor: number;
  accentColor: number;
  glassTint: number;
  floorTint: number;
}

export function getEnvThemeForNav(nav: NavSection): EnvThemeKey {
  switch (nav) {
    case 'overview':
      return 'dashboard';
    case 'tutor':
      return 'assistant';
    case 'mindmap':
      return 'mindmap';
    case 'audio':
      return 'audio';
    case 'library':
      return 'library';
    case 'pyq':
      return 'summary';
    case 'quizzes':
    case 'daily':
      return 'quiz';
    case 'flashcards':
      return 'flashcards';
    case 'analytics':
    case 'leaderboard':
    case 'subjects':
      return 'progress';
    case 'social':
      return 'social';
    case 'profile':
      return 'profile';
    case 'settings':
      return 'settings';
    case 'planner':
    case 'reminders':
    case 'evaluator':
    case 'image':
    case 'youtube':
    default:
      return 'planner';
  }
}

/**
 * Distinct per-page color moods preserving Bottle Green (#0F5132), Off-White (#F8F6F0),
 * Vermilion (#E34234), and subtle Antique Brass (#C99838) — never making every page dark green!
 */
export function getThemePalette(theme: EnvThemeKey, isDark: boolean): EnvThemePalette {
  if (isDark) {
    const darkMap: Record<EnvThemeKey, Partial<EnvThemePalette>> = {
      dashboard: { skyTop: 0x051811, skyMid: 0x104c32, skyHorizon: 0x082217, rayColor: 0x45d196, rimColor: 0x6ee7b7, accentColor: 0xe34234 },
      assistant: { skyTop: 0x061a1d, skyMid: 0x0c4948, skyHorizon: 0x082426, rayColor: 0x2dd4bf, rimColor: 0x99f6e4, accentColor: 0xf5c563 },
      mindmap: { skyTop: 0x061a16, skyMid: 0x124739, skyHorizon: 0x0a261f, rayColor: 0x5eead4, rimColor: 0x86efac, accentColor: 0xe34234 },
      audio: { skyTop: 0x19120c, skyMid: 0x3b2c1d, skyHorizon: 0x161c17, rayColor: 0xf5c563, rimColor: 0xfbbf24, accentColor: 0xe34234 },
      library: { skyTop: 0x17110b, skyMid: 0x352e20, skyHorizon: 0x0f2419, rayColor: 0xf0c980, rimColor: 0x86efac, accentColor: 0xe34234 },
      summary: { skyTop: 0x0a1c18, skyMid: 0x1e4a3d, skyHorizon: 0x142620, rayColor: 0xd1fae5, rimColor: 0x5eead4, accentColor: 0xf5c563 },
      quiz: { skyTop: 0x220f0d, skyMid: 0x4c211c, skyHorizon: 0x161d18, rayColor: 0xff8f82, rimColor: 0xf07a6d, accentColor: 0x2fb073 },
      flashcards: { skyTop: 0x1a150a, skyMid: 0x3c341a, skyHorizon: 0x0f251a, rayColor: 0xfde68a, rimColor: 0xf5c563, accentColor: 0xe34234 },
      progress: { skyTop: 0x081911, skyMid: 0x1a4830, skyHorizon: 0x1f2112, rayColor: 0xf5c563, rimColor: 0x6ee7b7, accentColor: 0xd4ae5c },
      social: { skyTop: 0x061c18, skyMid: 0x104d3e, skyHorizon: 0x09241e, rayColor: 0x5eead4, rimColor: 0x6ee7b7, accentColor: 0xe34234 },
      profile: { skyTop: 0x121614, skyMid: 0x213c30, skyHorizon: 0x1c1c16, rayColor: 0xf3d494, rimColor: 0x86efac, accentColor: 0xe34234 },
      settings: { skyTop: 0x0c1317, skyMid: 0x1b2e34, skyHorizon: 0x0e1d1b, rayColor: 0x99f6e4, rimColor: 0x94a3b8, accentColor: 0xc99838 },
      planner: { skyTop: 0x0b1615, skyMid: 0x163d3a, skyHorizon: 0x141d19, rayColor: 0xd9f2e6, rimColor: 0x5eead4, accentColor: 0xe34234 },
      auth: { skyTop: 0x061a12, skyMid: 0x134a30, skyHorizon: 0x291a12, rayColor: 0xffe4a8, rimColor: 0x5eead4, accentColor: 0xe34234 },
    };
    const p = darkMap[theme];
    return {
      skyTop: p.skyTop ?? 0x061810,
      skyMid: p.skyMid ?? 0x104c32,
      skyHorizon: p.skyHorizon ?? 0x082217,
      fog: p.skyHorizon ?? 0x082217,
      fogDensity: 0.032,
      rayColor: p.rayColor ?? 0x45d196,
      rimColor: p.rimColor ?? 0x6ee7b7,
      accentColor: p.accentColor ?? 0xe34234,
      glassTint: 0x78c8a0,
      floorTint: p.skyTop ?? 0x05140e,
    };
  }

  // Light Mode: Distinct luminous moods for every screen — warm ivory, sage, parchment, terracotta, champagne, seafoam, slate-silver!
  const lightMap: Record<EnvThemeKey, Partial<EnvThemePalette>> = {
    dashboard: { skyTop: 0x0f5132, skyMid: 0x68977e, skyHorizon: 0xeae3d1, rayColor: 0xfff1c9, rimColor: 0x2fb073, accentColor: 0xe34234, floorTint: 0x1f5e42 },
    assistant: { skyTop: 0x0b5250, skyMid: 0x68a5a1, skyHorizon: 0xe0ecea, rayColor: 0xd2fbf2, rimColor: 0x14b8a6, accentColor: 0xf5c563, floorTint: 0x185c58 },
    mindmap: { skyTop: 0x134e3e, skyMid: 0x73a692, skyHorizon: 0xe3eee7, rayColor: 0xd8f8e8, rimColor: 0x34d399, accentColor: 0xe34234, floorTint: 0x1b5e4c },
    audio: { skyTop: 0x5f3c1e, skyMid: 0xa68963, skyHorizon: 0xf0e5d1, rayColor: 0xffe8b5, rimColor: 0xd97706, accentColor: 0xe34234, floorTint: 0x4b3d2b },
    library: { skyTop: 0x3b311e, skyMid: 0x8d8267, skyHorizon: 0xeee5d5, rayColor: 0xfce7bc, rimColor: 0x0f5132, accentColor: 0xe34234, floorTint: 0x3d4b37 },
    summary: { skyTop: 0x1e5645, skyMid: 0x88ab9b, skyHorizon: 0xeff2ea, rayColor: 0xf6fbf0, rimColor: 0x2fb073, accentColor: 0xc99838, floorTint: 0x346151 },
    quiz: { skyTop: 0x7c2920, skyMid: 0xba7c6c, skyHorizon: 0xf2e3da, rayColor: 0xffe1d4, rimColor: 0xe34234, accentColor: 0x0f5132, floorTint: 0x5f2d25 },
    flashcards: { skyTop: 0x6f5318, skyMid: 0xbba46e, skyHorizon: 0xf2ead7, rayColor: 0xfff0c2, rimColor: 0xc99838, accentColor: 0x0f5132, floorTint: 0x524c2b },
    progress: { skyTop: 0x145234, skyMid: 0x99a87a, skyHorizon: 0xf1e8cf, rayColor: 0xfff0ba, rimColor: 0xd4ae5c, accentColor: 0xe34234, floorTint: 0x29563b },
    social: { skyTop: 0x0d5444, skyMid: 0x6aa395, skyHorizon: 0xe3efeb, rayColor: 0xd9f7ee, rimColor: 0x2fb073, accentColor: 0xe34234, floorTint: 0x1b5c4d },
    profile: { skyTop: 0x2d4a3a, skyMid: 0x8a9382, skyHorizon: 0xede6da, rayColor: 0xfaf0d2, rimColor: 0xc99838, accentColor: 0xe34234, floorTint: 0x3a4d40 },
    settings: { skyTop: 0x243b42, skyMid: 0x7d9499, skyHorizon: 0xe4ebed, rayColor: 0xe5f4f7, rimColor: 0x0f5132, accentColor: 0xc99838, floorTint: 0x2d444b },
    planner: { skyTop: 0x164c4a, skyMid: 0x7aa09d, skyHorizon: 0xe7eeea, rayColor: 0xeef9f4, rimColor: 0x0f5132, accentColor: 0xe34234, floorTint: 0x23524d },
    auth: { skyTop: 0x0d472c, skyMid: 0x6e856d, skyHorizon: 0xefe2c9, rayColor: 0xffeab8, rimColor: 0xf5c563, accentColor: 0xe34234, floorTint: 0x1a4b34 },
  };
  const p = lightMap[theme];
  return {
    skyTop: p.skyTop ?? 0x0f5132,
    skyMid: p.skyMid ?? 0x68977e,
    skyHorizon: p.skyHorizon ?? 0xeae3d1,
    fog: p.skyHorizon ?? 0xeae3d1,
    fogDensity: 0.025,
    rayColor: p.rayColor ?? 0xfff1c9,
    rimColor: p.rimColor ?? 0x2fb073,
    accentColor: p.accentColor ?? 0xe34234,
    glassTint: 0xe2efe8,
    floorTint: p.floorTint ?? 0x1f5e42,
  };
}

/**
 * Multi-stop atmospheric sky dome ShaderMaterial.
 */
export function createSkyDome(palette: EnvThemePalette): {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
} {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(palette.skyTop) },
      uMid: { value: new THREE.Color(palette.skyMid) },
      uHorizon: { value: new THREE.Color(palette.skyHorizon) },
      uAccent: { value: new THREE.Color(palette.accentColor) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uAccent;
      uniform float uTime;
      varying vec3 vWorldPos;

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);

        vec3 col = mix(uHorizon, uMid, smoothstep(0.18, 0.56, h));
        col = mix(col, uTop, smoothstep(0.5, 0.95, h));

        vec3 sunDir = normalize(vec3(0.55, 0.42, -0.72));
        float sunGlow = pow(max(dot(dir, sunDir), 0.0), 5.0);
        col += vec3(1.0, 0.94, 0.8) * sunGlow * 0.22;

        vec3 oppDir = normalize(vec3(-0.78, -0.18, -0.58));
        float oppGlow = pow(max(dot(dir, oppDir), 0.0), 4.0);
        col = mix(col, uAccent, oppGlow * 0.12);

        float shimmer = sin(dir.x * 5.0 + uTime * 0.22) * cos(dir.z * 4.0 - uTime * 0.16) * 0.014;
        col += vec3(shimmer);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(42, 32, 24), material);
  mesh.renderOrder = -10;
  return { mesh, material };
}

/**
 * Diagonal volumetric light shafts drifting gently across the chamber.
 */
export function createVolumetricRays(colorHex: number): {
  group: THREE.Group;
  materials: THREE.ShaderMaterial[];
  update: (elapsed: number) => void;
} {
  const group = new THREE.Group();
  const materials: THREE.ShaderMaterial[] = [];

  const rayConfigs = [
    { x: -6.5, y: 2.5, z: -10.5, w: 6.5, h: 22, rotZ: -0.46, alpha: 0.12 },
    { x: 4.8, y: 3.2, z: -12.0, w: 8.2, h: 24, rotZ: -0.38, alpha: 0.15 },
    { x: 0.2, y: 4.0, z: -14.5, w: 10.0, h: 26, rotZ: -0.52, alpha: 0.1 },
  ];

  for (let i = 0; i < rayConfigs.length; i++) {
    const cfg = rayConfigs[i];
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(colorHex) },
        uAlpha: { value: cfg.alpha },
        uTime: { value: i * 1.9 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uAlpha;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float beamX = pow(max(sin(vUv.x * 3.14159265), 0.0), 2.4);
          float fadeY = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
          float breathe = 0.78 + 0.22 * sin(uTime * 0.55 + vUv.y * 2.5);
          gl_FragColor = vec4(uColor, beamX * fadeY * uAlpha * breathe);
        }
      `,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(cfg.w, cfg.h), mat);
    plane.position.set(cfg.x, cfg.y, cfg.z);
    plane.rotation.z = cfg.rotZ;
    plane.renderOrder = -2;
    group.add(plane);
    materials.push(mat);
  }

  return {
    group,
    materials,
    update(elapsed: number) {
      for (let i = 0; i < materials.length; i++) {
        materials[i].uniforms.uTime.value = elapsed + i * 2.1;
      }
      group.rotation.z = Math.sin(elapsed * 0.08) * 0.025;
    },
  };
}

/**
 * Architectural translucent beveled gallery rings, frosted wing slabs & horizon floor tinted per page.
 */
export function buildArchitecturalBackdrop(
  isSoftware: boolean,
  isDark: boolean,
  floorTint: number
): {
  group: THREE.Group;
  update: (elapsed: number) => void;
} {
  const group = new THREE.Group();
  const metalTex = createBrushedMetalTexture();
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: isDark ? 0xd9b566 : 0xc99c3c,
    map: metalTex,
    metalness: 0.9,
    roughness: 0.26,
    clearcoat: 0.35,
  });
  const frostedMat = new THREE.MeshPhysicalMaterial({
    color: floorTint,
    metalness: 0.14,
    roughness: 0.34,
    transparent: true,
    opacity: isDark ? 0.22 : 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const ringRadii = [8.2, 11.4, 15.0];
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < ringRadii.length; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(ringRadii[i], i === 0 ? 0.055 : 0.04, 10, isSoftware ? 48 : 80),
      i === 1 ? brassMat : frostedMat
    );
    ring.position.set(0, -0.4, -10.5 - i * 2.8);
    ring.rotation.x = 0.22 + i * 0.11;
    ring.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.24;
    group.add(ring);
    rings.push(ring);
  }

  const panelCoords = [
    { x: -10.8, y: 2.2, z: -11.5, w: 3.4, h: 5.2, ry: 0.42 },
    { x: 10.6, y: -1.4, z: -10.8, w: 3.8, h: 4.8, ry: -0.46 },
    { x: -7.8, y: -3.2, z: -13.2, w: 2.8, h: 3.6, ry: 0.35 },
    { x: 8.2, y: 3.6, z: -13.8, w: 3.0, h: 3.8, ry: -0.32 },
  ];
  const panelGeo = new THREE.BoxGeometry(1, 1, 0.08);
  const glassPanels: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
  for (let i = 0; i < panelCoords.length; i++) {
    const c = panelCoords[i];
    const panel = new THREE.Mesh(panelGeo, frostedMat);
    panel.scale.set(c.w, c.h, 1);
    panel.position.set(c.x, c.y, c.z);
    panel.rotation.set(0.08, c.ry, i % 2 === 0 ? 0.12 : -0.1);
    group.add(panel);
    glassPanels.push({ mesh: panel, baseY: c.y, phase: i * 1.4 });
  }

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60, 1, 1),
    new THREE.MeshStandardMaterial({
      color: floorTint,
      roughness: 0.86,
      metalness: 0.18,
      transparent: true,
      opacity: isDark ? 0.34 : 0.12,
    })
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, -6.2, -10);
  floor.receiveShadow = true;
  group.add(floor);

  return {
    group,
    update(elapsed: number) {
      rings[0].rotation.z = elapsed * 0.04;
      rings[1].rotation.z = -elapsed * 0.028;
      rings[2].rotation.z = elapsed * 0.02;
      for (const p of glassPanels) {
        p.mesh.position.y = p.baseY + Math.sin(elapsed * 0.35 + p.phase) * 0.35;
      }
    },
  };
}

/**
 * Instanced luminous knowledge motes drifting gently across depth layers.
 */
export function buildAmbientParticles(count: number, isSoftware: boolean): {
  mesh: THREE.InstancedMesh;
  update: (elapsed: number) => void;
} {
  const geo = new THREE.OctahedronGeometry(0.06, isSoftware ? 0 : 1);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x34d399,
    emissiveIntensity: 0.5,
    roughness: 0.22,
    metalness: 0.35,
    transparent: true,
    opacity: 0.72,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const palette = [
    new THREE.Color(0x6ee7b7),
    new THREE.Color(0xf5c563),
    new THREE.Color(0xfbf5e6),
    new THREE.Color(0xf06e62),
  ];
  const seeds = new Float32Array(count * 5);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
    const radius = 5.4 + Math.random() * 11.2;
    seeds[i * 5 + 0] = Math.cos(angle) * radius;
    seeds[i * 5 + 1] = (Math.random() - 0.5) * 11.0;
    seeds[i * 5 + 2] = -2.5 - Math.random() * 13.0;
    seeds[i * 5 + 3] = 0.2 + Math.random() * 0.42;
    seeds[i * 5 + 4] = 0.52 + Math.random() * 1.05;

    dummy.position.set(seeds[i * 5 + 0], seeds[i * 5 + 1], seeds[i * 5 + 2]);
    dummy.scale.setScalar(seeds[i * 5 + 4]);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, palette[i % palette.length]);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();

  return {
    mesh,
    update(elapsed: number) {
      for (let i = 0; i < count; i++) {
        const bx = seeds[i * 5 + 0];
        const by = seeds[i * 5 + 1];
        const bz = seeds[i * 5 + 2];
        const sp = seeds[i * 5 + 3];
        const sc = seeds[i * 5 + 4];
        dummy.position.set(
          bx + Math.sin(elapsed * sp + i) * 0.42,
          by + Math.cos(elapsed * sp * 0.8 + i * 0.7) * 0.56,
          bz
        );
        dummy.rotation.set(elapsed * sp, elapsed * sp * 0.7, 0);
        dummy.scale.setScalar(sc * (0.85 + 0.15 * Math.sin(elapsed * 1.8 + i)));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

export { buildUniqueSceneWorld as buildThemeComposition };
