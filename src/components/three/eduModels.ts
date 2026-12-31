import * as THREE from 'three';
import {
  createBookPageTexture,
  createBrushedMetalTexture,
  createCardFaceTexture,
  createGlobeTexture,
  createLeatherTexture,
  createMathBadgeTexture,
} from './proceduralTextures';

export interface AnimatedModelHandle {
  group: THREE.Group;
  update: (elapsed: number, delta: number, accentHex?: number) => void;
}

function makeBrassMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xd4ae5c,
    map: createBrushedMetalTexture(),
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
  });
}

function makeEmeraldLacquerMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x0f5132,
    map: createLeatherTexture('#0f5132'),
    metalness: 0.08,
    roughness: 0.48,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
  });
}

function makeVermilionMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xe34234,
    metalness: 0.1,
    roughness: 0.34,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
  });
}

function makeIvoryPaperMaterial(tex?: THREE.CanvasTexture): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xfbf8f0,
    map: tex,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
}

/**
 * 1. Opening Hardcover Book with articulated flipping pages, brass corners, and Vermilion bookmark.
 */
export function buildOpeningBook(): AnimatedModelHandle {
  const group = new THREE.Group();
  const coverMat = makeEmeraldLacquerMaterial();
  const brassMat = makeBrassMaterial();
  const vermilionMat = makeVermilionMaterial();
  const leftPageTex = createBookPageTexture('left');
  const rightPageTex = createBookPageTexture('right');
  const pageBlockMat = makeIvoryPaperMaterial();
  const leftPageMat = makeIvoryPaperMaterial(leftPageTex);
  const rightPageMat = makeIvoryPaperMaterial(rightPageTex);

  // Spine cradle
  const spineGeo = new THREE.CylinderGeometry(0.14, 0.14, 1.56, 20, 1, false, Math.PI * 0.5, Math.PI);
  const spine = new THREE.Mesh(spineGeo, coverMat);
  spine.rotation.x = Math.PI * 0.5;
  spine.rotation.z = Math.PI;
  spine.position.y = -0.02;
  group.add(spine);

  // Gold spine bands
  for (const z of [-0.46, 0, 0.46]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.012, 8, 24, Math.PI), brassMat);
    band.rotation.z = Math.PI;
    band.position.set(0, -0.02, z);
    group.add(band);
  }

  // Left & Right hardcover boards (angled open cleanly)
  const buildBoard = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.1, 0, 0);

    const board = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 1.56), coverMat);
    board.position.set(side * 0.58, -0.02, 0);
    board.castShadow = true;
    board.receiveShadow = true;
    pivot.add(board);

    // Brass corner protectors
    for (const cz of [-0.73, 0.73]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.14), brassMat);
      cap.position.set(side * 1.11, -0.02, cz);
      pivot.add(cap);
    }

    // Thick stacked pages block
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 1.44), pageBlockMat);
    block.position.set(side * 0.55, 0.07, 0);
    block.castShadow = true;
    block.receiveShadow = true;
    pivot.add(block);

    // Top printed face
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.04, 1.42),
      side === -1 ? leftPageMat : rightPageMat
    );
    face.rotation.x = -Math.PI * 0.5;
    face.position.set(side * 0.55, 0.135, 0);
    pivot.add(face);

    pivot.rotation.z = side * -0.18;
    return pivot;
  };

  const leftWing = buildBoard(-1);
  const rightWing = buildBoard(1);
  group.add(leftWing, rightWing);

  // Two articulated turning pages arcing realistically between right and left wings
  const turningPages: Array<{ pivot: THREE.Group; phase: number; mat: THREE.MeshStandardMaterial }> = [];
  for (let i = 0; i < 2; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.15 + i * 0.012, 0);
    const pgGeo = new THREE.PlaneGeometry(1.02, 1.4, 14, 1);
    // Shift pivot to spine edge
    pgGeo.translate(0.51, 0, 0);
    const posAttr = pgGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < posAttr.count; v++) {
      const x = posAttr.getX(v);
      posAttr.setY(v, Math.sin((x / 1.02) * Math.PI) * 0.08);
    }
    pgGeo.computeVertexNormals();
    const pgMat = makeIvoryPaperMaterial(i === 0 ? rightPageTex : leftPageTex);
    const mesh = new THREE.Mesh(pgGeo, pgMat);
    mesh.castShadow = true;
    pivot.add(mesh);
    group.add(pivot);
    turningPages.push({ pivot, phase: i * Math.PI, mat: pgMat });
  }

  // Vermilion silk ribbon bookmark draping out front
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.14, 0),
    new THREE.Vector3(0.06, 0.11, 0.55),
    new THREE.Vector3(0.11, -0.02, 0.85),
    new THREE.Vector3(0.14, -0.22, 0.98),
  ]);
  const ribbon = new THREE.Mesh(new THREE.TubeGeometry(ribbonCurve, 20, 0.024, 6, false), vermilionMat);
  group.add(ribbon);

  return {
    group,
    update(elapsed) {
      // Gentle breathing open/close cadence
      const openWave = 0.18 + Math.sin(elapsed * 0.9) * 0.05;
      leftWing.rotation.z = openWave;
      rightWing.rotation.z = -openWave;

      for (const tp of turningPages) {
        const cycle = (elapsed * 0.55 + tp.phase) % (Math.PI * 2);
        const norm = (Math.sin(cycle) + 1) * 0.5;
        // Smooth ease across spine from right wing (0) to left wing (PI)
        const eased = norm * norm * (3 - 2 * norm);
        tp.pivot.rotation.z = THREE.MathUtils.lerp(0.14, Math.PI - 0.14, eased);
      }
      group.rotation.y = Math.sin(elapsed * 0.35) * 0.24;
    },
  };
}

