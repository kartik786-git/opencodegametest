import * as THREE from 'three';
import { makeEnemyBody, distance, clamp, rand } from './utils.js';

export class EnemyManager {
  constructor(scene, effects, audio, player) {
    this.scene = scene;
    this.effects = effects;
    this.audio = audio;
    this.player = player;

    this.enemies = [];
    this.wave = 0;
    this.enemiesRemaining = 0;
    this.enemiesPerWave = 5;
    this.waveDelay = 3;
    this.waveTimer = 0;
    this.waveActive = false;
    this.spawning = false;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.totalKills = 0;
    this.score = 0;
    this.gameOver = false;

    this.waveStartCallback = null;
    this.waveCompleteCallback = null;
  }

  startNextWave() {
    this.wave++;
    const count = Math.min(4 + this.wave * 3, 25);
    this.enemiesPerWave = count;
    this.enemiesRemaining = count;
    this.waveActive = true;
    this.spawning = true;
    this.spawnQueue = [];
    for (let i = 0; i < count; i++) {
      this.spawnQueue.push(i);
    }
    this.spawnTimer = 0;
    this.spawnInterval = Math.max(0.25, 0.8 - this.wave * 0.04);

    if (this.waveStartCallback) this.waveStartCallback(this.wave);
  }

  update(dt) {
    if (this.gameOver) return;

    if (!this.waveActive) {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.startNextWave();
      }
      return;
    }

    if (this.spawning && this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnEnemy();
        this.spawnTimer = this.spawnInterval;
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.dead) {
        if (e.deathTimer > 0) {
          e.deathTimer -= dt;
          if (e.deathTimer <= 0) {
            this.scene.remove(e.mesh);
            if (e.ragdollParts) {
              for (const part of e.ragdollParts) {
                this.scene.remove(part.group);
              }
            }
            this.enemies.splice(i, 1);
          }
        }
        continue;
      }

      e.update(dt, this.player);
      this.checkEnemyAttack(e, dt);
    }

    if (this.spawnQueue.length === 0 && this.enemies.every(e => e.dead || e.removed)) {
      this.waveActive = false;
      this.waveTimer = this.waveDelay;
      if (this.waveCompleteCallback) this.waveCompleteCallback(this.wave);
    }
  }

  spawnEnemy() {
    if (this.spawnQueue.length === 0) return;
    this.spawnQueue.pop();

    const angle = rand(0, Math.PI * 2);
    const dist = rand(18, 25);
    const pos = new THREE.Vector3(
      Math.cos(angle) * dist,
      0,
      Math.sin(angle) * dist
    );

    const enemy = new Enemy(this.scene, this.effects, this.audio, pos, this.wave);
    this.enemies.push(enemy);
    this.effects.spawnDust(pos, 3);
  }

  checkEnemyAttack(enemy, dt) {
    if (!this.player || enemy.dead) return;
    const dist = distance(enemy.mesh.position, this.player.mesh.position);
    if (dist < 2.0 && enemy.attackTimer <= 0) {
      const damage = 10 + this.wave * 2;
      this.player.takeDamage(damage);
      enemy.attackTimer = 1.5;
      this.audio.playDamage();
      this.effects.shake(0.08, 0.15);
    }
  }

  getNearestEnemy(pos, maxRange) {
    let nearest = null;
    let nearDist = maxRange || 999;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = distance(pos, e.mesh.position);
      if (d < nearDist) {
        nearDist = d;
        nearest = e;
      }
    }
    return nearest;
  }

  getAliveEnemyPositions() {
    const positions = [];
    for (const e of this.enemies) {
      if (!e.dead) positions.push(e.mesh.position.clone());
    }
    return positions;
  }

  reset() {
    for (const e of this.enemies) {
      this.scene.remove(e.mesh);
      if (e.ragdollParts) {
        for (const part of e.ragdollParts) {
          this.scene.remove(part.group);
        }
      }
    }
    this.enemies = [];
    this.wave = 0;
    this.enemiesPerWave = 5;
    this.waveActive = false;
    this.spawning = false;
    this.spawnQueue = [];
    this.totalKills = 0;
    this.score = 0;
    this.gameOver = false;
    this.waveTimer = 1.0;
  }

  cleanup() {
    for (const e of this.enemies) {
      this.scene.remove(e.mesh);
      if (e.ragdollParts) {
        for (const part of e.ragdollParts) {
          this.scene.remove(part.group);
        }
      }
    }
    this.enemies = [];
  }
}

