import * as THREE from 'three';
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
import { createBookPageTexture, createBrushedMetalTexture } from './proceduralTextures';

/* =========================================================================
 * Shared PBR Material Factories (distinct roughness/metalness per surface)
 * ========================================================================= */

function brassMat(metalTex?: THREE.CanvasTexture): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xd9b15f,
    map: metalTex,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.45,
    clearcoatRoughness: 0.16,
  });
}

function emeraldMat(roughness = 0.36): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x0f5132,
    metalness: 0.12,
    roughness,
    clearcoat: 0.42,
    clearcoatRoughness: 0.24,
  });
}

function vermilionMat(roughness = 0.32): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xe34234,
    metalness: 0.1,
    roughness,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
  });
}

function ivoryMat(roughness = 0.72): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xf8f4ea,
    metalness: 0.0,
    roughness,
  });
}

function frostedGlassMat(tintHex: number, isSoftware: boolean, opacity = 0.32): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: tintHex,
    metalness: 0.05,
    roughness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    ior: 1.52,
    thickness: isSoftware ? 0 : 0.8,
    transmission: isSoftware ? 0 : 0.78,
    transparent: true,
    opacity: isSoftware ? opacity : 0.86,
    depthWrite: false,
  });
}

/* =========================================================================
 * Custom Composite Educational 3D Prop Builders (3–12 parts each)
 * ========================================================================= */

/** 3D Optical Glass Sphere with brushed brass orbital bezel & glowing core crystal */
export function buildGlassCrystalOrb(radius: number, tintHex: number, isSoftware: boolean): THREE.Group {
  const g = new THREE.Group();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius, isSoftware ? 16 : 26, isSoftware ? 12 : 20),
    frostedGlassMat(tintHex, isSoftware, 0.3)
  );
  sphere.renderOrder = 2;
  g.add(sphere);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.16, Math.max(0.015, radius * 0.032), 10, 36),
    brassMat()
  );
  ring.rotation.x = Math.PI * 0.38;
  g.add(ring);

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(radius * 0.25, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: 0x34d399,
      emissiveIntensity: 0.7,
      metalness: 0.35,
      roughness: 0.2,
    })
  );
  g.add(core);
  return g;
}

/** 3D Interconnected Neural Network Cluster with glowing nodes & synaptic tubes */
function buildNeuralNetworkCluster(): AnimatedModelHandle {
  const group = new THREE.Group();
  const nodes: THREE.Vector3[] = [
    new THREE.Vector3(-1.3, 0.9, 0.2),
    new THREE.Vector3(-0.3, 1.3, -0.3),
    new THREE.Vector3(0.9, 0.8, 0.3),
    new THREE.Vector3(-0.9, -0.2, -0.4),
    new THREE.Vector3(0.1, 0.1, 0.4),
    new THREE.Vector3(1.2, -0.3, -0.2),
    new THREE.Vector3(-0.6, -1.1, 0.3),
    new THREE.Vector3(0.6, -1.0, -0.3),
  ];

  const nodeMatA = new THREE.MeshStandardMaterial({
    color: 0x5eead4,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.3,
  });
  const nodeMatB = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xc99838,
    emissiveIntensity: 0.75,
    roughness: 0.22,
    metalness: 0.45,
  });
  const nodeMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const m = new THREE.Mesh(
      new THREE.IcosahedronGeometry(i === 4 ? 0.22 : 0.14, 1),
      i % 2 === 0 ? nodeMatA : nodeMatB
    );
    m.position.copy(nodes[i]);
    group.add(m);
    nodeMeshes.push(m);
  }

  const edges: Array<[number, number]> = [
    [0, 1], [1, 2], [0, 3], [0, 4], [1, 4], [2, 4], [2, 5],
    [3, 4], [4, 5], [3, 6], [4, 6], [4, 7], [5, 7], [6, 7],
  ];
  const tubeMat = new THREE.MeshStandardMaterial({
    color: 0x99f6e4,
    emissive: 0x0f766e,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.65,
    roughness: 0.3,
  });
  for (const [a, b] of edges) {
    const curve = new THREE.LineCurve3(nodes[a], nodes[b]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 1, 0.022, 6, false), tubeMat));
  }

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.024, 8, 48), brassMat());
  ring.rotation.x = Math.PI * 0.42;
  group.add(ring);

  return {
    group,
    update(elapsed) {
      group.rotation.y = elapsed * 0.24;
      group.rotation.x = Math.sin(elapsed * 0.35) * 0.16;
      for (let i = 0; i < nodeMeshes.length; i++) {
        const s = 0.88 + Math.sin(elapsed * 2.1 + i * 0.9) * 0.16;
        nodeMeshes[i].scale.setScalar(s);
      }
      ring.rotation.z = -elapsed * 0.35;
    },
  };
}