/**
 * 2. Rotating Graduation Cap (Mortarboard) with velvet skullcap, brass button, and swaying Vermilion tassel.
 */
export function buildGraduationCap(): AnimatedModelHandle {
  const group = new THREE.Group();
  const capMat = new THREE.MeshPhysicalMaterial({
    color: 0x10271d,
    roughness: 0.72,
    metalness: 0.05,
    sheen: 0.8,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0x286e4c),
  });
  const brassMat = makeBrassMaterial();
  const vermilionMat = makeVermilionMaterial();

  // Skullcap crown
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.42, 32), capMat);
  crown.position.y = -0.14;
  crown.castShadow = true;
  group.add(crown);

  // Brass headband trim ring
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.515, 0.02, 10, 40), brassMat);
  trim.rotation.x = Math.PI * 0.5;
  trim.position.y = -0.32;
  group.add(trim);

  // Beveled square mortarboard
  const shape = new THREE.Shape();
  const s = 0.76;
  shape.moveTo(-s, -s);
  shape.lineTo(s, -s);
  shape.lineTo(s, s);
  shape.lineTo(-s, s);
  shape.closePath();
  const boardGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 3,
  });
  boardGeo.center();
  const board = new THREE.Mesh(boardGeo, capMat);
  board.rotation.x = Math.PI * 0.5;
  board.rotation.z = Math.PI * 0.25;
  board.position.y = 0.12;
  board.castShadow = true;
  group.add(board);

  // Top brass button
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.06, 20), brassMat);
  btn.position.y = 0.19;
  group.add(btn);

  // Articulated swaying tassel cord + drop
  const tasselPivot = new THREE.Group();
  tasselPivot.position.set(0, 0.2, 0);
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.45, -0.02, 0.12),
    new THREE.Vector3(0.76, -0.06, 0.28),
    new THREE.Vector3(0.84, -0.42, 0.34),
  ]);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 18, 0.018, 8, false), vermilionMat);
  tasselPivot.add(cord);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.08, 16), brassMat);
  collar.position.set(0.84, -0.45, 0.34);
  tasselPivot.add(collar);

  const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.085, 0.28, 16), vermilionMat);
  brush.position.set(0.84, -0.62, 0.34);
  brush.castShadow = true;
  tasselPivot.add(brush);
  group.add(tasselPivot);

  return {
    group,
    update(elapsed) {
      group.rotation.y = elapsed * 0.55;
      group.rotation.x = Math.sin(elapsed * 0.8) * 0.12 + 0.14;
      group.rotation.z = Math.cos(elapsed * 0.65) * 0.08;
      tasselPivot.rotation.z = Math.sin(elapsed * 2.2) * 0.07;
      tasselPivot.rotation.x = Math.cos(elapsed * 1.8) * 0.05;
    },
  };
}

