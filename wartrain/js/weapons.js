import * as THREE from 'three';
import { rand, distance, clamp } from './utils.js';

export class WeaponSystem {
  constructor(scene, player, effects, audio) {
    this.scene = scene;
    this.player = player;
    this.effects = effects;
    this.audio = audio;

    this.currentWeapon = 'ak47';
    this.akAmmo = 30;
    this.akReserve = 120;
    this.akFireTimer = 0;
    this.akReloading = false;
    this.akReloadTimer = 0;
    this.knifeCount = 5;
    this.knifeCooldown = 0;

    this.swordMesh = null;
    this.tfx = {
      active: false, phase: 0, timer: 0, progress: 0,
      hit: false, window: 0, prevPhase: 0,
      spinAngle: 0, hitCheckTimer: 0,
      jumpHeight: 0,
      trails: [],
    };

    this.thrownKnives = [];
    this.bullets = [];

    this.setupSwordMesh();
  }

  get isTenjiroFluxActive() { return this.tfx.active; }
  get tenjiroPhase() { return this.tfx.phase; }
  get tenjiroJumpHeight() { return this.tfx.jumpHeight; }

  getState() {
    return {
      currentWeapon: this.currentWeapon,
      akAmmo: this.akAmmo,
      akReserve: this.akReserve,
      akReloading: this.akReloading,
      akReloadTimer: this.akReloadTimer,
      knifeCount: this.knifeCount,
      knifeCooldown: this.knifeCooldown,
      tenjiroActive: this.tfx.active,
      tenjiroPhase: this.tfx.phase,
    };
  }