/** 3D Acoustic Equalizer Rings & Studio Condenser Microphone for Audio Notes */
function buildAudioVisualizer3D(): AnimatedModelHandle {
  const group = new THREE.Group();
  const metal = brassMat(createBrushedMetalTexture());
  const green = emeraldMat(0.32);

  // Microphone body
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.95, 20), green);
  body.position.y = -0.25;
  group.add(body);

  const grille = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), metal);
  grille.position.y = 0.36;
  group.add(grille);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.032, 8, 28), vermilionMat());
  band.rotation.x = Math.PI * 0.5;
  band.position.y = 0.15;
  group.add(band);

  // Orbiting sound wave equalizer bars
  const bars: THREE.Mesh[] = [];
  const barMat = new THREE.MeshStandardMaterial({
    color: 0xf5c563,
    emissive: 0xd97706,
    emissiveIntensity: 0.42,
    metalness: 0.65,
    roughness: 0.28,
  });
  const count = 12;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.72, 0.11), barMat);
    bar.position.set(Math.cos(angle) * 1.15, 0, Math.sin(angle) * 1.15);
    bar.lookAt(0, 0, 0);
    group.add(bar);
    bars.push(bar);
  }

  return {
    group,
    update(elapsed) {
      group.rotation.y = elapsed * 0.28;
      for (let i = 0; i < bars.length; i++) {
        const wave = 0.45 + Math.abs(Math.sin(elapsed * 2.8 + i * 0.55)) * 1.15;
        bars[i].scale.y = wave;
      }
    },
  };
}

/** 3D Library Arch & Shelf Stack with multicolored Emerald/Ivory/Vermilion books */
function buildLibraryBookshelfArch(): AnimatedModelHandle {
  const group = new THREE.Group();
  const brass = brassMat(createBrushedMetalTexture());
  const eMat = emeraldMat(0.45);
  const vMat = vermilionMat(0.36);
  const iMat = ivoryMat(0.75);

  // Grand arched library frame
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 12, 36, Math.PI), brass);
  arch.position.y = 0.35;
  group.add(arch);

  for (const sx of [-1.45, 1.45]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 1.9, 14), brass);
    pillar.position.set(sx, -0.6, 0);
    group.add(pillar);
  }

  // Two floating wooden-brass shelves populated with angled 3D books
  for (let s = 0; s < 2; s++) {
    const sy = -0.25 - s * 0.72;
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.08, 0.65), eMat);
    shelf.position.y = sy;
    group.add(shelf);

    for (let b = 0; b < 6; b++) {
      const h = 0.46 + ((b + s) % 3) * 0.08;
      const mat = b % 3 === 0 ? eMat : b % 3 === 1 ? vMat : iMat;
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, 0.46), mat);
      book.position.set(-0.92 + b * 0.36, sy + 0.04 + h * 0.5, 0);
      book.rotation.z = b === 5 ? -0.18 : 0;
      group.add(book);
    }
  }

  return {
    group,
    update(elapsed) {
      group.rotation.y = Math.sin(elapsed * 0.22) * 0.22;
    },
  };
}