/**
 * 3. Glowing 3D Lightbulb with Lathe glass envelope, Edison brass base, and animated tungsten coil filament.
 */
export function buildGlowingBulb(isSoftware = false): AnimatedModelHandle {
  const group = new THREE.Group();
  const brassMat = makeBrassMaterial();

  // Lathe glass profile
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.005, 0.72),
    new THREE.Vector2(0.24, 0.68),
    new THREE.Vector2(0.42, 0.48),
    new THREE.Vector2(0.46, 0.24),
    new THREE.Vector2(0.36, 0.02),
    new THREE.Vector2(0.22, -0.18),
    new THREE.Vector2(0.21, -0.34),
  ];
  const glassGeo = new THREE.LatheGeometry(pts, 32);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8e7,
    roughness: 0.08,
    metalness: 0.0,
    transmission: isSoftware ? 0 : 0.88,
    transparent: true,
    opacity: isSoftware ? 0.34 : 0.92,
    ior: 1.5,
    thickness: 0.25,
    clearcoat: 1.0,
    depthWrite: false,
    emissive: 0xffc660,
    emissiveIntensity: 0.28,
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.renderOrder = 2;
  group.add(glass);

  // Inner glass stem
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.075, 0.42, 12),
    new THREE.MeshStandardMaterial({ color: 0xe6efe9, roughness: 0.3, transparent: true, opacity: 0.6 })
  );
  stem.position.y = -0.02;
  group.add(stem);

  // Helical glowing filament
  const coilPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const x = THREE.MathUtils.lerp(-0.18, 0.18, t);
    const y = 0.26 + Math.sin(t * Math.PI * 5) * 0.08 + Math.sin(t * Math.PI) * 0.06;
    const z = Math.cos(t * Math.PI * 5) * 0.045;
    coilPts.push(new THREE.Vector3(x, y, z));
  }
  const filamentMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a1,
    emissive: 0xffae2b,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const filament = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 32, 0.018, 6, false), filamentMat);
  group.add(filament);

  // Brass Edison screw base rings
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.026, 8, 28), brassMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = -0.37 - i * 0.065;
    group.add(ring);
  }
  const baseBody = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.28, 24), brassMat);
  baseBody.position.y = -0.46;
  group.add(baseBody);

  const contactCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 16, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: 0x162921, roughness: 0.55, metalness: 0.4 })
  );
  contactCap.position.y = -0.58;
  group.add(contactCap);

  const coreLight = new THREE.PointLight(0xffcb66, 2.2, 5.5, 2);
  coreLight.position.set(0, 0.26, 0);
  group.add(coreLight);

  return {
    group,
    update(elapsed) {
      const pulse = 0.85 + Math.sin(elapsed * 2.6) * 0.22 + Math.sin(elapsed * 5.2) * 0.06;
      filamentMat.emissiveIntensity = 1.85 * pulse;
      glassMat.emissiveIntensity = 0.22 * pulse;
      coreLight.intensity = 1.8 * pulse;
      group.rotation.y = elapsed * 0.35;
    },
  };
}

/**
 * 4. Sculpted Dual-Hemisphere 3D Neural Brain with glowing synaptic pathways and traveling pulses.
 */