export class Enemy {
  constructor(scene, effects, audio, position, wave) {
    this.scene = scene;
    this.effects = effects;
    this.audio = audio;

    this.mesh = makeEnemyBody();
    this.mesh.position.copy(position);
    this.mesh.position.y = 0.6;
    scene.add(this.mesh);

    this.maxHp = 50 + wave * 10;
    this.hp = this.maxHp;
    this.speed = 4 + wave * 0.2;
    this.wave = wave;
    this.dead = false;
    this.deathTimer = 0;
    this.attackTimer = 0;
    this.ragdollParts = null;

    this.wanderAngle = rand(0, Math.PI * 2);
    this.wanderTimer = 0;
    this.moveTarget = null;
  }

  takeDamage(amount) {
    if (this.dead) return;
    this.hp -= amount;
    this.effects.spawnBlood(this.mesh.position, 3);
    this.effects.spawnDamageNumber(this.mesh.position, amount);

    this.mesh.traverse((child) => {
      if (child.isMesh && child.material && child.material.color) {
        const orig = child.material.color.getHex();
        child.material.color.setHex(0xffffff);
        child.material.emissive = child.material.emissive || new THREE.Color(0x000000);
        child.material.emissive.setHex(0xff4400);
        child.material.emissiveIntensity = 0.5;
        setTimeout(() => {
          if (child.material) {
            child.material.color.setHex(orig);
            child.material.emissive.setHex(0x000000);
            child.material.emissiveIntensity = 0;
          }
        }, 80);
      }
    });

    const stagger = 0.08;
    this.mesh.position.y = 0.75;
    setTimeout(() => {
      if (!this.dead) this.mesh.position.y = 0.6;
    }, stagger * 1000);

    if (this.hp <= 0) {
      this.die();
    }
  }

  die() {
    this.dead = true;
    this.deathTimer = 3.0;
    this.audio.playEnemyDeath();
    this.effects.shake(0.15, 0.3);
    this.effects.spawnExplosion(this.mesh.position, 0xff4400, 15);
    this.effects.spawnDust(this.mesh.position, 8);

    const halves = this.effects.splitEnemy(this.mesh.position, 0x5c3a1e);
    this.ragdollParts = halves;

    this.mesh.visible = false;
  }

  update(dt, player) {
    if (this.dead) {
      if (this.ragdollParts) {
        for (const part of this.ragdollParts) {
          part.group.position.x += part.vel.x * dt;
          part.group.position.y += part.vel.y * dt;
          part.group.position.z += part.vel.z * dt;
          part.vel.y -= 9.8 * dt;
          part.group.rotation.x += part.rot * dt;
          part.life -= dt;
          if (part.group.position.y < 0) {
            part.group.position.y = 0;
            part.vel.x *= 0.5;
            part.vel.z *= 0.5;
          }
          if (part.life <= 0) {
            part.group.visible = false;
          }
        }
      }
      return;
    }

    this.attackTimer = Math.max(0, this.attackTimer - dt);

    const pPos = player.mesh.position;
    const dist = distance(this.mesh.position, pPos);

    if (dist < 2.0) {
      this.mesh.lookAt(pPos.x, this.mesh.position.y, pPos.z);
      return;
    }

    if (dist < 20) {
      const dir = new THREE.Vector3(
        pPos.x - this.mesh.position.x,
        0,
        pPos.z - this.mesh.position.z
      ).normalize();
      this.mesh.position.x += dir.x * this.speed * dt;
      this.mesh.position.z += dir.z * this.speed * dt;
      this.mesh.lookAt(pPos.x, this.mesh.position.y, pPos.z);
    } else {
      this.wanderTimer -= dt;
      if (this.wanderTimer <= 0) {
        this.wanderAngle += rand(-1, 1);
        this.wanderTimer = rand(1, 3);
      }
      this.mesh.position.x += Math.cos(this.wanderAngle) * this.speed * 0.5 * dt;
      this.mesh.position.z += Math.sin(this.wanderAngle) * this.speed * 0.5 * dt;
    }

    this.mesh.position.y = 0.6;
  }
}