/** 3D Cascading PDF Document Folios with animated paper wave & Vermilion badge */
function buildPdfDocumentStack(): AnimatedModelHandle {
  const group = new THREE.Group();
  const pageTex = createBookPageTexture('right');
  const notesTex = createBookPageTexture('notes');
  const vMat = vermilionMat(0.3);
  const eMat = emeraldMat(0.38);

  const sheets: Array<{ g: THREE.Group; baseY: number; phase: number }> = [];
  for (let i = 0; i < 4; i++) {
    const pg = new THREE.Group();
    const geo = new THREE.PlaneGeometry(1.12, 1.48, 8, 8);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < pos.count; v++) {
      pos.setZ(v, Math.sin(pos.getX(v) * 2.2 + pos.getY(v) * 1.4) * 0.05);
    }
    geo.computeVertexNormals();
    const sheet = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color: 0xfbf7ee,
        map: i % 2 === 0 ? pageTex : notesTex,
        roughness: 0.78,
        side: THREE.DoubleSide,
      })
    );
    pg.add(sheet);

    // Red PDF corner ribbon tab
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.04), i % 2 === 0 ? vMat : eMat);
    tab.position.set(-0.32, 0.65, 0.03);
    pg.add(tab);

    pg.position.set((i - 1.5) * 0.7, (i % 2 === 0 ? 0.3 : -0.3), -i * 0.38);
    pg.rotation.set(-0.18, (i - 1.5) * 0.28, (i % 2 === 0 ? -1 : 1) * 0.1);
    group.add(pg);
    sheets.push({ g: pg, baseY: pg.position.y, phase: i * 1.25 });
  }

  return {
    group,
    update(elapsed) {
      for (const s of sheets) {
        s.g.position.y = s.baseY + Math.sin(elapsed * 0.9 + s.phase) * 0.18;
        s.g.rotation.x = -0.15 + Math.cos(elapsed * 0.6 + s.phase) * 0.09;
      }
      group.rotation.y = Math.sin(elapsed * 0.22) * 0.18;
    },
  };
}

/** 3D Layered Glass Summary Panels & Glowing Knowledge Connectors */
function buildSummaryKnowledgePanels(isSoftware: boolean): AnimatedModelHandle {
  const group = new THREE.Group();
  const glass = frostedGlassMat(0xeef6f0, isSoftware, 0.34);
  const brass = brassMat();
  const panels: THREE.Group[] = [];
  const lineMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x0f5132,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  for (let i = 0; i < 3; i++) {
    const p = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.05, 0.06), glass);
    p.add(plate);

    // Beveled frame strips (top/bottom)
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.05, 0.09), brass);
    trim.position.y = 0.53;
    p.add(trim);

    // Highlighted bullet bars inside glass pane
    for (let r = 0; r < 3; r++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(r === 0 ? 0.92 : 1.18, 0.075, 0.08),
        r === 0 ? vermilionMat(0.35) : lineMat
      );
      bar.position.set(-0.08, 0.22 - r * 0.24, 0.03);
      p.add(bar);
    }

    p.position.set((i - 1) * 0.42, (i - 1) * 0.28, -i * 0.65);
    p.rotation.y = -0.26 + i * 0.14;
    group.add(p);
    panels.push(p);
  }

  // Knowledge prism orbiting above panels
  const prism = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0xf5c563,
      metalness: 0.4,
      roughness: 0.15,
      clearcoat: 1.0,
    })
  );
  prism.position.set(0.95, 1.05, 0.25);
  group.add(prism);

  return {
    group,
    update(elapsed) {
      for (let i = 0; i < panels.length; i++) {
        panels[i].position.y = (i - 1) * 0.28 + Math.sin(elapsed * 0.75 + i * 1.1) * 0.12;
      }
      prism.rotation.y = elapsed * 0.7;
      prism.rotation.x = Math.sin(elapsed * 0.5) * 0.3;
      group.rotation.y = Math.sin(elapsed * 0.2) * 0.16;
    },
  };
}