export function buildNeuralBrain(): AnimatedModelHandle {
  const group = new THREE.Group();

  const lobeMat = new THREE.MeshPhysicalMaterial({
    color: 0x146c43,
    roughness: 0.32,
    metalness: 0.15,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
    emissive: 0x0b3b24,
    emissiveIntensity: 0.55,
  });

  const foldMat = new THREE.MeshPhysicalMaterial({
    color: 0x229963,
    roughness: 0.28,
    metalness: 0.22,
    emissive: 0x146c43,
    emissiveIntensity: 0.42,
  });

  // Left & Right hemisphere primary organic silhouettes built from sculpted overlapping gyri lobes
  const lobeSpecs: Array<[number, number, number, number, number, number]> = [
    [-0.36, 0.12, 0.16, 0.42, 0.44, 0.56],
    [-0.34, 0.06, -0.34, 0.38, 0.4, 0.46],
    [-0.44, -0.14, -0.02, 0.32, 0.28, 0.42],
    [0.36, 0.12, 0.16, 0.42, 0.44, 0.56],
    [0.34, 0.06, -0.34, 0.38, 0.4, 0.46],
    [0.44, -0.14, -0.02, 0.32, 0.28, 0.42],
  ];
  for (const [x, y, z, sx, sy, sz] of lobeSpecs) {
    const geo = new THREE.IcosahedronGeometry(1, 3);
    const mesh = new THREE.Mesh(geo, lobeMat);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    group.add(mesh);
  }

  // Brainstem + cerebellum base
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.44, 16), foldMat);
  stem.position.set(0, -0.52, -0.2);
  stem.rotation.x = 0.28;
  group.add(stem);

  // Brass neural orbit rings wrapping the brain
  const brassMat = makeBrassMaterial();
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.014, 10, 64), brassMat);
  ring1.rotation.x = Math.PI * 0.42;
  ring1.rotation.y = 0.25;
  group.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.01, 10, 64), makeVermilionMaterial());
  ring2.rotation.x = -Math.PI * 0.36;
  ring2.rotation.z = 0.55;
  group.add(ring2);

  // Synaptic fiber pathways across hemispheres
  const paths: THREE.CatmullRomCurve3[] = [];
  const curveSeeds = [
    [new THREE.Vector3(-0.62, 0.26, 0.28), new THREE.Vector3(-0.18, 0.58, 0.1), new THREE.Vector3(0.56, 0.3, -0.1)],
    [new THREE.Vector3(-0.56, -0.18, 0.34), new THREE.Vector3(0, 0.16, 0.66), new THREE.Vector3(0.58, -0.08, 0.3)],
    [new THREE.Vector3(0.54, 0.22, -0.45), new THREE.Vector3(0, 0.52, -0.55), new THREE.Vector3(-0.52, 0.18, -0.42)],
    [new THREE.Vector3(-0.65, 0.02, -0.12), new THREE.Vector3(-0.2, 0.34, 0.52), new THREE.Vector3(0.32, 0.48, 0.2)],
  ];
  const fiberMat = new THREE.MeshStandardMaterial({
    color: 0x86efac,
    emissive: 0x2fb073,
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });
  for (const pts of curveSeeds) {
    const curve = new THREE.CatmullRomCurve3(pts);
    paths.push(curve);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.014, 6, false), fiberMat);
    group.add(tube);
  }

  // Glowing neural sparks riding the pathways
  const sparkGeo = new THREE.SphereGeometry(0.055, 12, 10);
  const sparkMatEmerald = new THREE.MeshStandardMaterial({
    color: 0xdcfce7,
    emissive: 0x6ee7b7,
    emissiveIntensity: 2.2,
  });
  const sparkMatVermilion = new THREE.MeshStandardMaterial({
    color: 0xffe4e1,
    emissive: 0xe34234,
    emissiveIntensity: 2.2,
  });
  const sparks = paths.map((curve, idx) => {
    const mesh = new THREE.Mesh(sparkGeo, idx % 2 === 0 ? sparkMatEmerald : sparkMatVermilion);
    group.add(mesh);
    return { mesh, curve, speed: 0.38 + idx * 0.09, offset: idx * 0.25 };
  });

  return {
    group,
    update(elapsed, _delta, accentHex) {
      group.rotation.y = elapsed * 0.38;
      group.rotation.x = Math.sin(elapsed * 0.6) * 0.08;
      ring1.rotation.z = elapsed * 0.55;
      ring2.rotation.y = -elapsed * 0.42;

      const glowWave = 0.5 + Math.sin(elapsed * 2.1) * 0.2;
      lobeMat.emissiveIntensity = glowWave;
      if (accentHex) {
        sparkMatVermilion.emissive.setHex(accentHex);
      }

      for (const s of sparks) {
        const t = (elapsed * s.speed + s.offset) % 1;
        s.curve.getPoint(t, s.mesh.position);
        const pulse = 0.8 + Math.sin(elapsed * 6 + s.offset * 10) * 0.28;
        s.mesh.scale.setScalar(pulse);
      }
    },
  };
}

