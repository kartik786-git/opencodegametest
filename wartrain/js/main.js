import * as THREE from 'three';
import { makePlayerBody, clamp, randomSpawnPos } from './utils.js';
import { AudioSystem } from './audio.js';
import { EffectsSystem } from './effects.js';
import { WeaponSystem } from './weapons.js';
import { EnemyManager } from './enemies.js';
import { Environment } from './environment.js';

class Game {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.clock = new THREE.Clock();

    this.player = { mesh: null, weaponPivot: null };
    this.weapons = null;
    this.enemies = null;
    this.environment = null;
    this.effects = null;
    this.audio = null;

    this.keys = {};
    this.mouseButtons = {};
    this.mouseX = 0;
    this.mouseY = 0;
    this.isLocked = false;

    this.cameraTheta = 0;
    this.cameraPhi = Math.PI / 4;
    this.cameraDist = 8;
    this.cameraTarget = new THREE.Vector3();
    this.cameraSmoothPos = new THREE.Vector3();

    this.playerHealth = 100;
    this.playerMaxHealth = 100;
    this.playerSpeed = 8;
    this.playerVelocity = new THREE.Vector3();
    this.gravity = -20;
    this.isGrounded = true;

    this.dodgeState = { active: false, timer: 0, cooldown: 0, dir: new THREE.Vector3() };
    this.invulnerable = false;
    this.invulnTimer = 0;

    this.score = 0;
    this.gameOver = false;

    this.damageFlashEl = null;
    this.akFireHeld = false;
    this.akFireTimer = 0;
    this.spawnedPickups = [];
    this.walkTime = 0;