/** 3D Analog Exam Clock with moving brass minute & hour hands */
function buildExamClock3D(): AnimatedModelHandle {
  const group = new THREE.Group();
  const brass = brassMat(createBrushedMetalTexture());
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.09, 14, 42), brass);
  group.add(rim);

  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.12, 32), ivoryMat(0.45));
  dial.rotation.x = Math.PI * 0.5;
  group.add(dial);

  // Twin bell crowns + Vermilion striker knob
  for (const sx of [-0.62, 0.62]) {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), vermilionMat(0.26));
    bell.position.set(sx, 0.96, 0);
    bell.rotation.z = sx > 0 ? -0.48 : 0.48;
    group.add(bell);
  }
  const topBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 14), brass);
  topBtn.position.set(0, 1.05, 0);
  group.add(topBtn);

  // 12 hour markers
  const markerMat = emeraldMat(0.35);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.05, i % 3 === 0 ? 0.18 : 0.11, 0.04), markerMat);
    tick.position.set(Math.sin(a) * 0.72, Math.cos(a) * 0.72, 0.08);
    tick.rotation.z = -a;
    group.add(tick);
  }

  // Animated clock hands
  const minPivot = new THREE.Group();
  minPivot.position.z = 0.09;
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.03), vermilionMat(0.3));
  minHand.position.y = 0.25;
  minPivot.add(minHand);
  group.add(minPivot);

  const hourPivot = new THREE.Group();
  hourPivot.position.z = 0.1;
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.4, 0.03), emeraldMat(0.3));
  hourHand.position.y = 0.15;
  hourPivot.add(hourHand);
  group.add(hourPivot);

  return {
    group,
    update(elapsed) {
      minPivot.rotation.z = -elapsed * 0.9;
      hourPivot.rotation.z = -elapsed * 0.14;
      group.rotation.y = Math.sin(elapsed * 0.35) * 0.28;
    },
  };
}

/** 3D Gold Achievement Medal with silk Bottle Green & Vermilion ribbon */
function buildMedal3D(): AnimatedModelHandle {
  const group = new THREE.Group();
  const brass = brassMat(createBrushedMetalTexture());
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.11, 32), brass);
  disc.rotation.x = Math.PI * 0.5;
  group.add(disc);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 10, 32), emeraldMat(0.32));
  innerRing.position.z = 0.055;
  group.add(innerRing);

  // Embossed 5-point star center
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.36 : 0.16;
    const a = (i / 10) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  const star = new THREE.Mesh(
    new THREE.ExtrudeGeometry(starShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }),
    vermilionMat(0.28)
  );
  star.position.z = 0.04;
  group.add(star);

  // Twin V-shaped ribbon straps
  for (const sx of [-1, 1]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.15, 0.05), emeraldMat(0.52));
    strap.position.set(sx * 0.34, 1.04, -0.02);
    strap.rotation.z = sx * -0.32;
    group.add(strap);
  }

  return {
    group,
    update(elapsed) {
      group.rotation.y = Math.sin(elapsed * 0.6) * 0.55;
      group.rotation.z = Math.sin(elapsed * 0.4) * 0.08;
    },
  };
}

/** 3D Concentric Progress Rings & Orbiting Extruded Stars */
function buildProgressRings3D(): AnimatedModelHandle {
  const group = new THREE.Group();
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.09, 14, 48, Math.PI * 1.55), emeraldMat(0.3));
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.075, 14, 44, Math.PI * 1.3), vermilionMat(0.28));
  const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.06, 12, 38, Math.PI * 1.75), brassMat());
  group.add(r1, r2, r3);

  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.2 : 0.09;
    const a = (i / 10) * Math.PI * 2;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015 });
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xfde08d,
    emissive: 0xc99838,
    emissiveIntensity: 0.5,
    metalness: 0.85,
    roughness: 0.2,
  });
  const stars: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(starGeo, starMat);
    const a = (i / 4) * Math.PI * 2;
    s.position.set(Math.cos(a) * 1.48, Math.sin(a) * 1.48, 0.1);
    group.add(s);
    stars.push(s);
  }

  return {
    group,
    update(elapsed) {
      r1.rotation.z = elapsed * 0.42;
      r2.rotation.z = -elapsed * 0.58;
      r3.rotation.z = elapsed * 0.72;
      group.rotation.y = Math.sin(elapsed * 0.25) * 0.35;
      for (let i = 0; i < stars.length; i++) {
        stars[i].rotation.y = elapsed * 1.4 + i;
      }
    },
  };
}