/**
 * 5. Tilted Academic Globe with Bottle Green/Ivory/Gold map texture, brass meridian arc, and turned pedestal.
 */
export function buildRotatingGlobe(): AnimatedModelHandle {
  const group = new THREE.Group();
  const brassMat = makeBrassMaterial();
  const globeTex = createGlobeTexture();

  // Pedestal base
  const basePts = [
    new THREE.Vector2(0.01, -1.04),
    new THREE.Vector2(0.54, -1.04),
    new THREE.Vector2(0.5, -0.94),
    new THREE.Vector2(0.32, -0.88),
    new THREE.Vector2(0.11, -0.78),
    new THREE.Vector2(0.08, -0.66),
    new THREE.Vector2(0.14, -0.62),
  ];
  const base = new THREE.Mesh(new THREE.LatheGeometry(basePts, 32), brassMat);
  base.castShadow = true;
  group.add(base);

  // Brass meridian C-arm
  const arm = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.036, 12, 48, Math.PI * 1.12), brassMat);
  arm.rotation.z = -Math.PI * 0.56;
  arm.position.y = 0.08;
  group.add(arm);

  // Tilted sphere pivot (23.4° Earth obliquity)
  const tiltPivot = new THREE.Group();
  tiltPivot.position.y = 0.08;
  tiltPivot.rotation.z = THREE.MathUtils.degToRad(23.4);
  group.add(tiltPivot);

  const axisPin = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.88, 12), brassMat);
  tiltPivot.add(axisPin);

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.74, 48, 32),
    new THREE.MeshPhysicalMaterial({
      map: globeTex,
      roughness: 0.28,
      metalness: 0.14,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    })
  );
  sphere.castShadow = true;
  tiltPivot.add(sphere);

  // Equatorial subtle orbiting gold ring
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.012, 8, 64), makeVermilionMaterial());
  orbit.rotation.x = Math.PI * 0.5;
  tiltPivot.add(orbit);

  return {
    group,
    update(elapsed) {
      sphere.rotation.y = elapsed * 0.42;
      orbit.rotation.z = -elapsed * 0.28;
      group.rotation.y = Math.sin(elapsed * 0.24) * 0.18;
    },
  };
}

/**
 * 6. Floating Spiral Notebook + Vermilion Hexagonal Pencil writing dynamically across ruled lines.
 */
