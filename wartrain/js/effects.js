import * as THREE from 'three';
import { rand, randInt } from './utils.js';

export class EffectsSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.trail = null;
    this.screenShake = { intensity: 0, duration: 0, timer: 0 };
    this.hitStop = { active: false, timer: 0, duration: 0, onEnd: null };
    this.grassMeshes = [];
    this.fireLights = [];
  }

  addSwordTrail(startPos, endPos, color) {
    const points = [];
    const segments = 12;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      points.push(new THREE.Vector3(
        lerp(startPos.x, endPos.x, t) + rand(-0.2, 0.2),
        lerp(startPos.y, endPos.y, t) + rand(-0.1, 0.1),
        lerp(startPos.z, endPos.z, t) + rand(-0.2, 0.2)
      ));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, 8, 0.08, 4, false);
    const mat = new THREE.MeshBasicMaterial({
      color: color || 0xff6600,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(geo, mat);
    this.scene.add(mesh);

    let life = 0.2;
    const fade = () => {
      life -= 0.016;
      if (life <= 0) {
        this.scene.remove(mesh);
        geo.dispose();
        mat.dispose();
        return;
      }
      mat.opacity = life / 0.2;
      requestAnimationFrame(fade);
    };
    fade();
  }

  spawnBlood(pos, count) {
    for (let i = 0; i < (count || 8); i++) {
      const size = rand(0.05, 0.15);
      const geo = new THREE.SphereGeometry(size, 4, 4);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color().setHSL(0, 1, rand(0.2, 0.5)),
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      const vel = new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3));
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life: rand(0.3, 0.8), decay: 0.02 });
    }
  }

  spawnExplosion(pos, color, count) {
    const cols = color || 0xff4400;
    for (let i = 0; i < (count || 20); i++) {
      const size = rand(0.1, 0.3);
      const geo = new THREE.SphereGeometry(size, 4, 4);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(cols).offsetHSL(rand(-0.05, 0.05), 0, 0),
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      const vel = new THREE.Vector3(rand(-5, 5), rand(1, 6), rand(-5, 5));
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life: rand(0.3, 0.8), decay: rand(0.02, 0.04) });
    }

    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(1.5, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffff00, transparent: true, opacity: 0.6 })
    );
    flash.position.copy(pos);
    this.scene.add(flash);
    let fl = 1;
    const fadeFlash = () => {
      fl -= 0.05;
      if (fl <= 0) { this.scene.remove(flash); flash.geometry.dispose(); flash.material.dispose(); return; }
      flash.material.opacity = fl * 0.6;
      flash.scale.setScalar(1 + (1 - fl) * 2);
      requestAnimationFrame(fadeFlash);
    };
    fadeFlash();
  }

  spawnDust(pos, count) {
    for (let i = 0; i < (count || 5); i++) {
      const s = rand(0.1, 0.25);
      const geo = new THREE.SphereGeometry(s, 4, 4);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xaa9966,
        transparent: true,
        opacity: 0.5
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos.x + rand(-0.5, 0.5), 0.1, pos.z + rand(-0.5, 0.5));
      const vel = new THREE.Vector3(rand(-1, 1), rand(0.5, 1.5), rand(-1, 1));
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life: rand(0.4, 0.8), decay: 0.015 });
    }
  }

  spawnMuzzleFlash(pos, dir) {
    const g = new THREE.Group();
    const flash = new THREE.Mesh(
      new THREE.PlaneGeometry(0.4, 0.4),
      new THREE.MeshBasicMaterial({
        color: 0xffff88,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      })
    );
    flash.position.set(0, 0, -0.3);
    g.add(flash);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xff8800, transparent: true, opacity: 0.7 })
    );
    g.add(glow);

    g.position.copy(pos);
    if (dir) g.lookAt(pos.clone().add(dir));
    else g.lookAt(pos.x, pos.y, pos.z - 1);

    this.scene.add(g);
    let life = 0.06;
    const fade = () => {
      life -= 0.016;
      if (life <= 0) {
        this.scene.remove(g);
        flash.geometry.dispose();
        flash.material.dispose();
        glow.geometry.dispose();
        glow.material.dispose();
        return;
      }
      flash.material.opacity = life / 0.06;
      requestAnimationFrame(fade);
    };
    fade();
  }

  spawnTracer(start, end) {
    const points = [start.clone(), end.clone()];
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({
      color: 0xffff00,
      transparent: true,
      opacity: 0.6
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 4, 4),
      new THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 0.8 })
    );
    glow.position.copy(end);
    this.scene.add(glow);

    let life = 0.1;
    const fade = () => {
      life -= 0.016;
      if (life <= 0) {
        this.scene.remove(line); geo.dispose(); mat.dispose();
        this.scene.remove(glow); glow.geometry.dispose(); glow.material.dispose();
        return;
      }
      mat.opacity = life / 0.1;
      requestAnimationFrame(fade);
    };
    fade();
  }

  spawnDamageNumber(pos, damage, color) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = color || '#ff4444';
    ctx.fillText('-' + damage, 64, 32);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(pos);
    sprite.position.y += 1.5;
    sprite.scale.set(2, 1, 1);
    this.scene.add(sprite);

    const startTime = performance.now();
    const lifetime = 800;
    const vy = 2.5;
    const bounce = 0.5 + Math.random() * 0.5;

    const animate = () => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(elapsed / lifetime, 1);
      if (t >= 1) {
        this.scene.remove(sprite);
        mat.dispose();
        texture.dispose();
        return;
      }
      sprite.position.y += vy * 0.016;
      sprite.position.x += Math.sin(elapsed * 0.005) * 0.3 * 0.016;
      sprite.material.opacity = 1 - t * t;
      requestAnimationFrame(animate);
    };
    animate();
  }

  spawnHitRing(pos, color, radius) {
    const ringGeo = new THREE.RingGeometry(0.05, 0.2, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: color || 0xffffff,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(pos.x, 0.05, pos.z);
    ring.rotation.x = -Math.PI / 2;
    this.scene.add(ring);

    let life = 0.4;
    const maxScale = radius * 2;
    const animate = () => {
      life -= 0.016;
      if (life <= 0) {
        this.scene.remove(ring);
        ringGeo.dispose();
        ringMat.dispose();
        return;
      }
      const t = 1 - life / 0.4;
      ring.scale.setScalar(1 + t * maxScale);
      ringMat.opacity = (1 - t) * 0.8;
      requestAnimationFrame(animate);
    };
    animate();
  }

  spawnSlashEffect(pos, color) {
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 1.2, 16),
      new THREE.MeshBasicMaterial({
        color: color || 0xffffff,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    arc.position.copy(pos);
    arc.position.y += 0.3;
    arc.rotation.x = Math.random() > 0.5 ? 0 : Math.PI;
    arc.rotation.y = rand(0, Math.PI * 2);
    arc.rotation.z = rand(-0.5, 0.5);
    this.scene.add(arc);

    let life = 0.25;
    const animate = () => {
      life -= 0.016;
      if (life <= 0) {
        this.scene.remove(arc);
        arc.geometry.dispose();
        arc.material.dispose();
        return;
      }
      const t = 1 - life / 0.25;
      arc.scale.setScalar(1 + t * 2);
      arc.material.opacity = (1 - t) * 0.6;
      requestAnimationFrame(animate);
    };
    animate();
  }

  spawnImpactSpark(pos) {
    for (let i = 0; i < 8; i++) {
      const size = rand(0.02, 0.06);
      const geo = new THREE.SphereGeometry(size, 3, 3);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffff88,
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      const vel = new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4));
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life: rand(0.15, 0.3), decay: 0.04 });
    }
  }

  spawnBulletImpact(pos, normal) {
    for (let i = 0; i < 5; i++) {
      const s = rand(0.03, 0.08);
      const geo = new THREE.SphereGeometry(s, 3, 3);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xaaaacc,
        transparent: true,
        opacity: 0.8
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      mesh.position.y += 0.05;
      const vel = new THREE.Vector3(rand(-2, 2), rand(0.5, 3), rand(-2, 2));
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life: rand(0.2, 0.5), decay: 0.02 });
    }
    const dustGeo = new THREE.SphereGeometry(0.1, 4, 4);
    const dustMat = new THREE.MeshBasicMaterial({
      color: 0x887766, transparent: true, opacity: 0.4
    });
    const dust = new THREE.Mesh(dustGeo, dustMat);
    dust.position.set(pos.x, 0.05, pos.z);
    this.scene.add(dust);
    this.particles.push({ mesh: dust, vel: new THREE.Vector3(0, 0.5, 0), life: 0.4, decay: 0.015 });
  }

  spawnEnemyDeathParticles(pos) {
    for (let i = 0; i < 12; i++) {
      const s = rand(0.08, 0.2);
      const geo = new THREE.SphereGeometry(s, 3, 3);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color().setHSL(rand(0, 0.1), 1, rand(0.3, 0.6)),
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      mesh.position.y += rand(0, 0.5);
      const vel = new THREE.Vector3(rand(-6, 6), rand(2, 8), rand(-6, 6));
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life: rand(0.4, 1.0), decay: 0.025 });
    }
  }

  spawnSmokePuff(pos, count) {
    for (let i = 0; i < (count || 5); i++) {
      const s = rand(0.2, 0.4);
      const geo = new THREE.SphereGeometry(s, 5, 5);
      const mat = new THREE.MeshBasicMaterial({
        color: 0x888888,
        transparent: true,
        opacity: 0.3
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      mesh.position.y += 0.5;
      const vel = new THREE.Vector3(rand(-1, 1), rand(0.5, 2), rand(-1, 1));
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life: rand(0.5, 1.0), decay: 0.012 });
    }
  }

  splitEnemy(pos, color) {
    const halves = [];
    for (let side of [-1, 1]) {
      const g = new THREE.Group();
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.7, 0.5),
        new THREE.MeshStandardMaterial({ color: color || 0x5c3a1e, roughness: 0.8 })
      );
      box.position.x = side * 0.2;
      g.add(box);

      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.25, 0.5, 0.25),
        new THREE.MeshStandardMaterial({ color: 0x2a3a1a, roughness: 0.9 })
      );
      leg.position.set(side * 0.15, -0.5, 0);
      g.add(leg);

      g.position.set(pos.x + side * 0.3, pos.y, pos.z);
      g.rotation.y = Math.random() * Math.PI * 2;
      this.scene.add(g);
      halves.push({
        group: g,
        vel: new THREE.Vector3(side * rand(2, 4), rand(3, 6), rand(-1, 1)),
        rot: rand(2, 6),
        life: 2.0
      });
    }
    return halves;
  }

  shake(intensity, duration) {
    this.screenShake.intensity = Math.max(this.screenShake.intensity, intensity);
    this.screenShake.duration = Math.max(this.screenShake.duration, duration);
    this.screenShake.timer = this.screenShake.duration;
  }

  triggerHitStop(duration, onEnd) {
    this.hitStop.active = true;
    this.hitStop.timer = duration;
    this.hitStop.duration = duration;
    this.hitStop.onEnd = onEnd || null;
  }

  createAmbientDust() {
    for (let i = 0; i < 40; i++) {
      const s = rand(0.05, 0.15);
      const geo = new THREE.SphereGeometry(s, 4, 4);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xccbb99,
        transparent: true,
        opacity: rand(0.1, 0.3)
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(rand(-30, 30), rand(0, 4), rand(-30, 30));
      this.scene.add(mesh);
      this.particles.push({
        mesh, vel: new THREE.Vector3(rand(-0.3, 0.3), rand(0.1, 0.3), rand(-0.3, 0.3)),
        life: 999, decay: 0, ambient: true
      });
    }
  }

  createGrass(scene) {
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x5a7a3a,
      roughness: 0.9,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 200; i++) {
      const w = rand(0.03, 0.08);
      const h = rand(0.3, 0.8);
      const geo = new THREE.PlaneGeometry(w, h);
      const mesh = new THREE.Mesh(geo, grassMat);
      const x = rand(-25, 25);
      const z = rand(-25, 25);
      if (Math.abs(x) < 3 && Math.abs(z) < 3) continue;
      mesh.position.set(x, h / 2, z);
      mesh.rotation.y = rand(0, Math.PI * 2);
      mesh.rotation.x = -rand(0.1, 0.3);
      scene.add(mesh);
      this.grassMeshes.push({ mesh, baseRot: mesh.rotation.x, speed: rand(0.5, 1.5), offset: rand(0, Math.PI * 2) });
    }
  }

  createFireLights(scene) {
    const cols = [0xff6600, 0xff4400, 0xff8800, 0xff2200];
    for (let i = 0; i < 6; i++) {
      const pos = { x: rand(-20, 20), z: rand(-20, 20) };
      const g = new THREE.Group();

      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.3, 0.6, 6),
        new THREE.MeshBasicMaterial({
          color: cols[i % cols.length],
          transparent: true,
          opacity: 0.8
        })
      );
      flame.position.y = 0.3;
      g.add(flame);

      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 6, 6),
        new THREE.MeshBasicMaterial({
          color: 0xff6600,
          transparent: true,
          opacity: 0.15
        })
      );
      glow.position.y = 0.1;
      g.add(glow);

      g.position.set(pos.x, 0, pos.z);
      scene.add(g);
      this.fireLights.push({
        group: g, flame, glow,
        basePos: { x: pos.x, z: pos.z },
        phase: rand(0, Math.PI * 2),
        speed: rand(1, 3)
      });

      const light = new THREE.PointLight(0xff4400, 0.5, 6);
      light.position.set(pos.x, 1.5, pos.z);
      scene.add(light);
      this.fireLights[this.fireLights.length - 1].light = light;
    }
  }

  createDebris(scene) {
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.9 });
    for (let i = 0; i < 30; i++) {
      const s = rand(0.1, 0.4);
      const geo = new THREE.BoxGeometry(s, s * rand(0.3, 1), s);
      const mesh = new THREE.Mesh(geo, debrisMat);
      mesh.position.set(rand(-25, 25), s / 2, rand(-25, 25));
      mesh.rotation.set(rand(0, Math.PI * 2), rand(0, Math.PI * 2), rand(0, Math.PI * 2));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
  }

  update(dt) {
    if (this.hitStop.active) {
      this.hitStop.timer -= dt;
      if (this.hitStop.timer <= 0) {
        this.hitStop.active = false;
        if (this.hitStop.onEnd) this.hitStop.onEnd();
      }
      return;
    }

    if (this.screenShake.timer > 0) {
      this.screenShake.timer -= dt;
      if (this.screenShake.timer < 0) this.screenShake.timer = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (p.ambient) {
        p.mesh.position.x += p.vel.x * dt;
        p.mesh.position.y += p.vel.y * dt;
        p.mesh.position.z += p.vel.z * dt;
        if (p.mesh.position.y > 4) p.mesh.position.y = 0;
        if (p.mesh.position.x > 30) p.mesh.position.x = -30;
        if (p.mesh.position.z > 30) p.mesh.position.z = -30;
        continue;
      }
      p.mesh.position.x += p.vel.x * dt;
      p.mesh.position.y += p.vel.y * dt;
      p.mesh.position.z += p.vel.z * dt;
      p.vel.y -= 9.8 * dt;
      p.life -= p.decay || 0.02;

      if (p.mesh.material) {
        p.mesh.material.opacity = Math.max(0, p.life / 0.8);
      }

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        if (p.mesh.geometry) p.mesh.geometry.dispose();
        if (p.mesh.material) p.mesh.material.dispose();
        this.particles.splice(i, 1);
      }
    }

    for (const f of this.fireLights) {
      const flicker = Math.sin(Date.now() * 0.005 * f.speed + f.phase) * 0.15;
      f.flame.scale.y = 1 + flicker;
      f.flame.scale.x = 1 + flicker * 0.3;
      if (f.light) {
        f.light.intensity = 0.3 + Math.sin(Date.now() * 0.003 * f.speed + f.phase) * 0.2;
      }
    }

    for (const g of this.grassMeshes) {
      const sway = Math.sin(Date.now() * 0.001 * g.speed + g.offset) * 0.15;
      g.mesh.rotation.x = g.baseRot + sway;
    }
  }

  getShakeOffset() {
    if (this.screenShake.timer <= 0) return { x: 0, y: 0 };
    const intensity = this.screenShake.intensity * (this.screenShake.timer / this.screenShake.duration);
    return {
      x: (Math.random() - 0.5) * intensity * 2,
      y: (Math.random() - 0.5) * intensity * 2
    };
  }

  isHitStopped() {
    return this.hitStop.active;
  }

  cleanup() {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      if (p.mesh.geometry) p.mesh.geometry.dispose();
      if (p.mesh.material) p.mesh.material.dispose();
    }
    this.particles = [];
    for (const g of this.grassMeshes) {
      this.scene.remove(g.mesh);
      g.mesh.geometry.dispose();
      g.mesh.material.dispose();
    }
    this.grassMeshes = [];
    for (const f of this.fireLights) {
      this.scene.remove(f.group);
      this.scene.remove(f.light);
    }
    this.fireLights = [];
  }
}

function lerp(a, b, t) { return a + (b - a) * t; }
