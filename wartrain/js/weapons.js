import * as THREE from 'three';
import { rand, distance, clamp } from './utils.js';

export class WeaponSystem {
  constructor(scene, player, effects, audio) {
    this.scene = scene;
    this.player = player;
    this.effects = effects;
    this.audio = audio;

    this.currentWeapon = 'ak47';
    this.swordCooldown = 0;
    this.swordCombo = { stage: 0, timer: 0 };
    this.akAmmo = 30;
    this.akReserve = 120;
    this.akFireTimer = 0;
    this.akReloading = false;
    this.akReloadTimer = 0;
    this.knifeCount = 5;
    this.knifeCooldown = 0;

    this.swordSwinging = false;
    this.swordSwingTimer = 0;
    this.swordArcHit = false;
    this.swordMesh = null;

    this.thrownKnives = [];
    this.bullets = [];

    this.setupSwordMesh();
  }

  setupSwordMesh() {
    const g = new THREE.Group();
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.8, roughness: 0.2 });
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1a, roughness: 0.9 });

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.25), bladeMat);
    blade.position.y = 0.7;
    blade.position.z = 0.05;
    g.add(blade);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.1), handleMat);
    guard.position.y = 0.05;
    g.add(guard);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.08), handleMat);
    handle.position.y = -0.15;
    g.add(handle);

    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.04, 0.3, 4),
      new THREE.MeshStandardMaterial({ color: 0xeeeeee, metalness: 0.8, roughness: 0.1 })
    );
    tip.position.y = 1.35;
    tip.rotation.x = 0;
    g.add(tip);

    this.swordMesh = g;
    this.swordMesh.position.set(0.6, 0.2, 0.5);
    this.swordMesh.rotation.x = -0.3;
    this.player.weaponPivot.add(g);
  }

  startSwing() {
    if (this.swordCooldown > 0 || this.swordSwinging) return;
    this.swordSwinging = true;
    this.swordSwingTimer = 0.4;
    this.swordArcHit = false;

    this.swordCombo.stage++;
    if (this.swordCombo.stage > 2) this.swordCombo.stage = 1;
    this.swordCombo.timer = 0.6;

    this.audio.playSwordSwish();

    const arcDir = this.swordCombo.stage === 1 ? -1 : 1;
    const origRotX = -0.3;
    const origRotZ = 0;

    this._swordAnim = {
      progress: 0,
      startRotX: origRotX,
      startRotZ: origRotZ,
      endRotX: origRotX + arcDir * Math.PI * 0.6,
      endRotZ: origRotZ + arcDir * 0.8,
      isHeavy: this.swordCombo.stage === 2
    };
  }

  updateSwordSwing(dt) {
    if (!this.swordSwinging) return;

    this.swordSwingTimer -= dt;
    const anim = this._swordAnim;
    if (anim) {
      anim.progress += dt * 3;
      const t = clamp(anim.progress, 0, 1);
      const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
      this.swordMesh.rotation.x = anim.startRotX + (anim.endRotX - anim.startRotX) * ease;
      this.swordMesh.rotation.z = anim.startRotZ + (anim.endRotZ - anim.startRotZ) * ease;

      if (t >= 0.5 && !this.swordArcHit) {
        this.swordArcHit = true;
        this.checkSwordHit(anim.isHeavy);
      }

      if (t >= 1) {
        this.swordMesh.rotation.x = -0.3;
        this.swordMesh.rotation.z = 0;
        this.swordSwinging = false;
        this.swordCooldown = 0.3;
      }
    }
  }

  checkSwordHit(isHeavy) {
    const origin = this.player.mesh.position.clone();
    origin.y += 0.5;
    const forward = new THREE.Vector3(0, 0, -1);
    forward.applyQuaternion(this.player.mesh.quaternion);

    const range = isHeavy ? 4 : 3;
    const arcAngle = isHeavy ? Math.PI * 0.3 : Math.PI * 0.8;
    const damage = isHeavy ? 35 : 25;

    return { origin, forward, range, arcAngle, damage, isHeavy };
  }

  getSwordHitData() {
    if (!this.swordArcHit) return null;
    return this._lastSwordHit;
  }

  fireAK47(targetPos) {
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
    const forward = new THREE.Vector3(0, 0, -1);
    forward.applyQuaternion(this.player.mesh.quaternion);
    muzzlePos.add(forward.clone().multiplyScalar(1));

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
    this.swordCooldown = Math.max(0, this.swordCooldown - dt);
    this.swordCombo.timer = Math.max(0, this.swordCombo.timer - dt);
    if (this.swordCombo.timer <= 0 && !this.swordSwinging) this.swordCombo.stage = 0;

    this.akFireTimer = Math.max(0, this.akFireTimer - dt);
    this.knifeCooldown = Math.max(0, this.knifeCooldown - dt);

    this.updateSwordSwing(dt);
    this.updateReload(dt);
    this.updateThrownKnives(dt, enemies);
  }

  getState() {
    return {
      currentWeapon: this.currentWeapon,
      swordCooldown: this.swordCooldown,
      swordCombo: this.swordCombo,
      akAmmo: this.akAmmo,
      akReserve: this.akReserve,
      akReloading: this.akReloading,
      akReloadTimer: this.akReloadTimer,
      knifeCount: this.knifeCount,
      knifeCooldown: this.knifeCooldown,
      swordSwinging: this.swordSwinging
    };
  }

  addKnifeAmmo(amount) {
    this.knifeCount += amount || 3;
  }

  addAkAmmo(amount) {
    this.akReserve += amount || 30;
  }

  reset() {
    this.swordCooldown = 0;
    this.swordCombo = { stage: 0, timer: 0 };
    this.akAmmo = 30;
    this.akReserve = 120;
    this.akFireTimer = 0;
    this.akReloading = false;
    this.akReloadTimer = 0;
    this.knifeCount = 5;
    this.knifeCooldown = 0;
    this.swordSwinging = false;
    this.swordSwingTimer = 0;
    this.swordArcHit = false;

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