export function buildWritingNotebook(): AnimatedModelHandle {
  const group = new THREE.Group();
  const coverMat = makeEmeraldLacquerMaterial();
  const brassMat = makeBrassMaterial();
  const notesTex = createBookPageTexture('notes');
  const paperMat = makeIvoryPaperMaterial(notesTex);

  // Cover & paper stack
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 1.9), coverMat);
  back.position.y = -0.05;
  back.castShadow = true;
  group.add(back);

  const pages = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.11, 1.82), makeIvoryPaperMaterial());
  pages.position.set(0.03, 0.03, 0);
  pages.receiveShadow = true;
  group.add(pages);

  const topSheet = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.8), paperMat);
  topSheet.rotation.x = -Math.PI * 0.5;
  topSheet.position.set(0.03, 0.088, 0);
  group.add(topSheet);

  // Spiral brass binding rings along left edge
  for (let i = 0; i < 10; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 18), brassMat);
    coil.position.set(-0.7, 0.02, -0.78 + i * 0.172);
    coil.rotation.y = Math.PI * 0.5;
    group.add(coil);
  }

  // Articulated hexagonal Vermilion pencil
  const pencil = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 1.24, 6), makeVermilionMaterial());
  shaft.position.y = 0.72;
  shaft.castShadow = true;
  pencil.add(shaft);

  const woodCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.052, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0xdfb98a, roughness: 0.78 })
  );
  woodCone.rotation.x = Math.PI;
  woodCone.position.y = 0.0;
  pencil.add(woodCone);

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.018, 0.075, 12),
    new THREE.MeshStandardMaterial({ color: 0x202724, roughness: 0.45, metalness: 0.35 })
  );
  tip.rotation.x = Math.PI;
  tip.position.y = -0.095;
  pencil.add(tip);

  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.14, 16), brassMat);
  ferrule.position.y = 1.38;
  pencil.add(ferrule);

  const eraser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.051, 0.051, 0.12, 16),
    new THREE.MeshStandardMaterial({ color: 0xe98c84, roughness: 0.85 })
  );
  eraser.position.y = 1.5;
  pencil.add(eraser);

  pencil.rotation.z = -0.45;
  pencil.rotation.x = 0.22;
  pencil.position.set(0.1, 0.22, 0.15);
  group.add(pencil);

  group.rotation.x = 0.42;
  group.rotation.y = -0.3;

  return {
    group,
    update(elapsed) {
      // Fluid cursive writing motion across lines
      const row = Math.floor((elapsed * 0.4) % 4);
      const lineSweep = (elapsed * 0.8) % 1;
      const targetX = THREE.MathUtils.lerp(-0.34, 0.48, lineSweep);
      const targetZ = -0.38 + row * 0.28 + Math.sin(elapsed * 14) * 0.025;
      pencil.position.x = THREE.MathUtils.damp(pencil.position.x, targetX, 8, 0.016);
      pencil.position.z = THREE.MathUtils.damp(pencil.position.z, targetZ, 8, 0.016);
      pencil.position.y = 0.22 + Math.abs(Math.sin(elapsed * 7)) * 0.025;
      group.rotation.y = -0.28 + Math.sin(elapsed * 0.4) * 0.14;
    },
  };
}

/**
 * 7. Sculpted 3D Luxury Academic Trophy with Lathe chalice, handles, marble plinth & crown gem.
 */
export function buildTrophy3D(): AnimatedModelHandle {
  const group = new THREE.Group();
  const brassMat = makeBrassMaterial();
  const marbleMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b3a24,
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });

  // Octagonal plinth base
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.34, 8), marbleMat);
  plinth.position.y = -0.78;
  plinth.castShadow = true;
  group.add(plinth);

  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.04), brassMat);
  plaque.position.set(0, -0.78, 0.56);
  group.add(plaque);

  // Turned chalice cup
  const cupPts = [
    new THREE.Vector2(0.01, -0.62),
    new THREE.Vector2(0.36, -0.6),
    new THREE.Vector2(0.28, -0.46),
    new THREE.Vector2(0.11, -0.34),
    new THREE.Vector2(0.14, -0.14),
    new THREE.Vector2(0.1, -0.02),
    new THREE.Vector2(0.42, 0.18),
    new THREE.Vector2(0.54, 0.52),
    new THREE.Vector2(0.58, 0.72),
    new THREE.Vector2(0.51, 0.72),
    new THREE.Vector2(0.45, 0.45),
    new THREE.Vector2(0.08, 0.14),
  ];
  const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 40), brassMat);
  cup.castShadow = true;
  group.add(cup);

  // Twin curved scroll handles
  for (const side of [-1, 1] as const) {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.46, 0.58, 0),
      new THREE.Vector3(side * 0.82, 0.64, 0),
      new THREE.Vector3(side * 0.84, 0.28, 0),
      new THREE.Vector3(side * 0.36, 0.16, 0),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 22, 0.042, 10, false), brassMat);
    handle.castShadow = true;
    group.add(handle);
  }

  // Floating emerald crystal octahedron hovering inside crown
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0x2fb073,
      emissive: 0x0f5132,
      emissiveIntensity: 0.7,
      roughness: 0.06,
      metalness: 0.25,
      clearcoat: 1.0,
    })
  );
  gem.position.y = 0.96;
  group.add(gem);

  return {
    group,
    update(elapsed, _delta, accentHex) {
      group.rotation.y = elapsed * 0.52;
      gem.rotation.y = -elapsed * 1.4;
      gem.position.y = 0.96 + Math.sin(elapsed * 2.4) * 0.07;
      if (accentHex) {
        (gem.material as THREE.MeshPhysicalMaterial).color.setHex(accentHex);
      }
    },
  };
}

