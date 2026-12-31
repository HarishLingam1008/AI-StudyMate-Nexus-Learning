import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

let cachedIsSoftwareGl: boolean | null = null;
let cachedHasWebGL: boolean | null = null;

/**
 * Probes WebGL2 support once and caches result.
 */
export function isWebGLSupported(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (cachedHasWebGL !== null) return cachedHasWebGL;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    cachedHasWebGL = Boolean(gl);
    if (gl && 'getExtension' in gl) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    cachedHasWebGL = false;
  }
  return cachedHasWebGL;
}

/**
 * Detects software WebGL (SwiftShader, llvmpipe, WARP) from the GPU renderer string.
 * Used strictly for rendering cost (pixel ratio, shadows, antialias, frame pacing) — never content.
 */
export function isSoftwareWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true;
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) {
      cachedIsSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    cachedIsSoftwareGl = true;
  }
  return cachedIsSoftwareGl;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isCoarsePointer(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(pointer: coarse)').matches;
}

/**
 * Creates a balanced WebGLRenderer tuned for crisp desktop + mobile Android GPU performance.
 */
export function createStudioRenderer(opts: {
  alpha?: boolean;
  isSoftware: boolean;
}): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !opts.isSoftware,
    alpha: opts.alpha ?? true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const maxDpr = isCoarsePointer() ? 1.75 : 2;
  renderer.setPixelRatio(opts.isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.shadowMap.enabled = !opts.isSoftware;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (opts.alpha) {
    renderer.setClearColor(0x000000, 0);
  }
  return renderer;
}

/**
 * Populates a zero-dependency procedural studio reflection environment via RoomEnvironment.
 */
export function setupStudioEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  pmrem.dispose();
  return envTarget.texture;
}

export type StudioAccentTone = 'emerald' | 'brass' | 'vermilion';

export const ACCENT_COLORS: Record<
  StudioAccentTone,
  { rim: number; glow: number; hex: string }
> = {
  emerald: { rim: 0x2fb073, glow: 0x0f5132, hex: '#2FB073' },
  brass: { rim: 0xf5c563, glow: 0xc99838, hex: '#F5C563' },
  vermilion: { rim: 0xff6b5d, glow: 0xe34234, hex: '#E34234' },
};

export interface StudioLightRig {
  keyLight: THREE.DirectionalLight;
  fillLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  accentLight: THREE.PointLight;
  setAccent: (tone: StudioAccentTone) => void;
}

/**
 * Cinematic 3-point warm/cool studio lighting rig with dramatic rim highlight inspired by luxury product films.
 */
export function createStudioLights(
  scene: THREE.Scene,
  tone: StudioAccentTone = 'emerald',
  isSoftware = false
): StudioLightRig {
  const hemiLight = new THREE.HemisphereLight(0xf6f3ea, 0x0e2a1e, 0.85);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4df, 2.35);
  keyLight.position.set(4.5, 6.2, 5.2);
  if (!isSoftware) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 20;
    const d = 4.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xd4eee2, 0.9);
  fillLight.position.set(-4.8, 2.2, 3.6);
  scene.add(fillLight);

  const rimColor = ACCENT_COLORS[tone].rim;
  const rimLight = new THREE.DirectionalLight(rimColor, 1.9);
  rimLight.position.set(-3.2, 3.6, -4.6);
  scene.add(rimLight);

  const accentLight = new THREE.PointLight(0xe34234, 1.25, 10, 2);
  accentLight.position.set(2.8, 0.8, 2.2);
  scene.add(accentLight);

  return {
    keyLight,
    fillLight,
    rimLight,
    hemiLight,
    accentLight,
    setAccent(nextTone: StudioAccentTone) {
      const cfg = ACCENT_COLORS[nextTone];
      rimLight.color.setHex(cfg.rim);
      accentLight.color.setHex(nextTone === 'vermilion' ? 0xff7062 : nextTone === 'brass' ? 0xf5c563 : 0x2fb073);
    },
  };
}

/**
 * Schedules the next software-WebGL tick safely after GPU commands finish drawing.
 */
export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  registerTimer: (id: number) => void
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext | null;
  if (!gl || typeof gl.fenceSync !== 'function') {
    registerTimer(window.setTimeout(cb, 85));
    return;
  }
  try {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (!sync) {
        registerTimer(window.setTimeout(cb, 85));
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        registerTimer(window.setTimeout(poll, 8));
      } else {
        gl.deleteSync(sync);
        registerTimer(window.setTimeout(cb, 80));
      }
    };
    registerTimer(window.setTimeout(poll, 8));
  } catch {
    registerTimer(window.setTimeout(cb, 85));
  }
}

/**
 * Recursively disposes geometries, materials, and textures owned by an Object3D subtree.
 */
export function disposeObjectTree(root: THREE.Object3D): void {
  const seenGeos = new Set<THREE.BufferGeometry>();
  const seenMats = new Set<THREE.Material>();
  const seenTexs = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !seenGeos.has(mesh.geometry)) {
      seenGeos.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mats = mesh.material
      ? Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material]
      : [];
    for (const mat of mats) {
      if (seenMats.has(mat)) continue;
      seenMats.add(mat);
      const record = mat as unknown as Record<string, unknown>;
      for (const key of Object.keys(record)) {
        const val = record[key];
        if (val instanceof THREE.Texture && !seenTexs.has(val)) {
          seenTexs.add(val);
          val.dispose();
        }
      }
      mat.dispose();
    }
  });
}

// Reusable zero-GC math helpers shared across animation loops
export const _vec3A = new THREE.Vector3();
export const _vec3B = new THREE.Vector3();
export const _colorA = new THREE.Color();
