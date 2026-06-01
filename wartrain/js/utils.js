import * as THREE from 'three';
export function lerp(a, b, t) { return a + (b - a) * t; }
export function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
export function rand(min, max) { return Math.random() * (max - min) + min; }
export function randInt(min, max) { return Math.floor(rand(min, max + 1)); }

export function vec3lerp(a, b, t) {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) };
}

export function distance(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
  return Math.sqrt(dx*dx + dy*dy + dz*dz);
}

export function makeBlock(color, w, h, d, emissive) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: 0.6, metalness: 0.1,
    emissive: emissive || 0x000000, emissiveIntensity: 0
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function makeCapsuleBody(color, height, radius) {
  const g = new THREE.Group();
  const cylH = height - radius * 2;
  const cyl = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, cylH, 8),
    new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
  );
  cyl.position.y = 0;
  cyl.castShadow = true;
  g.add(cyl);

  const top = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
  );
  top.position.y = cylH / 2;
  top.castShadow = true;
  g.add(top);

  const bot = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 8, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
  );
  bot.position.y = -cylH / 2;
  bot.castShadow = true;
  g.add(bot);

  return g;
}

export function makeEnemyBody() {
  const g = new THREE.Group();
  const skin = 0xe8b87a;
  const uniform = 0x5c3a1e;

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.9, 0.6),
    new THREE.MeshStandardMaterial({ color: uniform, roughness: 0.8 })
  );
  torso.position.y = 0.3;
  torso.castShadow = true;
  g.add(torso);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.6, 0.6),
    new THREE.MeshStandardMaterial({ color: skin, roughness: 0.7 })
  );
  head.position.y = 1.0;
  head.castShadow = true;
  g.add(head);

  const helmet = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.3, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x4a6b3a, roughness: 0.5 })
  );
  helmet.position.y = 1.2;
  helmet.castShadow = true;
  g.add(helmet);

  for (let side of [-1, 1]) {
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.7, 0.25),
      new THREE.MeshStandardMaterial({ color: uniform, roughness: 0.8 })
    );
    arm.position.set(side * 0.65, 0.35, 0);
    arm.castShadow = true;
    g.add(arm);
  }

  for (let side of [-1, 1]) {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.6, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x2a3a1a, roughness: 0.9 })
    );
    leg.position.set(side * 0.25, -0.3, 0);
    leg.castShadow = true;
    g.add(leg);
  }

  return g;
}

export function makePlayerBody() {
  const g = new THREE.Group();
  const skin = 0xf0c8a0;
  const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x4488cc, roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334466, roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.9 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.9 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.1 });

  // --- Torso ---
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.5), shirtMat);
  torso.position.set(0, 0.85, 0);
  torso.castShadow = true;
  g.add(torso);

  // --- Neck ---
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.12, 6), skinMat);
  neck.position.set(0, 1.22, 0);
  g.add(neck);

  // --- Head ---
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 10), skinMat);
  head.position.set(0, 1.42, 0);
  head.castShadow = true;
  g.add(head);

  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), eyeMat);
  lEye.position.set(-0.14, 1.46, 0.28);
  g.add(lEye);
  const rEye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), eyeMat);
  rEye.position.set(0.14, 1.46, 0.28);
  g.add(rEye);

  const lPupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), pupilMat);
  lPupil.position.set(-0.14, 1.46, 0.33);
  g.add(lPupil);
  const rPupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), pupilMat);
  rPupil.position.set(0.14, 1.46, 0.33);
  g.add(rPupil);

  // Hair
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), hairMat);
  hair.position.set(0, 1.58, -0.05);
  hair.scale.y = 0.5;
  g.add(hair);

  // --- Arms (stored on userData for animation) ---
  const limbPivots = { leftArm: null, rightArm: null, leftLeg: null, rightLeg: null };

  for (let side of [-1, 1]) {
    const sideName = side === 1 ? 'Right' : 'Left';
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.65, 1.0, 0);
    g.add(armPivot);

    const upperArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.4, 0.18),
      skinMat
    );
    upperArm.position.y = -0.2;
    upperArm.castShadow = true;
    armPivot.add(upperArm);

    // Shoulder pad
    const pad = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 6, 6),
      shirtMat
    );
    pad.position.y = 0;
    armPivot.add(pad);

    const lowerPivot = new THREE.Group();
    lowerPivot.position.y = -0.4;
    armPivot.add(lowerPivot);

    const lowerArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.35, 0.14),
      skinMat
    );
    lowerArm.position.y = -0.175;
    lowerArm.castShadow = true;
    lowerPivot.add(lowerArm);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 5, 5),
      skinMat
    );
    hand.position.y = -0.35;
    lowerPivot.add(hand);

    limbPivots[`${sideName.toLowerCase()}Arm`] = armPivot;
    limbPivots[`${sideName.toLowerCase()}Elbow`] = lowerPivot;
  }

  // --- Legs ---
  for (let side of [-1, 1]) {
    const sideName = side === 1 ? 'Right' : 'Left';
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.25, 0.5, 0);
    g.add(legPivot);

    const upperLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.4, 0.22),
      pantsMat
    );
    upperLeg.position.y = -0.2;
    upperLeg.castShadow = true;
    legPivot.add(upperLeg);

    const lowerPivot = new THREE.Group();
    lowerPivot.position.y = -0.4;
    legPivot.add(lowerPivot);

    const lowerLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.35, 0.18),
      pantsMat
    );
    lowerLeg.position.y = -0.175;
    lowerLeg.castShadow = true;
    lowerPivot.add(lowerLeg);

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.1, 0.25),
      shoeMat
    );
    shoe.position.set(0, -0.35, 0.04);
    shoe.castShadow = true;
    lowerPivot.add(shoe);

    limbPivots[`${sideName.toLowerCase()}Leg`] = legPivot;
    limbPivots[`${sideName.toLowerCase()}Knee`] = lowerPivot;
  }

  g.userData = limbPivots;
  return g;
}

export function pointInAABB(px, py, pz, minX, maxX, minY, maxY, minZ, maxZ) {
  return px >= minX && px <= maxX && py >= minY && py <= maxY && pz >= minZ && pz <= maxZ;
}

export function spheresIntersect(aPos, aRad, bPos, bRad) {
  const dx = aPos.x - bPos.x, dy = aPos.y - bPos.y, dz = aPos.z - bPos.z;
  const distSq = dx*dx + dy*dy + dz*dz;
  const radSum = aRad + bRad;
  return distSq < radSum * radSum;
}

export function randomSpawnPos(radius) {
  const angle = rand(0, Math.PI * 2);
  const dist = rand(radius * 0.6, radius);
  return { x: Math.cos(angle) * dist, z: Math.sin(angle) * dist };
}