/**
 * 8. Fanned 3D Quiz Question Cards floating with crisp perspective depth.
 */
export function buildQuizCardDeck(singleFlip = false): AnimatedModelHandle {
  const group = new THREE.Group();
  const brassMat = makeBrassMaterial();

  const specs = singleFlip
    ? [
        {
          kicker: 'ACTIVE RECALL',
          title: 'Key Concept',
          lines: ['Tap to flip card', 'with 3D spring depth', 'and instant feedback.'],
          accent: '#E34234',
          dark: true,
        },
      ]
    : [
        {
          kicker: 'QUESTION 01',
          title: 'Core Mastery',
          lines: ['A. Conceptual recall', 'B. Applied problem', 'C. Exam readiness'],
          accent: '#0F5132',
          dark: false,
        },
        {
          kicker: 'QUESTION 02',
          title: 'Smart Quiz',
          lines: ['Adaptive difficulty', 'Instant explanation', 'XP + streak reward'],
          accent: '#E34234',
          dark: true,
        },
        {
          kicker: 'QUESTION 03',
          title: 'Revision Deck',
          lines: ['Zero repeat questions', 'Grounded in PDFs', 'English & Tamil'],
          accent: '#C99838',
          dark: false,
        },
      ];

  const cards: THREE.Group[] = [];
  specs.forEach((spec, idx) => {
    const card = new THREE.Group();
    const frontTex = createCardFaceTexture({
      kicker: spec.kicker,
      title: spec.title,
      lines: spec.lines,
      accentHex: spec.accent,
      dark: spec.dark,
    });
    const backTex = createCardFaceTexture({
      kicker: 'ANSWER KEY',
      title: 'Verified Solution',
      lines: ['Clear step-by-step', 'reasoning saved to', 'your study progress.'],
      accentHex: '#F5C563',
      dark: !spec.dark,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.96, 0.04), brassMat);
    body.castShadow = true;
    card.add(body);

    const front = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 0.9),
      new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.45 })
    );
    front.position.z = 0.022;
    card.add(front);

    const back = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 0.9),
      new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.45 })
    );
    back.position.z = -0.022;
    back.rotation.y = Math.PI;
    card.add(back);

    if (!singleFlip) {
      const spread = idx - 1;
      card.position.set(spread * 0.48, spread * 0.06, -Math.abs(spread) * 0.24);
      card.rotation.y = -spread * 0.22;
      card.rotation.z = -spread * 0.07;
    }

    group.add(card);
    cards.push(card);
  });

  return {
    group,
    update(elapsed) {
      if (singleFlip) {
        const card = cards[0];
        card.rotation.y = elapsed * 0.85;
        card.rotation.x = Math.sin(elapsed * 1.1) * 0.14;
      } else {
        cards.forEach((c, idx) => {
          const spread = idx - 1;
          c.position.y = spread * 0.06 + Math.sin(elapsed * 1.4 + idx * 0.9) * 0.07;
          c.rotation.y = -spread * 0.22 + Math.sin(elapsed * 0.7 + idx * 0.6) * 0.1;
        });
        group.rotation.y = Math.sin(elapsed * 0.36) * 0.16;
      }
    },
  };
}

/**
 * 9. Study Groups 3D Orbital Profile Medallions connected by glowing brass arcs.
 */