/** 3D Speech Bubble Communication Icons for Study Groups */
function buildSpeechBubbles3D(): AnimatedModelHandle {
  const group = new THREE.Group();
  const configs = [
    { x: -0.55, y: 0.38, z: 0.18, mat: emeraldMat(0.32), dotColor: 0xf8f4ea },
    { x: 0.52, y: -0.32, z: -0.12, mat: vermilionMat(0.28), dotColor: 0xfff3e0 },
  ];
  const bubbles: THREE.Group[] = [];
  for (let i = 0; i < configs.length; i++) {
    const c = configs[i];
    const b = new THREE.Group();
    const shape = new THREE.Shape();
    const w = 0.72;
    const h = 0.44;
    const r = 0.16;
    shape.moveTo(-w + r, -h);
    shape.lineTo(w - r, -h);
    shape.quadraticCurveTo(w, -h, w, -h + r);
    shape.lineTo(w, h - r);
    shape.quadraticCurveTo(w, h, w - r, h);
    shape.lineTo(-w + r, h);
    shape.quadraticCurveTo(-w, h, -w, h - r);
    shape.lineTo(-w, -h + r);
    shape.quadraticCurveTo(-w, -h, -w + r, -h);
    const body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04 }),
      c.mat
    );
    body.position.z = -0.11;
    b.add(body);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 4), c.mat);
    tail.position.set(i === 0 ? -0.36 : 0.36, -0.5, 0);
    tail.rotation.z = i === 0 ? 0.55 : -0.55;
    b.add(tail);

    const dMat = new THREE.MeshStandardMaterial({ color: c.dotColor, roughness: 0.3 });
    for (let d = -1; d <= 1; d++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), dMat);
      dot.position.set(d * 0.28, 0, 0.16);
      b.add(dot);
    }

    b.position.set(c.x, c.y, c.z);
    group.add(b);
    bubbles.push(b);
  }

  return {
    group,
    update(elapsed) {
      bubbles[0].position.y = 0.38 + Math.sin(elapsed * 1.1) * 0.14;
      bubbles[1].position.y = -0.32 + Math.cos(elapsed * 1.0) * 0.14;
      group.rotation.y = Math.sin(elapsed * 0.28) * 0.24;
    },
  };
}

/** 3D Futuristic Control Panels, Rotary Brass Dial & Precision Gimbal Rings for Settings */
function buildControlRoomPanels(isSoftware: boolean): AnimatedModelHandle {
  const group = new THREE.Group();
  const glass = frostedGlassMat(0xdcebe6, isSoftware, 0.32);
  const brass = brassMat(createBrushedMetalTexture());
  const eMat = emeraldMat(0.28);

  // Main angled glass console panel
  const consolePlate = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 0.08), glass);
  group.add(consolePlate);

  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.07, 0.12), brass);
  frameTop.position.y = 0.7;
  const frameBot = frameTop.clone();
  frameBot.position.y = -0.7;
  group.add(frameTop, frameBot);

  // Interactive-looking 3D slider rails & glowing knobs
  const knobs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const y = 0.32 - i * 0.32;
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.45, 10), brass);
    rail.rotation.z = Math.PI * 0.5;
    rail.position.set(0, y, 0.09);
    group.add(rail);

    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.12, 18),
      i === 1 ? vermilionMat(0.25) : eMat
    );
    knob.rotation.x = Math.PI * 0.5;
    knob.position.set((i - 1) * 0.35, y, 0.12);
    group.add(knob);
    knobs.push(knob);
  }

  // Side rotating precision dial / gimbal ring
  const dialGroup = new THREE.Group();
  dialGroup.position.set(1.55, 0.55, 0.25);
  const outer = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 10, 32), brass);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 10, 28), eMat);
  inner.rotation.x = Math.PI * 0.35;
  dialGroup.add(outer, inner);
  group.add(dialGroup);

  return {
    group,
    update(elapsed) {
      for (let i = 0; i < knobs.length; i++) {
        knobs[i].position.x = Math.sin(elapsed * 0.7 + i * 2.1) * 0.45;
      }
      outer.rotation.z = elapsed * 0.45;
      inner.rotation.y = -elapsed * 0.65;
      group.rotation.y = Math.sin(elapsed * 0.2) * 0.2;
    },
  };
}