  setupSwordMesh() {
    const g = new THREE.Group();
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x88ccff, metalness: 0.9, roughness: 0.15, emissive: 0x4488ff, emissiveIntensity: 0.3 });
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.9 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xff8844, emissive: 0xff4400, emissiveIntensity: 0.2 });

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.6, 0.25), bladeMat);
    blade.position.y = 0.8;
    blade.position.z = 0.05;
    g.add(blade);

    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.5, 0.3), new THREE.MeshBasicMaterial({ color: 0xaaddff }));
    edge.position.set(0.05, 0.75, 0);
    g.add(edge);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 0.15), accentMat);
    guard.position.y = 0.05;
    g.add(guard);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.08), handleMat);
    handle.position.y = -0.15;
    g.add(handle);

    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.04, 0.35, 4),
      new THREE.MeshStandardMaterial({ color: 0x88ddff, metalness: 0.8, roughness: 0.1, emissive: 0x4488ff, emissiveIntensity: 0.4 })
    );
    tip.position.y = 1.55;
    tip.rotation.x = 0;
    g.add(tip);

    this.swordMesh = g;
    this.swordMesh.position.set(0.3, -0.1, 0.4);
    this.swordMesh.rotation.x = -0.3;
    this.player.weaponPivot.add(g);
  }

  startTenjiroFlux() {
    if (this.tfx.active) {
      const p = this.tfx.phase;
      if (p >= 1 && p <= 3 && this.tfx.window > 0) {
        this.advanceTenjiroPhase();
        return;
      }
      return;
    }
    if (this.tfx.window > 0) return;

    this.tfx.active = true;
    this.tfx.phase = 1;
    this.tfx.timer = 0;
    this.tfx.progress = 0;
    this.tfx.hit = false;
    this.tfx.window = 0;
    this.tfx.spinAngle = 0;
    this.tfx.hitCheckTimer = 0;
    this.tfx.jumpHeight = 0;

    this.beginPhase();
  }

  advanceTenjiroPhase() {
    if (this.tfx.phase < 4) {
      this.tfx.phase++;
      this.tfx.timer = 0;
      this.tfx.progress = 0;
      this.tfx.hit = false;
      this.tfx.window = 0;
      this.beginPhase();
    }
  }

  beginPhase() {
    const p = this.tfx.phase;
    this.audio.playSwordSwish();
    this.effects.shake(0.03, 0.05);

    if (p === 5) {
      this.tfx.jumpHeight = 0;
      this.effects.spawnDust(this.player.mesh.position, 10);
    }
    if (p === 6) {
      this.effects.shake(0.08, 0.15);
    }
  }

  getPhaseData(phase) {
    const phases = {
      1: { duration: 0.25, damage: 20, range: 3, arcAngle: Math.PI * 0.7, trailColor: 0x4488ff,
           startRX: -0.3, startRZ: 0.6, endRX: 1.8, endRZ: -0.9 },
      2: { duration: 0.25, damage: 25, range: 3.2, arcAngle: Math.PI * 0.75, trailColor: 0x66aaff,
           startRX: 1.8, startRZ: -0.9, endRX: -1.2, endRZ: 0.7 },
      3: { duration: 0.30, damage: 30, range: 3.5, arcAngle: Math.PI * 0.8, trailColor: 0x88ccff,
           startRX: -1.2, endRX: 0.3, startRZ: 0.7, endRZ: -1.4 },
      4: { duration: 0.35, damage: 40, range: 4, arcAngle: Math.PI * 0.85, trailColor: 0xff8844,
           startRX: 0.3, startRZ: -1.4, endRX: 2.2, endRZ: 0.5 },
      5: { duration: 1.0, damage: 15, range: 4, arcAngle: Math.PI * 0.5, trailColor: 0xff6600 },
      6: { duration: 0.4, damage: 60, range: 5, arcAngle: Math.PI * 0.4, trailColor: 0xff2200,
           startRX: -2.0, startRZ: 0, endRX: 1.8, endRZ: 0 },
    };
    return phases[phase] || phases[1];
  }

  updateTenjiroFlux(dt, enemies) {
    if (!this.tfx.active) return;

    this.tfx.timer += dt;

    const p = this.tfx.phase;
    const pd = this.getPhaseData(p);

    if (p >= 1 && p <= 4) {
      const t = clamp(this.tfx.timer / pd.duration, 0, 1);
      const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;

      this.swordMesh.rotation.x = pd.startRX + (pd.endRX - pd.startRX) * ease;
      this.swordMesh.rotation.z = pd.startRZ + (pd.endRZ - pd.startRZ) * ease;

      if (t >= 0.4 && !this.tfx.hit) {
        this.tfx.hit = true;
        this.applyTenjiroHit(pd.damage, pd.range, pd.trailColor || 0x4488ff, enemies);
        if (pd.trailColor) {
          this.spawnSwordTrail(pd.trailColor);
        }
        this.tfx.window = 0.4;
      }

      if (t >= 1) {
        if (this.tfx.window <= 0 && p < 4) {
          this.endTenjiroFlux();
          return;
        }
        if (p < 4) {
          this.swordMesh.rotation.x = pd.startRX;
          this.swordMesh.rotation.z = pd.startRZ;
        }
        if (p === 4) {
          this.tfx.phase = 5;
          this.tfx.timer = 0;
          this.tfx.progress = 0;
          this.tfx.hit = false;
          this.beginPhase();
        }
      }
    }

    if (p === 5) {
      const t = clamp(this.tfx.timer / pd.duration, 0, 1);

      this.tfx.jumpHeight = Math.sin(t * Math.PI) * 3.5;
      this.tfx.spinAngle += dt * 14;
      this.player.mesh.rotation.y += dt * 14;

      const spin = this.tfx.spinAngle;
      this.swordMesh.rotation.x = -0.5 + Math.sin(spin) * 0.8;
      this.swordMesh.rotation.z = Math.cos(spin) * 0.6;
      this.swordMesh.position.x = 0.5 + Math.sin(spin * 1.5) * 0.2;

      this.tfx.hitCheckTimer -= dt;
      if (this.tfx.hitCheckTimer <= 0) {
        this.tfx.hitCheckTimer = 0.12;
        this.applyTenjiroHit(pd.damage, pd.range, pd.trailColor || 0x4488ff, enemies);
        if (Math.random() < 0.3) this.spawnSwordTrail(pd.trailColor);
      }

      if (t >= 1) {
        this.tfx.phase = 6;
        this.tfx.timer = 0;
        this.tfx.progress = 0;
        this.tfx.hit = false;
        this.beginPhase();
      }
    }

    if (p === 6) {
      const t = clamp(this.tfx.timer / pd.duration, 0, 1);
      const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;

      this.tfx.jumpHeight = 3.5 * (1 - ease);
      this.swordMesh.rotation.x = pd.startRX + (pd.endRX - pd.startRX) * ease;
      this.swordMesh.rotation.z = pd.startRZ + (pd.endRZ - pd.startRZ) * ease;

      if (t >= 0.5 && !this.tfx.hit) {
        this.tfx.hit = true;
        this.applyTenjiroHit(pd.damage, pd.range, pd.trailColor || 0x4488ff, enemies);
        this.finisherImpact(enemies);
        this.effects.shake(0.3, 0.5);
        this.effects.triggerHitStop(0.15);
      }

      if (t >= 1) {
        this.endTenjiroFlux();
      }
    }
  }

  applyTenjiroHit(damage, range, trailColor, enemies) {
    const origin = this.player.mesh.position.clone();
    origin.y += this.tfx.jumpHeight + 0.5;

    let hitCount = 0;
    for (const e of enemies) {
      if (e.dead) continue;
      const dist = e.mesh.position.distanceTo(origin);
      if (dist > range) continue;
      e.takeDamage(damage);
      this.effects.spawnBlood(e.mesh.position, 4);
      this.effects.shake(0.06, 0.08);
      this.audio.playSwordHit();
      if (this.tfx.phase >= 4) this.audio.playHitMarker();
      hitCount++;
    }

    if (hitCount > 0) {
      this.effects.spawnHitRing(origin, trailColor, range);
      this.effects.spawnSlashEffect(origin, trailColor);
    }
  }

  spawnSwordTrail(color) {
    const startPos = this.swordMesh.getWorldPosition(new THREE.Vector3());
    const endPos = startPos.clone().add(
      new THREE.Vector3(rand(-1, 1), rand(-0.5, 0.5), rand(-1, 1))
    );
    this.effects.addSwordTrail(startPos, endPos, color);
  }

  finisherImpact(enemies) {
    const pos = this.player.mesh.position.clone();
    pos.y = 0;

    this.effects.spawnExplosion(pos, 0xff4400, 25);
    this.effects.spawnDust(pos, 15);
    this.effects.spawnBlood(pos, 10);

    for (const e of enemies) {
      if (e.dead) continue;
      const dist = e.mesh.position.distanceTo(pos);
      if (dist < 6) {
        const pushDir = new THREE.Vector3()
          .copy(e.mesh.position).sub(pos).normalize();
        e.mesh.position.x += pushDir.x * (1 - dist / 6) * 3;
        e.mesh.position.z += pushDir.z * (1 - dist / 6) * 3;
        e.takeDamage(20);
      }
    }

    const finisherEl = document.createElement('div');
    finisherEl.textContent = '✦ FINISHER HIT ✦';
    finisherEl.style.cssText = `
      position: fixed; top: 40%; left: 50%; transform: translate(-50%, -50%);
      font: bold 48px Arial; color: #ff4400;
      text-shadow: 0 0 20px rgba(255,68,0,0.8), 0 0 40px rgba(255,68,0,0.4);
      pointer-events: none; z-index: 50;
      opacity: 0; transition: opacity 0.1s;
    `;
    document.body.appendChild(finisherEl);
    requestAnimationFrame(() => finisherEl.style.opacity = '1');
    setTimeout(() => {
      finisherEl.style.transition = 'opacity 0.5s';
      finisherEl.style.opacity = '0';
      setTimeout(() => finisherEl.remove(), 500);
    }, 800);
  }

  endTenjiroFlux() {
    this.tfx.active = false;
    this.tfx.phase = 0;
    this.tfx.timer = 0;
    this.tfx.jumpHeight = 0;
    this.player.mesh.position.y = 0.3;
    this.swordMesh.rotation.x = -0.3;
    this.swordMesh.rotation.z = 0;
    this.swordMesh.position.x = 0.3;
    this.tfx.window = 0.5;
  }

  fireAK47(targetPos, aimDir) {
    if (this.akReloading) return false;
    if (this.akAmmo <= 0) {
      this.startReload();
      return false;
    }

    if (this.akFireTimer > 0) return false;
    this.akFireTimer = 0.1;

    this.akAmmo--;
    this.audio.playGunfire();

    const muzzlePos = this.player.mesh.position.clone();
    muzzlePos.y += 0.7;
    const forward = aimDir ? aimDir.clone() : new THREE.Vector3(0, 0, 1).applyQuaternion(this.player.mesh.quaternion);
    muzzlePos.add(forward.clone().multiplyScalar(1.2));

    this.effects.spawnMuzzleFlash(muzzlePos, forward);

    const hitPos = targetPos ? targetPos.clone() : muzzlePos.clone().add(forward.clone().multiplyScalar(20));
    this.effects.spawnTracer(muzzlePos, hitPos);

    this.effects.shake(0.05, 0.08);

    return { origin: muzzlePos, hit: hitPos, damage: 15 };
  }

  startReload() {
    if (this.akReloading || this.akAmmo === 30) return;
    if (this.akReserve <= 0) return;
    this.akReloading = true;
    this.akReloadTimer = 2.0;
  }

  updateReload(dt) {
    if (!this.akReloading) return;
    this.akReloadTimer -= dt;
    if (this.akReloadTimer <= 0) {
      const needed = 30 - this.akAmmo;
      const available = Math.min(needed, this.akReserve);
      this.akAmmo += available;
      this.akReserve -= available;
      this.akReloading = false;
    }
  }

  throwKnife(targetPos) {
    if (this.knifeCooldown > 0) return null;
    if (this.knifeCount <= 0) return null;

    this.knifeCount--;
    this.knifeCooldown = 0.8;
    this.audio.playKnifeThrow();

    const origin = this.player.mesh.position.clone();
    origin.y += 0.5;

    const knife = {
      mesh: this.createKnifeMesh(),
      origin: origin.clone(),
      pos: origin.clone(),
      target: targetPos ? targetPos.clone() : null,
      speed: 25,
      turnSpeed: 8,
      life: 2.0,
      damage: 40,
      hit: false
    };

    knife.mesh.position.copy(origin);
    this.scene.add(knife.mesh);
    this.thrownKnives.push(knife);

    return knife;
  }

  createKnifeMesh() {
    const g = new THREE.Group();
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.35, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.1 })
    );
    blade.position.y = 0.15;
    g.add(blade);

    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.12, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x4a2a0a, roughness: 0.9 })
    );
    handle.position.y = -0.1;
    g.add(handle);

    return g;
  }

  updateThrownKnives(dt, enemies) {
    for (let i = this.thrownKnives.length - 1; i >= 0; i--) {
      const k = this.thrownKnives[i];
      if (k.hit) continue;

      k.life -= dt;

      if (!k.target || k.target === null || distance(k.pos, k.target) < 1) {
        if (enemies.length > 0) {
          let nearest = null;
          let nearDist = 999;
          for (const e of enemies) {
            if (e.dead) continue;
            const d = distance(k.pos, e.mesh.position);
            if (d < nearDist) { nearDist = d; nearest = e; }
          }
          if (nearest) k.target = nearest.mesh.position.clone();
        }
      }

      if (k.target) {
        const dir = new THREE.Vector3(
          k.target.x - k.pos.x,
          k.target.y - k.pos.y + 0.5,
          k.target.z - k.pos.z
        ).normalize();
        k.pos.x += dir.x * k.speed * dt;
        k.pos.y += dir.y * k.speed * dt;
        k.pos.z += dir.z * k.speed * dt;
        k.mesh.lookAt(k.pos.x + dir.x, k.pos.y + dir.y, k.pos.z + dir.z);
        k.mesh.rotateX(Math.PI / 2);
      } else {
        const forward = new THREE.Vector3(0, 0, -1);
        forward.applyQuaternion(this.player.mesh.quaternion);
        k.pos.x += forward.x * k.speed * dt;
        k.pos.y += forward.y * k.speed * dt;
        k.pos.z += forward.z * k.speed * dt;
        k.mesh.lookAt(k.pos.x + forward.x, k.pos.y + forward.y, k.pos.z + forward.z);
        k.mesh.rotateX(Math.PI / 2);
      }

      k.mesh.position.copy(k.pos);

      k.mesh.rotation.z += dt * 15;

      for (const e of enemies) {
        if (e.dead) continue;
        if (distance(k.pos, e.mesh.position) < 1.5) {
          k.hit = true;
          e.takeDamage(k.damage);
          this.effects.spawnBlood(e.mesh.position, 5);
          this.audio.playHitMarker();
          break;
        }
      }

      if (k.life <= 0 || k.hit || k.pos.y < -2) {
        this.scene.remove(k.mesh);
        this.thrownKnives.splice(i, 1);
      }
    }
  }

  update(dt, enemies) {
    this.akFireTimer = Math.max(0, this.akFireTimer - dt);
    this.knifeCooldown = Math.max(0, this.knifeCooldown - dt);
    this.tfx.window = Math.max(0, this.tfx.window - dt);

    this.updateTenjiroFlux(dt, enemies);
    this.updateReload(dt);
    this.updateThrownKnives(dt, enemies);
  }

  addKnifeAmmo(amount) {
    this.knifeCount += amount || 3;
  }

  addAkAmmo(amount) {
    this.akReserve += amount || 30;
  }

  reset() {
    this.akAmmo = 30;
    this.akReserve = 120;
    this.akFireTimer = 0;
    this.akReloading = false;
    this.akReloadTimer = 0;
    this.knifeCount = 5;
    this.knifeCooldown = 0;
    this.endTenjiroFlux();

    for (const k of this.thrownKnives) {
      this.scene.remove(k.mesh);
    }
    this.thrownKnives = [];
  }

  cleanup() {
    for (const k of this.thrownKnives) {
      this.scene.remove(k.mesh);
    }
    this.thrownKnives = [];
    if (this.swordMesh) {
      this.player.weaponPivot?.remove(this.swordMesh);
    }
  }
}