export function buildStudyGroupProfiles(): AnimatedModelHandle {
  const group = new THREE.Group();
  const brassMat = makeBrassMaterial();
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.022, 10, 64), brassMat);
  coreRing.rotation.x = Math.PI * 0.38;
  group.add(coreRing);

  const hub = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.28, 1),
    new THREE.MeshPhysicalMaterial({
      color: 0x0f5132,
      emissive: 0x0a3b24,
      emissiveIntensity: 0.65,
      metalness: 0.35,
      roughness: 0.18,
      clearcoat: 0.9,
    })
  );
  group.add(hub);

  const nodes: THREE.Group[] = [];
  const colors = [0x0f5132, 0xe34234, 0xc99838, 0x198754];
  colors.forEach((col, i) => {
    const token = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 28), brassMat);
    disc.rotation.x = Math.PI * 0.5;
    token.add(disc);

    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.095, 24),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.2 })
    );
    inner.rotation.x = Math.PI * 0.5;
    token.add(inner);

    // Stylized silhouette head + shoulders pin on medallion
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.4 }));
    head.position.set(0, 0.045, 0.055);
    token.add(head);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.105, 0.09, 14), new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.45 }));
    body.position.set(0, -0.06, 0.055);
    token.add(body);

    const angle = (i / colors.length) * Math.PI * 2;
    token.position.set(Math.cos(angle) * 0.95, Math.sin(angle) * 0.4, Math.sin(angle) * 0.65);
    group.add(token);
    nodes.push(token);
  });

  return {
    group,
    update(elapsed) {
      hub.rotation.y = elapsed * 0.65;
      hub.rotation.x = elapsed * 0.3;
      coreRing.rotation.z = elapsed * 0.25;
      nodes.forEach((node, i) => {
        const angle = (i / nodes.length) * Math.PI * 2 + elapsed * 0.42;
        node.position.set(
          Math.cos(angle) * 0.95,
          Math.sin(angle * 2) * 0.24,
          Math.sin(angle) * 0.72
        );
        node.rotation.y = -angle * 0.25;
      });
    },
  };
}

/**
 * 10. Floating 3D Mathematical Medallions (π, Σ, ∞, Δ) orbiting gracefully around a hero scene.
 */
export function buildFloatingMathSymbols(): AnimatedModelHandle {
  const group = new THREE.Group();
  const brassMat = makeBrassMaterial();
  const specs = [
    { sym: 'π', bg: '#0F5132', fg: '#F8F6F0', r: 1.65, y: 0.7, phase: 0 },
    { sym: 'Σ', bg: '#E34234', fg: '#FCFBF7', r: 1.82, y: -0.25, phase: 1.7 },
    { sym: '∞', bg: '#163D2B', fg: '#F5C563', r: 1.55, y: 0.2, phase: 3.3 },
    { sym: 'Δ', bg: '#C99838', fg: '#0B2418', r: 1.74, y: -0.58, phase: 4.8 },
  ];

  const items = specs.map((s) => {
    const coin = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.055, 28), brassMat);
    rim.rotation.x = Math.PI * 0.5;
    coin.add(rim);

    const tex = createMathBadgeTexture(s.sym, s.bg, s.fg);
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36, metalness: 0.16 });
    const f1 = new THREE.Mesh(new THREE.CircleGeometry(0.205, 28), faceMat);
    f1.position.z = 0.03;
    const f2 = new THREE.Mesh(new THREE.CircleGeometry(0.205, 28), faceMat);
    f2.position.z = -0.03;
    f2.rotation.y = Math.PI;
    coin.add(f1, f2);

    group.add(coin);
    return { coin, spec: s };
  });

  return {
    group,
    update(elapsed) {
      for (const item of items) {
        const a = elapsed * 0.32 + item.spec.phase;
        item.coin.position.set(
          Math.cos(a) * item.spec.r,
          item.spec.y + Math.sin(elapsed * 1.4 + item.spec.phase) * 0.14,
          Math.sin(a) * (item.spec.r * 0.52)
        );
        item.coin.rotation.y = Math.sin(elapsed * 0.9 + item.spec.phase) * 0.5;
      }
    },
  };
}