/** 3D Elegant Personal Crest Medallion & Geometric Prism Frame for Profile */
function buildProfileCrest3D(): AnimatedModelHandle {
  const group = new THREE.Group();
  const brass = brassMat(createBrushedMetalTexture());
  const outerHex = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.065, 8, 6), brass);
  group.add(outerHex);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.04, 12, 42), emeraldMat(0.3));
  group.add(innerRing);

  // Stylized bust silhouette inside crest
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), ivoryMat(0.42));
  head.position.y = 0.24;
  const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.56, 0.52, 20), emeraldMat(0.36));
  shoulders.position.y = -0.28;
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), vermilionMat(0.26));
  pin.position.set(0.18, -0.2, 0.34);
  group.add(head, shoulders, pin);

  return {
    group,
    update(elapsed) {
      outerHex.rotation.z = elapsed * 0.22;
      innerRing.rotation.z = -elapsed * 0.35;
      group.rotation.y = Math.sin(elapsed * 0.32) * 0.28;
    },
  };
}

/* =========================================================================
 * Page-Specific Environment World Assembler (12+ Unique Compositions!)
 * ========================================================================= */

export type UniqueEnvSceneKey =
  | 'dashboard'
  | 'assistant'
  | 'mindmap'
  | 'audio'
  | 'library'
  | 'summary'
  | 'quiz'
  | 'flashcards'
  | 'progress'
  | 'social'
  | 'profile'
  | 'settings'
  | 'planner'
  | 'auth';

