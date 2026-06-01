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
  const shirt = 0x4488cc;

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.9, 0.6),
    new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.7 })
  );
  torso.position.y = 0.3;
  torso.castShadow = true;
  g.add(torso);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.65, 0.65),
    new THREE.MeshStandardMaterial({ color: skin, roughness: 0.6 })
  );
  head.position.y = 1.05;
  head.castShadow = true;
  g.add(head);

  const hair = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.25, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.9 })
  );
  hair.position.y = 1.3;
  hair.castShadow = true;
  g.add(hair);

  for (let side of [-1, 1]) {
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.75, 0.25),
      new THREE.MeshStandardMaterial({ color: skin, roughness: 0.7 })
    );
    arm.position.set(side * 0.65, 0.35, 0);
    arm.castShadow = true;
    g.add(arm);
  }

  for (let side of [-1, 1]) {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.65, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x334466, roughness: 0.8 })
    );
    leg.position.set(side * 0.25, -0.25, 0);
    leg.castShadow = true;
    g.add(leg);
  }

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
