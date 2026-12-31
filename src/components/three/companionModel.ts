import * as THREE from 'three';

export type Companion3DMood = 'welcome' | 'thinking' | 'speaking' | 'celebrate' | 'studying' | 'encouraging';

export interface CompanionModelHandle {
  group: THREE.Group;
  update: (elapsed: number, delta: number, mood: Companion3DMood) => void;
}

/**
 * Articulated procedural 3D humanoid AI Study Companion in Bottle Green academic attire,
 * warm ivory collar, Vermilion emblem pin, blinking eyelids, breathing chest,
 * mouth speaking articulation, and damped arm/hand gesture choreography.
 */
export function buildCompanionCharacter(): CompanionModelHandle {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6b99a,
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.45,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color(0xffd7c2),
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: 0x261d18,
    roughness: 0.48,
    metalness: 0.08,
    sheen: 0.6,
    sheenColor: new THREE.Color(0x524034),
  });
  const jacketMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f5132,
    roughness: 0.62,
    metalness: 0.04,
    sheen: 0.75,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0x28905c),
  });
  const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.68 });
  const vermilionMat = new THREE.MeshPhysicalMaterial({
    color: 0xe34234,
    roughness: 0.28,
    metalness: 0.15,
    clearcoat: 0.7,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4ae5c,
    metalness: 0.9,
    roughness: 0.22,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfdfcf8, roughness: 0.22 });
  const irisMat = new THREE.MeshPhysicalMaterial({
    color: 0x166d43,
    roughness: 0.08,
    clearcoat: 1.0,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0c1912 });

  // Soft studio pedestal plinth beneath character torso
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.78, 0.16, 32),
    new THREE.MeshPhysicalMaterial({
      color: 0x0a3420,
      roughness: 0.25,
      metalness: 0.2,
      clearcoat: 0.85,
    })
  );
  plinth.position.y = -0.82;
  plinth.receiveShadow = true;
  group.add(plinth);

  const plinthTrim = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.022, 10, 48), brassMat);
  plinthTrim.rotation.x = Math.PI * 0.5;
  plinthTrim.position.y = -0.74;
  group.add(plinthTrim);

  // Root torso breathing group
  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = -0.18;
  group.add(bodyRoot);

  // Upper torso / tailored academic jacket
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.76, 24), jacketMat);
  chest.position.y = 0.02;
  chest.castShadow = true;
  bodyRoot.add(chest);

  // Rounded shoulder yoke
  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.48, 8, 16), jacketMat);
  shoulders.rotation.z = Math.PI * 0.5;
  shoulders.position.y = 0.32;
  shoulders.scale.set(0.95, 1, 0.85);
  shoulders.castShadow = true;
  bodyRoot.add(shoulders);

  // Warm ivory V-collar shirt peeking inside jacket
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.22, 20), ivoryMat);
  collar.position.set(0, 0.41, 0.13);
  collar.rotation.x = 0.28;
  bodyRoot.add(collar);

  // Small Vermilion lapel emblem pin
  const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), vermilionMat);
  pin.position.set(0.19, 0.25, 0.33);
  bodyRoot.add(pin);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.24, 16), skinMat);
  neck.position.y = 0.58;
  bodyRoot.add(neck);

  // Articulated Head Pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.7, 0);
  bodyRoot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 28), skinMat);
  head.position.y = 0.28;
  head.scale.set(0.94, 1.04, 0.96);
  head.castShadow = true;
  headPivot.add(head);

  // Subtle nose bridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.1, 10), skinMat);
  nose.rotation.x = Math.PI * 0.44;
  nose.position.set(0, 0.25, 0.34);
  headPivot.add(nose);

  // Ears
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), skinMat);
    ear.scale.set(0.45, 0.95, 0.75);
    ear.position.set(side * 0.315, 0.26, -0.01);
    headPivot.add(ear);
  }

  // Sculpted academic hairstyle (crown volume + front swoop + back volume)
  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.365, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
  hairCrown.position.set(0, 0.32, -0.03);
  hairCrown.scale.set(0.98, 1.02, 1.02);
  headPivot.add(hairCrown);

  const hairFringe = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.34, 8, 14), hairMat);
  hairFringe.rotation.z = Math.PI * 0.45;
  hairFringe.rotation.y = 0.18;
  hairFringe.position.set(0.04, 0.54, 0.21);
  headPivot.add(hairFringe);

  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 16), hairMat);
  hairBack.position.set(0, 0.25, -0.14);
  hairBack.scale.set(1.02, 0.96, 0.85);
  headPivot.add(hairBack);

  // Expressive Eyes with independent blinking eyelids
  const eyelids: THREE.Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.125, 0.31, 0.285);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 12), eyeWhiteMat);
    sclera.scale.set(1, 0.92, 0.58);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), irisMat);
    iris.position.z = 0.034;
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.018, 14), pupilMat);
    pupil.position.z = 0.036;
    eyeGroup.add(pupil);

    const glint = new THREE.Mesh(new THREE.CircleGeometry(0.008, 10), eyeWhiteMat);
    glint.position.set(0.012, 0.014, 0.038);
    eyeGroup.add(glint);

    // Blinking upper eyelid cap
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.115, 0.04), skinMat);
    lid.position.set(0, 0.055, 0.025);
    lid.scale.y = 0.08;
    eyeGroup.add(lid);
    eyelids.push(lid);

    // Subtle eyebrow
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.085, 4, 8), hairMat);
    brow.rotation.z = Math.PI * 0.5 + side * -0.1;
    brow.position.set(0, 0.085, 0.025);
    eyeGroup.add(brow);

    headPivot.add(eyeGroup);
  }

  // Friendly speaking/smiling mouth
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.014, 8, 18, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xa44e43, roughness: 0.48 })
  );
  mouth.rotation.z = Math.PI;
  mouth.position.set(0, 0.16, 0.308);
  headPivot.add(mouth);

  // Subtle brass glasses rim accents for scholarly warmth
  for (const side of [-1, 1] as const) {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.008, 8, 28), brassMat);
    frame.position.set(side * 0.128, 0.31, 0.318);
    headPivot.add(frame);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.01, 0.01), brassMat);
  bridge.position.set(0, 0.315, 0.322);
  headPivot.add(bridge);

  // Articulated Arms (Left = -1, Right = +1)
  const buildArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.46, 0.31, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.32, 8, 14), jacketMat);
    upper.position.y = -0.2;
    upper.castShadow = true;
    shoulderPivot.add(upper);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.4, 0);
    shoulderPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.28, 8, 14), jacketMat);
    forearm.position.y = -0.17;
    elbowPivot.add(forearm);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.088, 0.06, 14), ivoryMat);
    cuff.position.y = -0.32;
    elbowPivot.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.092, 16, 12), skinMat);
    hand.position.y = -0.4;
    hand.scale.set(0.88, 1.05, 0.72);
    elbowPivot.add(hand);

    bodyRoot.add(shoulderPivot);
    return { shoulderPivot, elbowPivot };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Small floating golden lightbulb spark above head (visible in thinking mood)
  const ideaOrb = new THREE.Group();
  ideaOrb.position.set(0.46, 1.28, 0.12);
  const orbCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 16, 14),
    new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xffb733,
      emissiveIntensity: 2.0,
      roughness: 0.15,
    })
  );
  ideaOrb.add(orbCore);
  const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 8, 28), brassMat);
  ideaOrb.add(orbRing);
  ideaOrb.visible = false;
  group.add(ideaOrb);

  // Floating mini study tablet (visible in studying mood)
  const miniBook = new THREE.Group();
  const bookMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.04), jacketMat);
  const pageMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xfbf8f0, roughness: 0.85 })
  );
  pageMesh.position.z = 0.024;
  miniBook.add(bookMesh, pageMesh);
  miniBook.position.set(0, 0.04, 0.56);
  miniBook.rotation.x = -0.52;
  miniBook.visible = false;
  bodyRoot.add(miniBook);

  // Floating celebration halo ring
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.86, 0.018, 10, 48),
    new THREE.MeshStandardMaterial({
      color: 0xf5c563,
      emissive: 0xe34234,
      emissiveIntensity: 0.85,
      metalness: 0.7,
      roughness: 0.2,
    })
  );
  halo.rotation.x = Math.PI * 0.5;
  halo.position.y = -0.68;
  halo.visible = false;
  group.add(halo);

  let nextBlinkTime = 2.6;
  let blinkPhase = 0;

  return {
    group,
    update(elapsed, delta, mood) {
      const dt = Math.min(delta || 0.016, 0.05);

      // Gentle breathing cycle
      bodyRoot.position.y = -0.18 + Math.sin(elapsed * 1.9) * 0.022;
      chest.scale.y = 1 + Math.sin(elapsed * 1.9) * 0.018;

      // Natural blinking eyelids every ~3–4.5s
      if (elapsed > nextBlinkTime) {
        blinkPhase += dt * 11;
        if (blinkPhase >= Math.PI) {
          blinkPhase = 0;
          nextBlinkTime = elapsed + 2.8 + (Math.sin(elapsed * 17.3) + 1) * 1.1;
        }
      }
      const lidClosed = Math.sin(blinkPhase);
      for (const lid of eyelids) {
        lid.scale.y = THREE.MathUtils.lerp(0.08, 1.15, lidClosed);
        lid.position.y = THREE.MathUtils.lerp(0.055, 0.0, lidClosed);
      }

      // Target joint poses per mood
      let lShZ = 0.14;
      let lShX = 0.06;
      let lElX = -0.25;
      let rShZ = -0.14;
      let rShX = 0.06;
      let rElX = -0.25;
      let headX = Math.sin(elapsed * 0.7) * 0.04;
      let headY = Math.sin(elapsed * 0.45) * 0.12;
      let headZ = 0;
      let mouthScaleY = 1;

      if (mood === 'welcome') {
        rShZ = -2.25 + Math.sin(elapsed * 5.2) * 0.22;
        rShX = -0.28;
        rElX = -0.82 + Math.sin(elapsed * 5.2) * 0.28;
        headZ = -0.06 + Math.sin(elapsed * 1.2) * 0.03;
        headY = Math.sin(elapsed * 0.8) * 0.14;
      } else if (mood === 'thinking') {
        rShZ = -0.58;
        rShX = -1.25;
        rElX = -1.65;
        headZ = 0.1;
        headX = -0.08 + Math.sin(elapsed * 1.1) * 0.04;
        headY = 0.14 + Math.sin(elapsed * 0.6) * 0.1;
        mouthScaleY = 0.65;
      } else if (mood === 'speaking') {
        lShZ = 0.35 + Math.sin(elapsed * 3.4) * 0.12;
        lShX = -0.65 + Math.sin(elapsed * 2.8) * 0.15;
        lElX = -0.85;
        rShZ = -0.35 - Math.cos(elapsed * 3.4) * 0.12;
        rShX = -0.65 + Math.cos(elapsed * 2.8) * 0.15;
        rElX = -0.85;
        mouthScaleY = 0.85 + Math.abs(Math.sin(elapsed * 9.5)) * 0.85;
      } else if (mood === 'celebrate' || mood === 'encouraging') {
        lShZ = 2.45 + Math.sin(elapsed * 6) * 0.16;
        lShX = -0.25;
        lElX = -0.45;
        rShZ = -2.45 - Math.sin(elapsed * 6) * 0.16;
        rShX = -0.25;
        rElX = -0.45;
        bodyRoot.position.y = -0.18 + Math.abs(Math.sin(elapsed * 5.2)) * 0.1;
        mouthScaleY = 1.45;
      } else if (mood === 'studying') {
        lShZ = 0.36;
        lShX = -0.88;
        lElX = -0.95;
        rShZ = -0.36;
        rShX = -0.88;
        rElX = -0.95;
        headX = 0.24 + Math.sin(elapsed * 1.1) * 0.03;
      }

      const lambda = 6.5;
      leftArm.shoulderPivot.rotation.z = THREE.MathUtils.damp(leftArm.shoulderPivot.rotation.z, lShZ, lambda, dt);
      leftArm.shoulderPivot.rotation.x = THREE.MathUtils.damp(leftArm.shoulderPivot.rotation.x, lShX, lambda, dt);
      leftArm.elbowPivot.rotation.x = THREE.MathUtils.damp(leftArm.elbowPivot.rotation.x, lElX, lambda, dt);

      rightArm.shoulderPivot.rotation.z = THREE.MathUtils.damp(rightArm.shoulderPivot.rotation.z, rShZ, lambda, dt);
      rightArm.shoulderPivot.rotation.x = THREE.MathUtils.damp(rightArm.shoulderPivot.rotation.x, rShX, lambda, dt);
      rightArm.elbowPivot.rotation.x = THREE.MathUtils.damp(rightArm.elbowPivot.rotation.x, rElX, lambda, dt);

      headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, headX, lambda, dt);
      headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, headY, lambda, dt);
      headPivot.rotation.z = THREE.MathUtils.damp(headPivot.rotation.z, headZ, lambda, dt);
      mouth.scale.y = THREE.MathUtils.damp(mouth.scale.y, mouthScaleY, 12, dt);

      ideaOrb.visible = mood === 'thinking';
      if (ideaOrb.visible) {
        ideaOrb.position.y = 1.28 + Math.sin(elapsed * 3.1) * 0.08;
        orbRing.rotation.y = elapsed * 2.2;
        orbRing.rotation.x = Math.sin(elapsed * 1.8) * 0.4;
      }

      miniBook.visible = mood === 'studying';
      if (miniBook.visible) {
        miniBook.position.y = 0.06 + Math.sin(elapsed * 1.8) * 0.025;
      }

      halo.visible = mood === 'celebrate' || mood === 'encouraging';
      if (halo.visible) {
        const s = 1 + Math.sin(elapsed * 4) * 0.09;
        halo.scale.set(s, s, 1);
        halo.position.y = -0.66 + Math.sin(elapsed * 2.5) * 0.04;
      }
    },
  };
}