export function buildUniqueSceneWorld(
  sceneKey: UniqueEnvSceneKey,
  isSoftware: boolean,
  isDark: boolean
): {
  group: THREE.Group;
  updaters: Array<(elapsed: number, delta: number) => void>;
} {
  const group = new THREE.Group();
  const updaters: Array<(elapsed: number, delta: number) => void> = [];
  const glassTint = isDark ? 0x6ee7b7 : 0xe4f1e8;

  const place = (
    handle: AnimatedModelHandle,
    pos: [number, number, number],
    scale = 1,
    rot?: [number, number, number],
    floatAmp = 0.24,
    phase = 0
  ) => {
    handle.group.position.set(pos[0], pos[1], pos[2]);
    handle.group.scale.setScalar(scale);
    if (rot) handle.group.rotation.set(rot[0], rot[1], rot[2]);
    group.add(handle.group);
    const baseY = pos[1];
    updaters.push((t, dt) => {
      handle.update(t, dt);
      handle.group.position.y = baseY + Math.sin(t * 0.52 + phase) * floatAmp;
    });
  };

  const placeOrb = (pos: [number, number, number], radius: number, tint: number, phase: number) => {
    const orb = buildGlassCrystalOrb(radius, tint, isSoftware);
    orb.position.set(pos[0], pos[1], pos[2]);
    group.add(orb);
    const baseY = pos[1];
    updaters.push((t) => {
      orb.position.y = baseY + Math.sin(t * 0.45 + phase) * 0.28;
      orb.rotation.y = t * 0.22 + phase;
      orb.rotation.x = Math.sin(t * 0.3 + phase) * 0.14;
    });
  };

  switch (sceneKey) {
    case 'dashboard':
      // 3D Learning World: floating opening books, graduation cap, globe, glowing bulb, glass spheres, math symbols
      place(buildOpeningBook(), [-7.1, -1.9, -5.0], 1.24, [0.34, 0.48, 0], 0.22, 0.4);
      place(buildGraduationCap(), [-6.5, 3.0, -5.8], 1.12, [0.2, 0.35, -0.1], 0.28, 1.5);
      place(buildRotatingGlobe(), [7.4, 2.0, -5.6], 1.24, undefined, 0.24, 2.3);
      place(buildGlowingBulb(isSoftware), [6.9, -2.4, -5.0], 1.02, undefined, 0.24, 3.1);
      place(buildFloatingMathSymbols(), [0, 0.5, -7.8], 1.9, undefined, 0.16, 0.9);
      placeOrb([8.9, 0.0, -7.2], 0.72, glassTint, 0.3);
      placeOrb([-8.6, 0.7, -7.4], 0.56, glassTint, 2.4);
      break;

    case 'assistant':
      // AI Intelligence Environment: neural brain + interconnected node cluster + glowing bulb + cyan orbs
      place(buildNeuralBrain(), [7.0, 1.6, -5.4], 1.32, undefined, 0.24, 0.4);
      place(buildNeuralNetworkCluster(), [-7.2, -0.8, -5.6], 1.22, undefined, 0.26, 1.8);
      place(buildGlowingBulb(isSoftware), [-6.0, 3.1, -6.2], 0.92, undefined, 0.22, 2.8);
      placeOrb([6.8, -2.6, -5.8], 0.78, 0x99f6e4, 0.9);
      placeOrb([1.8, 3.8, -8.4], 0.55, 0xfde68a, 3.0);
      break;

    case 'mindmap':
      // Expanded 3D Knowledge Web
      place(buildNeuralNetworkCluster(), [7.1, 1.4, -5.4], 1.32, undefined, 0.22, 0.3);
      place(buildNeuralNetworkCluster(), [-7.2, 0.8, -6.0], 1.16, [0.3, 1.2, 0], 0.26, 1.9);
      place(buildFloatingMathSymbols(), [6.8, -2.4, -6.2], 1.15, undefined, 0.2, 2.5);
      placeOrb([-6.5, -2.5, -5.8], 0.72, 0xa7f3d0, 1.0);
      break;

    case 'audio':
      // Studio Acoustic Podcast Environment
      place(buildAudioVisualizer3D(), [7.0, 0.6, -5.4], 1.28, undefined, 0.22, 0.4);
      place(buildAudioVisualizer3D(), [-7.2, -1.2, -6.2], 1.05, [0.1, 1.4, 0], 0.24, 1.8);
      placeOrb([-6.6, 2.7, -6.4], 0.65, 0xfde68a, 0.7);
      placeOrb([7.6, -2.7, -6.2], 0.58, 0x6ee7b7, 2.2);
      break;

    case 'library':
      // Digital Library Environment: arched bookshelf, floating opening book, cascading PDF folios
      place(buildLibraryBookshelfArch(), [-7.2, 0.2, -5.8], 1.22, [0.06, 0.38, 0], 0.16, 0.5);
      place(buildPdfDocumentStack(), [7.0, 1.2, -5.4], 1.22, undefined, 0.26, 1.6);
      place(buildOpeningBook(), [6.9, -2.4, -5.8], 1.02, [0.38, -0.45, 0], 0.22, 2.8);
      placeOrb([-6.6, 3.1, -6.8], 0.56, 0xfbe8be, 0.9);
      break;

    case 'summary':
      // Knowledge Exploration Environment: layered glass info panels + opening book + knowledge prism
      place(buildSummaryKnowledgePanels(isSoftware), [6.9, 1.1, -5.4], 1.22, undefined, 0.22, 0.2);
      place(buildPdfDocumentStack(), [-7.2, 0.6, -5.8], 1.12, [0, 0.4, 0], 0.24, 1.7);
      place(buildFloatingMathSymbols(), [-6.4, -2.6, -6.4], 1.08, undefined, 0.2, 2.9);
      placeOrb([7.4, -2.4, -6.2], 0.62, 0xd1fae5, 1.2);
      break;

    case 'quiz':
      // Interactive Exam Environment: floating question cards + animated 3D exam clock + lightbulb
      place(buildQuizCardDeck(false), [7.0, 1.2, -5.4], 1.28, undefined, 0.24, 0.3);
      place(buildExamClock3D(), [-7.1, 1.6, -5.6], 1.18, [0.08, 0.34, 0], 0.22, 1.5);
      place(buildFloatingMathSymbols(), [-6.5, -2.3, -6.0], 1.15, undefined, 0.2, 2.6);
      placeOrb([7.2, -2.5, -5.8], 0.65, 0xffd7c9, 1.0);
      break;

    case 'flashcards':
      // 3D Learning Space: multi-layered flipping flashcards on both sides + floating book + glass orbs
      place(buildQuizCardDeck(true), [7.0, 1.2, -5.1], 1.44, undefined, 0.22, 0.1);
      place(buildQuizCardDeck(true), [-7.2, -1.4, -5.4], 1.28, [0.1, 0.35, -0.06], 0.26, 1.9);
      place(buildQuizCardDeck(false), [-6.5, 2.7, -6.8], 0.92, [0.15, 0.4, 0.1], 0.2, 3.0);
      placeOrb([7.8, -2.5, -6.4], 0.68, 0xfde68a, 0.8);
      break;

    case 'progress':
      // Achievement World: trophy chalice + gold medal + concentric 3D progress rings & stars
      place(buildTrophy3D(), [7.1, 1.5, -5.3], 1.28, undefined, 0.2, 0.4);
      place(buildProgressRings3D(), [-7.1, 1.2, -5.6], 1.18, [0.15, 0.35, 0], 0.22, 1.6);
      place(buildMedal3D(), [-6.8, -2.4, -5.8], 0.98, undefined, 0.24, 2.8);
      placeOrb([7.3, -2.4, -5.8], 0.66, 0xfde68a, 1.1);
      break;

    case 'social':
      // Collaborative Learning World: orbiting learner profile medallions + 3D speech bubbles + globe
      place(buildStudyGroupProfiles(), [7.0, 1.2, -5.4], 1.32, undefined, 0.24, 0.3);
      place(buildSpeechBubbles3D(), [-7.1, 1.4, -5.6], 1.22, [0.06, 0.3, 0], 0.26, 1.7);
      place(buildRotatingGlobe(), [-6.7, -2.5, -6.4], 0.94, undefined, 0.2, 2.9);
      placeOrb([7.0, -2.5, -6.0], 0.72, 0xa7f3d0, 1.2);
      break;

    case 'profile':
      // Personal Learning Space: hexagonal portrait crest + personal trophy + journal notebook
      place(buildProfileCrest3D(), [7.1, 1.3, -5.4], 1.22, undefined, 0.2, 0.4);
      place(buildTrophy3D(), [-7.1, -1.8, -5.6], 1.1, undefined, 0.22, 1.8);
      place(buildWritingNotebook(), [-6.7, 2.3, -6.2], 0.9, [0.24, 0.32, 0], 0.22, 2.9);
      placeOrb([7.3, -2.4, -6.0], 0.68, 0xfde68a, 0.9);
      break;

    case 'settings':
      // Futuristic Control Environment: angled glass console panels + rotary brass dials + gimbal rings
      place(buildControlRoomPanels(isSoftware), [7.0, 1.1, -5.4], 1.18, [0.05, -0.28, 0], 0.16, 0.4);
      place(buildControlRoomPanels(isSoftware), [-7.2, -1.3, -6.0], 1.0, [0.1, 0.34, 0], 0.18, 1.9);
      placeOrb([-6.5, 2.7, -6.4], 0.68, 0xcbd5e1, 0.8);
      placeOrb([7.4, -2.5, -6.2], 0.56, 0x99f6e4, 2.3);
      break;

    case 'auth':
      // Cinematic Login/Signup Welcome Environment: balanced grand composition framing the center modal
      place(buildOpeningBook(), [-5.6, -1.6, -4.4], 1.35, [0.3, 0.5, 0], 0.22, 0.2);
      place(buildGraduationCap(), [-5.3, 2.4, -4.8], 1.25, [0.22, 0.35, -0.12], 0.26, 1.4);
      place(buildRotatingGlobe(), [5.8, 1.9, -4.6], 1.22, undefined, 0.24, 2.1);
      place(buildGlowingBulb(isSoftware), [5.5, -1.9, -4.2], 1.12, undefined, 0.24, 3.0);
      place(buildFloatingMathSymbols(), [0, 0.4, -6.8], 1.75, undefined, 0.18, 0.9);
      placeOrb([7.4, 0.1, -6.4], 0.72, 0xfde68a, 0.4);
      placeOrb([-7.2, 0.3, -6.6], 0.68, 0x6ee7b7, 2.2);
      break;

    case 'planner':
    default:
      // Studio / Planner / Reminders / Evaluator / Image / YouTube
      place(buildWritingNotebook(), [7.0, 1.2, -5.4], 1.14, [0.22, -0.28, 0], 0.22, 0.3);
      place(buildExamClock3D(), [-7.1, 1.8, -5.8], 1.06, [0.06, 0.32, 0], 0.24, 1.6);
      place(buildSummaryKnowledgePanels(isSoftware), [-6.6, -2.2, -6.2], 0.92, [0.06, 0.28, 0], 0.18, 2.7);
      placeOrb([7.4, -2.5, -6.0], 0.66, 0xf5e0b0, 1.1);
      break;
  }

  return { group, updaters };
}