    this.init();
  }

  init() {
    this.setupRenderer();
    this.setupScene();
    this.setupPlayer();
    this.setupSystems();
    this.setupInput();
    this.setupHUD();
    this.setupRestart();
    this.animate();
  }

  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    document.body.prepend(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 150);
    this.camera.position.set(0, 6, 10);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  setupScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x1a1a2e, 30, 70);
    this.scene.background = new THREE.Color(0x1a1a2e);

    const ambientLight = new THREE.AmbientLight(0x404060, 0.6);
    this.scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffcc88, 1.5);
    sunLight.position.set(20, 30, 10);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 80;
    sunLight.shadow.camera.left = -30;
    sunLight.shadow.camera.right = 30;
    sunLight.shadow.camera.top = 30;
    sunLight.shadow.camera.bottom = -30;
    this.scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0x8888ff, 0.3);
    fillLight.position.set(-20, 10, -20);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xff6644, 0.4);
    rimLight.position.set(-10, 5, 20);
    this.scene.add(rimLight);
  }

  setupPlayer() {
    const group = new THREE.Group();
    const body = makePlayerBody();
    group.add(body);
    group.userData = body.userData;
    group.position.set(0, 0.3, 0);
    this.scene.add(group);
    this.player.mesh = group;
    this.mesh = group;

    const pivot = new THREE.Group();
    pivot.position.set(0.3, 1.0, 0);
    group.add(pivot);
    this.player.weaponPivot = pivot;

    const gunGroup = new THREE.Group();
    const gunMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.6, roughness: 0.4 });
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.9), gunMat);
    barrel.position.z = -0.45;
    gunGroup.add(barrel);
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.35), gunMat);
    receiver.position.set(0, 0, 0.15);
    gunGroup.add(receiver);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.3), new THREE.MeshStandardMaterial({ color: 0x4a2a0a, roughness: 0.9 }));
    stock.position.set(0, 0, 0.4);
    gunGroup.add(stock);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.15), gunMat);
    mag.position.set(0, -0.1, 0.1);
    gunGroup.add(mag);
    gunGroup.position.set(0.4, 0.15, 0.2);
    gunGroup.rotation.x = 0.2;
    pivot.add(gunGroup);
    this.player.gunModel = gunGroup;
  }

  setupSystems() {
    this.audio = new AudioSystem();
    this.audio.init();

    this.effects = new EffectsSystem(this.scene);
    this.effects.createAmbientDust();
    this.effects.createGrass(this.scene);
    this.effects.createFireLights(this.scene);
    this.effects.createDebris(this.scene);
    this.audio.startAmbiance();

    this.environment = new Environment(this.scene);
    this.environment.build();

    this.weapons = new WeaponSystem(this.scene, this.player, this.effects, this.audio);

    this.enemies = new EnemyManager(this.scene, this.effects, this.audio, this);

    this.enemies.waveStartCallback = (wave) => {
      this.showWaveAnnounce(wave);
    };

    this.enemies.waveCompleteCallback = (wave) => {
      this.score += wave * 100;
    };
  }

  setupInput() {
    document.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;
      if (e.key === 'q') this.throwKnife();
      if (e.key === 'e') this.swingSword();
      if (e.key === 'r') this.weapons.startReload();
      if (e.key === ' ') {
        if (this.keys['shift']) this.dodgeRoll();
      }
      if (e.key === 'Escape') {
        if (this.isLocked) document.exitPointerLock();
      }
    });

    document.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });

    document.addEventListener('mousedown', (e) => {
      this.mouseButtons[e.button] = true;
      if (e.button === 0 && !this.isLocked) {
        this.renderer.domElement.requestPointerLock();
      }
      if (e.button === 0 && this.isLocked && !this.gameOver) {
        this.fireAK47();
      }
    });

    document.addEventListener('mouseup', (e) => {
      this.mouseButtons[e.button] = false;
      this.akFireHeld = false;
    });

    document.addEventListener('mousemove', (e) => {
      if (this.isLocked) {
        this.cameraTheta -= e.movementX * 0.005;
        this.cameraPhi = clamp(this.cameraPhi - e.movementY * 0.005, 0.1, Math.PI / 2 - 0.1);
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement === this.renderer.domElement;
    });
  }

  setupHUD() {
    this.damageFlashEl = document.createElement('div');
    this.damageFlashEl.className = 'damage-flash';
    document.body.appendChild(this.damageFlashEl);
  }

  setupRestart() {
    document.getElementById('restart-btn').addEventListener('click', () => this.restartGame());
  }

  swingSword() {
    if (this.gameOver) return;
    this.audio.ensureResumed();
    this.weapons.startTenjiroFlux();
  }

  throwKnife() {
    if (this.gameOver) return;
    this.audio.ensureResumed();
    const target = this.getAutoAimTarget(30);
    this.weapons.throwKnife(target ? target.mesh.position : null);
  }

  fireAK47() {
    if (this.gameOver) return;
    this.akFireHeld = true;
    const aimDir = this.getAimDirection();
    const target = this.getAutoAimTarget(30);
    const result = this.weapons.fireAK47(target ? target.mesh.position : null, aimDir);
    if (result) {
      let hitEnemy = false;
      for (const e of this.enemies.enemies) {
        if (e.dead) continue;
        const dist = e.mesh.position.distanceTo(result.origin);
        if (dist > 25) continue;
        const dirToEnemy = new THREE.Vector3()
          .copy(e.mesh.position)
          .sub(result.origin)
          .normalize();
        const angle = dirToEnemy.angleTo(aimDir);

        if (angle < 0.6) {
          e.takeDamage(result.damage);
          this.effects.spawnBlood(e.mesh.position, 3);
          this.effects.spawnBulletImpact(result.hit, aimDir);
          this.effects.shake(0.06, 0.1);
          this.audio.playHitMarker();
          if (e.dead) {
            this.killEnemy(e);
          }
          hitEnemy = true;
          break;
        }
      }

      if (!hitEnemy) {
        const coverResult = this.environment.checkBulletCollision(result.origin, result.hit);
        if (coverResult.hit) {
          this.effects.spawnDust(coverResult.point, 3);
          this.effects.spawnImpactSpark(coverResult.point);
        }
      }
    }
  }

  getAimDirection() {
    return new THREE.Vector3(
      Math.sin(this.cameraTheta),
      -Math.sin(this.cameraPhi) * 0.4,
      Math.cos(this.cameraTheta)
    ).normalize();
  }

  getAutoAimTarget(range) {
    let nearest = null;
    let nearDist = range || 30;
    const origin = this.player.mesh.position.clone();
    const forward = this.getAimDirection();

    for (const e of this.enemies.enemies) {
      if (e.dead) continue;
      const toEnemy = new THREE.Vector3().copy(e.mesh.position).sub(origin);
      const dist = toEnemy.length();
      if (dist > nearDist) continue;
      toEnemy.normalize();
      const angle = forward.angleTo(toEnemy);
      if (angle < 1.0) {
        if (dist < nearDist) {
          nearDist = dist;
          nearest = e;
        }
      }
    }
    return nearest;
  }

  killEnemy(enemy) {
    this.score += 50 + enemy.wave * 10;
    this.enemies.totalKills++;
    this.enemies.enemiesRemaining--;
    this.effects.shake(0.15, 0.25);
    this.effects.triggerHitStop(0.08);
    this.effects.spawnEnemyDeathParticles(enemy.mesh.position);
    this.effects.spawnSmokePuff(enemy.mesh.position, 8);
  }

  dodgeRoll() {
    if (this.dodgeState.active || this.dodgeState.cooldown > 0) return;
    this.audio.playDodge();

    this.dodgeState.active = true;
    this.dodgeState.timer = 0.5;
    this.dodgeState.cooldown = 2.0;
    this.invulnerable = true;
    this.invulnTimer = 0.5;

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.player.mesh.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.player.mesh.quaternion);
    this.dodgeState.dir.set(0, 0, 0);
    if (this.keys['w']) this.dodgeState.dir.add(forward);
    if (this.keys['s']) this.dodgeState.dir.sub(forward);
    if (this.keys['a']) this.dodgeState.dir.sub(right);
    if (this.keys['d']) this.dodgeState.dir.add(right);
    if (this.dodgeState.dir.length() < 0.1) this.dodgeState.dir.copy(forward);
    this.dodgeState.dir.normalize();

    this.effects.spawnDust(this.player.mesh.position, 5);
  }

  takeDamage(amount) {
    if (this.invulnerable || this.gameOver) return;
    this.playerHealth -= amount;
    this.effects.shake(0.12, 0.2);

    this.damageFlashEl.classList.add('show');
    setTimeout(() => this.damageFlashEl.classList.remove('show'), 100);

    if (this.playerHealth <= 0) {
      this.playerHealth = 0;
      this.endGame();
    }
  }

  showWaveAnnounce(wave) {
    const el = document.getElementById('wave-announce');
    const count = this.enemies.enemiesPerWave;
    el.innerHTML = `WAVE ${wave}<span class="wave-sub">${count} enemies incoming</span>`;
    el.classList.add('show');
    this.audio.playHorn();
    setTimeout(() => el.classList.remove('show'), 2500);
  }

  endGame() {
    this.gameOver = true;
    document.getElementById('game-over-overlay').classList.remove('hidden');
    document.getElementById('final-wave').textContent = this.enemies.wave;
    document.getElementById('final-score').textContent = this.score;
    if (document.pointerLockElement) document.exitPointerLock();
  }

  restartGame() {
    document.getElementById('game-over-overlay').classList.add('hidden');

    this.playerHealth = 100;
    this.score = 0;
    this.gameOver = false;
    this.invulnerable = false;
    this.invulnTimer = 0;
    this.dodgeState = { active: false, timer: 0, cooldown: 0, dir: new THREE.Vector3() };
    this.akFireHeld = false;
    this.cameraTheta = 0;
    this.cameraPhi = Math.PI / 4;
    this.playerVelocity.set(0, 0, 0);

    this.player.mesh.position.set(0, 0, 0);
    this.player.mesh.rotation.y = 0;

    this.enemies.reset();
    this.environment.reset();
    this.weapons.reset();

    this.enemies.waveTimer = 1.0;
  }

  updatePlayer(dt) {
    if (this.gameOver || this.effects.isHitStopped()) {
      this.weapons.update(dt, this.enemies.enemies);
      return;
    }

    this.weapons.update(dt, this.enemies.enemies);

    const tfx = this.weapons.tfx;
    const GROUND_Y = 0.3;

    if (tfx.active && tfx.phase >= 5) {
      this.player.mesh.position.y = GROUND_Y + tfx.jumpHeight;
      this.invulnerable = true;
      return;
    }

    if (tfx.jumpHeight > 0 && !tfx.active) {
      this.player.mesh.position.y = GROUND_Y;
    }

    if (this.akFireHeld) {
      this.akFireTimer -= dt;
      if (this.akFireTimer <= 0) {
        this.fireAK47();
        this.akFireTimer = 0.12;
      }
    }

    if (this.dodgeState.active) {
      this.dodgeState.timer -= dt;
      const speed = 15;
      this.player.mesh.position.x += this.dodgeState.dir.x * speed * dt;
      this.player.mesh.position.z += this.dodgeState.dir.z * speed * dt;

      this.player.mesh.rotation.y += dt * 15;
      const roll = Math.sin(this.dodgeState.timer / 0.5 * Math.PI) * 1.5;
      this.player.mesh.rotation.z = roll;

      if (this.dodgeState.timer <= 0) {
        this.dodgeState.active = false;
        this.player.mesh.rotation.z = 0;
        this.invulnerable = false;
      }
      return;
    }

    this.dodgeState.cooldown = Math.max(0, this.dodgeState.cooldown - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.invulnTimer <= 0) this.invulnerable = false;

    const camDir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    camDir.y = 0;
    camDir.normalize();
    const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    camRight.y = 0;
    camRight.normalize();

    const moveDir = new THREE.Vector3(0, 0, 0);
    if (this.keys['w']) moveDir.add(camDir);
    if (this.keys['s']) moveDir.sub(camDir);
    if (this.keys['a']) moveDir.sub(camRight);
    if (this.keys['d']) moveDir.add(camRight);

    if (moveDir.length() > 0) {
      moveDir.normalize();
      this.player.mesh.position.x += moveDir.x * this.playerSpeed * dt;
      this.player.mesh.position.z += moveDir.z * this.playerSpeed * dt;

      const targetRot = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetRot - this.player.mesh.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.player.mesh.rotation.y += diff * 10 * dt;
    }

    this.player.isMoving = moveDir.length() > 0.01;

    this.animatePlayer(dt);

    if (this.player.mesh.position.y > GROUND_Y) {
      this.player.mesh.position.y = Math.max(GROUND_Y, this.player.mesh.position.y - 20 * dt);
    } else {
      this.player.mesh.position.y = GROUND_Y;
    }
  }

  animatePlayer(dt) {
    const ud = this.player.mesh.userData;
    if (!ud) return;
    const walkPhase = (this.walkTime || 0);

    if (this.player.isMoving) {
      this.walkTime += dt * 10;
    } else {
      this.walkTime = 0;
      this.idleLerp = 0;
    }

    const t = this.player.isMoving ? 1 : Math.max(0, (this.idleLerp || 0) - dt * 8);
    this.idleLerp = t;

    const swing = this.player.isMoving ? Math.sin(walkPhase) * 0.6 : Math.sin(Date.now() * 0.002) * 0.03;
    const elbow = this.player.isMoving ? Math.abs(Math.sin(walkPhase)) * 0.4 : 0;
    const knee = this.player.isMoving ? Math.abs(Math.cos(walkPhase)) * 0.5 : 0;

    if (ud.leftArm) ud.leftArm.rotation.x = swing;
    if (ud.leftElbow) ud.leftElbow.rotation.x = -elbow;
    if (ud.rightArm) ud.rightArm.rotation.x = -swing;
    if (ud.rightElbow) ud.rightElbow.rotation.x = elbow;

    if (ud.leftLeg) ud.leftLeg.rotation.x = -swing;
    if (ud.leftKnee) ud.leftKnee.rotation.x = knee;
    if (ud.rightLeg) ud.rightLeg.rotation.x = swing;
    if (ud.rightKnee) ud.rightKnee.rotation.x = -knee;
  }

  updateCamera(dt) {
    const target = this.player.mesh.position.clone();
    target.y += 1.5;

    const idealPos = new THREE.Vector3(
      target.x + this.cameraDist * Math.sin(this.cameraTheta) * Math.cos(this.cameraPhi),
      target.y + this.cameraDist * Math.sin(this.cameraPhi),
      target.z + this.cameraDist * Math.cos(this.cameraTheta) * Math.cos(this.cameraPhi)
    );

    if (!this.cameraSmoothPos.x) {
      this.cameraSmoothPos.copy(idealPos);
    }

    this.cameraSmoothPos.lerp(idealPos, 1 - Math.pow(0.01, dt));

    const shake = this.effects.getShakeOffset();
    this.camera.position.x = this.cameraSmoothPos.x + shake.x;
    this.camera.position.y = this.cameraSmoothPos.y + shake.y;
    this.camera.position.z = this.cameraSmoothPos.z;

    this.camera.lookAt(target);
  }

  updateHUD() {
    document.getElementById('wave-num').textContent = this.enemies.wave;
    document.getElementById('enemy-val').textContent = this.enemies.enemies.filter(e => !e.dead).length;
    document.getElementById('score-val').textContent = this.score;

    const hpPct = (this.playerHealth / this.playerMaxHealth) * 100;
    document.getElementById('health-fill').style.width = hpPct + '%';
    document.getElementById('health-text').textContent = Math.ceil(this.playerHealth);

    const ws = this.weapons.getState();
    document.getElementById('ammo-val').textContent = ws.akReloading ? '...' : ws.akAmmo;
    document.getElementById('ammo-reserve').textContent = ws.akReserve;
    document.getElementById('knife-count').textContent = ws.knifeCount;
  }

  checkPickups() {
    if (this.spawnedPickups.length === 0) {
      this.spawnPickups();
    }

    for (let i = this.spawnedPickups.length - 1; i >= 0; i--) {
      const p = this.spawnedPickups[i];
      if (p.collected) continue;
      const dist = p.mesh.position.distanceTo(this.player.mesh.position);
      if (dist < 2.0) {
        p.collected = true;
        this.scene.remove(p.mesh);
        this.audio.playPickup();

        if (p.type === 'health') {
          this.playerHealth = Math.min(this.playerMaxHealth, this.playerHealth + 25);
        } else if (p.type === 'ammo') {
          this.weapons.addKnifeAmmo(3);
          this.weapons.addAkAmmo(15);
        }

        setTimeout(() => {
          p.collected = false;
          const pos = randomSpawnPos(15);
          p.mesh.position.set(pos.x, 0.5, pos.z);
          p.mesh.visible = true;
          this.scene.add(p.mesh);
        }, 15000);
      }
    }
  }

  spawnPickups() {
    const types = ['health', 'ammo'];
    for (const type of types) {
      const pos = randomSpawnPos(15);
      let mesh;
      if (type === 'health') {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.3, 0.5),
          new THREE.MeshStandardMaterial({ color: 0x00ff44, emissive: 0x00ff44, emissiveIntensity: 0.3 })
        );
        const cross1 = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.06, 0.06),
          new THREE.MeshStandardMaterial({ color: 0xffffff })
        );
        cross1.position.y = 0;
        mesh.add(cross1);
        const cross2 = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.3, 0.06),
          new THREE.MeshStandardMaterial({ color: 0xffffff })
        );
        cross2.position.y = 0;
        mesh.add(cross2);
      } else {
        const g = new THREE.Group();
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.4, 0.5),
          new THREE.MeshStandardMaterial({ color: 0xff8800, emissive: 0xff8800, emissiveIntensity: 0.2 })
        );
        g.add(box);
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(0.52, 0.06, 0.06),
          new THREE.MeshStandardMaterial({ color: 0x222222 })
        );
        band.position.y = 0;
        g.add(band);
        mesh = g;
      }
      mesh.position.set(pos.x, 0.5, pos.z);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.spawnedPickups.push({ mesh, type, collected: false, respawnTimer: 0 });
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);

    if (!this.gameOver) {
      this.updatePlayer(dt);
      this.enemies.update(dt);
      this.environment.update(dt, this.effects);
      this.checkPickups();
    }

    this.effects.update(dt);
    this.updateCamera(dt);
    this.updateHUD();

    this.renderer.render(this.scene, this.camera);
  }
}

const game = new Game();
