import * as THREE from 'three';
import { makeBlock, rand, randInt } from './utils.js';

export class Environment {
  constructor(scene) {
    this.scene = scene;
    this.trainParts = [];
    this.coverObjects = [];
    this.pickups = [];
    this.trainSpeed = 0.5;
    this.trainPos = 0;
  }

  build() {
    this.createGround();
    this.createTrain();
    this.createCover();
    this.createDecorations();
    this.createSkybox();
  }

  createGround() {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({
        color: 0x8a7a5a,
        roughness: 0.9,
        metalness: 0.0
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const detail = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80, 40, 40),
      new THREE.MeshStandardMaterial({
        color: 0x7a6a4a,
        roughness: 1,
        wireframe: false
      })
    );
    detail.rotation.x = -Math.PI / 2;
    detail.position.y = 0.01;
    this.scene.add(detail);

    const pos = detail.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, Math.sin(x * 0.3) * Math.cos(z * 0.3) * 0.08 + Math.random() * 0.04);
    }
    pos.needsUpdate = true;
    detail.geometry.computeVertexNormals();
  }

  createTrain() {
    const trainGroup = new THREE.Group();

    const locoMat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.6, metalness: 0.3 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0x882222, roughness: 0.7 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.9, metalness: 0.5 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 5), locoMat);
    body.position.set(0, 0.75, 0);
    body.castShadow = true;
    trainGroup.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 1.5), redMat);
    cabin.position.set(0, 1.9, -1.5);
    cabin.castShadow = true;
    trainGroup.add(cabin);

    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.8, 8), locoMat);
    chimney.position.set(0, 2.2, 2.2);
    chimney.castShadow = true;
    trainGroup.add(chimney);

    for (let i = -2; i <= 2; i += 0.8) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.15, 8), wheelMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(0.6, 0.15, i);
      trainGroup.add(w);
      const w2 = w.clone();
      w2.position.x = -0.6;
      trainGroup.add(w2);
    }

    this.trainParts.push(trainGroup);

    const carriages = [];
    for (let c = 0; c < 3; c++) {
      const car = new THREE.Mesh(
        new THREE.BoxGeometry(2, 1.2, 6),
        new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.7 })
      );
      car.position.set(5 + c * 7, 0.6, 0);
      car.castShadow = true;
      this.trainParts.push(car);
      trainGroup.add(car);
    }

    trainGroup.position.set(-15, 0, -25);
    this.scene.add(trainGroup);
    this.trainGroup = trainGroup;

    const tracks = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.05, 60),
      new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.6, roughness: 0.8 })
    );
    tracks.position.set(-10, 0.03, -25);
    this.scene.add(tracks);

    const tracks2 = tracks.clone();
    tracks2.position.set(-10, 0.03, -24);
    tracks2.material = tracks.material.clone();
    this.scene.add(tracks2);

    this.trainBasePos = new THREE.Vector3(-10, 0, -25);
  }

  createCover() {
    const sandbagMat = new THREE.MeshStandardMaterial({ color: 0x8a7a4a, roughness: 0.95 });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.85 });
    const barrierMat = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.7, metalness: 0.3 });

    const positions = [
      { x: -5, z: -8 }, { x: 5, z: -8 }, { x: -8, z: -3 },
      { x: 8, z: -3 }, { x: -6, z: 5 }, { x: 6, z: 5 },
      { x: 0, z: -10 }, { x: -3, z: 8 }, { x: 3, z: 8 },
      { x: 0, z: -5 }, { x: -10, z: 0 }, { x: 10, z: 0 }
    ];

    for (const pos of positions) {
      const type = randInt(0, 2);
      let mesh, hp;
      if (type === 0) {
        mesh = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.8), sandbagMat);
        hp = 50;
      } else if (type === 1) {
        mesh = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), crateMat);
        hp = 30;
      } else {
        mesh = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.2, 0.15), barrierMat);
        hp = 80;
      }
      mesh.position.set(pos.x, mesh.geometry.parameters.height ? mesh.geometry.parameters.height / 2 : 0.5, pos.z);
      if (mesh.geometry.type === 'BoxGeometry') {
        const params = mesh.geometry.parameters;
        mesh.position.y = (params.height || 1) / 2;
      } else {
        mesh.position.y = 0.5;
      }
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.coverObjects.push({
        mesh,
        maxHp: hp,
        hp,
        pos: new THREE.Vector3(pos.x, 0, pos.z),
        halfExtents: new THREE.Vector3(
          (mesh.geometry.parameters.width || 1) / 2,
          (mesh.geometry.parameters.height || 0.6) / 2,
          (mesh.geometry.parameters.depth || 0.8) / 2
        )
      });
    }

    for (const t of [0, 1, 2]) {
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 1.0, 2.0),
        new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.8 })
      );
      wall.position.set(-12 + t * 12, 0.5, -12);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.scene.add(wall);
      this.coverObjects.push({
        mesh: wall,
        maxHp: 100,
        hp: 100,
        pos: wall.position.clone(),
        halfExtents: new THREE.Vector3(0.1, 0.5, 1.0)
      });
    }
  }

  createDecorations() {
    for (let i = 0; i < 15; i++) {
      const debris = new THREE.Mesh(
        new THREE.BoxGeometry(rand(0.2, 0.6), rand(0.05, 0.15), rand(0.2, 0.6)),
        new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.9 })
      );
      const x = rand(-20, 20);
      const z = rand(-20, 20);
      if (Math.abs(x) < 4 && Math.abs(z) < 4) continue;
      debris.position.set(x, 0.05, z);
      debris.rotation.y = rand(0, Math.PI * 2);
      debris.receiveShadow = true;
      this.scene.add(debris);
    }

    for (let i = 0; i < 8; i++) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.08, 2.5, 6),
        new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.8 })
      );
      const x = rand(-20, 20);
      const z = rand(-20, 20);
      if (Math.abs(x) < 5 && Math.abs(z) < 5) continue;
      post.position.set(x, 1.25, z);
      post.castShadow = true;
      this.scene.add(post);

      const wire = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.02, rand(2, 4)),
        new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.9 })
      );
      wire.position.set(x + rand(-1, 1), 2.3, z + rand(-1, 1));
      wire.rotation.y = rand(0, Math.PI * 2);
      this.scene.add(wire);
    }
  }

  createSkybox() {
    const skyMat = new THREE.MeshBasicMaterial({
      color: 0x1a1a2e,
      side: THREE.BackSide
    });
    const sky = new THREE.Mesh(new THREE.BoxGeometry(200, 200, 200), skyMat);
    this.scene.add(sky);

    const fogMat = new THREE.MeshBasicMaterial({
      color: 0xcc8844,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 5; i++) {
      const cloud = new THREE.Mesh(
        new THREE.SphereGeometry(rand(2, 5), 6, 6),
        fogMat.clone()
      );
      cloud.material.opacity = rand(0.05, 0.12);
      cloud.position.set(rand(-30, 0), rand(8, 20), rand(-30, -15));
      cloud.scale.x = rand(2, 4);
      this.scene.add(cloud);
    }
  }

  checkBulletCollision(origin, end) {
    const dir = new THREE.Vector3(end.x - origin.x, end.y - origin.y, end.z - origin.z);
    const maxDist = dir.length();
    dir.normalize();

    for (const cover of this.coverObjects) {
      if (cover.hp <= 0) continue;
      const mPos = cover.mesh.position;
      const he = cover.halfExtents;

      const oc = new THREE.Vector3(origin.x - mPos.x, origin.y - mPos.y, origin.z - mPos.z);

      const tMin = new THREE.Vector3(
        (-he.x - oc.x) / dir.x,
        (-he.y - oc.y) / dir.y,
        (-he.z - oc.z) / dir.z
      );
      const tMax = new THREE.Vector3(
        (he.x - oc.x) / dir.x,
        (he.y - oc.y) / dir.y,
        (he.z - oc.z) / dir.z
      );

      const t1 = new THREE.Vector3(
        Math.min(tMin.x, tMax.x),
        Math.min(tMin.y, tMax.y),
        Math.min(tMin.z, tMax.z)
      );
      const t2 = new THREE.Vector3(
        Math.max(tMin.x, tMax.x),
        Math.max(tMin.y, tMax.y),
        Math.max(tMin.z, tMax.z)
      );

      const tNear = Math.max(Math.max(t1.x, t1.y), t1.z);
      const tFar = Math.min(Math.min(t2.x, t2.y), t2.z);

      if (tNear <= tFar && tFar >= 0 && tNear <= maxDist) {
        const hitPoint = new THREE.Vector3(
          origin.x + dir.x * tNear,
          origin.y + dir.y * tNear,
          origin.z + dir.z * tNear
        );

        cover.hp -= 15;
        if (cover.hp <= 0) {
          this.destroyCover(cover);
        }

        return { hit: true, point: hitPoint, cover };
      }
    }
    return { hit: false };
  }

  destroyCover(cover) {
    this.scene.remove(cover.mesh);
    const pos = cover.mesh.position;
    for (let i = 0; i < 6; i++) {
      const piece = new THREE.Mesh(
        new THREE.BoxGeometry(rand(0.1, 0.3), rand(0.1, 0.3), rand(0.1, 0.3)),
        cover.mesh.material.clone()
      );
      piece.position.set(
        pos.x + rand(-0.5, 0.5),
        pos.y + rand(0, 0.5),
        pos.z + rand(-0.5, 0.5)
      );
      piece.userData = {
        vel: new THREE.Vector3(rand(-2, 2), rand(2, 5), rand(-2, 2)),
        life: 2.0
      };
      this.scene.add(piece);

      const remove = () => {
        clearInterval(piece._int);
        this.scene.remove(piece);
        piece.geometry.dispose();
        piece.material.dispose();
      };
      piece._int = setInterval(() => {
        piece.userData.life -= 0.016;
        piece.position.x += piece.userData.vel.x * 0.016;
        piece.position.y += piece.userData.vel.y * 0.016;
        piece.position.z += piece.userData.vel.z * 0.016;
        piece.userData.vel.y -= 9.8 * 0.016;
        if (piece.position.y < 0) {
          piece.position.y = 0;
          piece.userData.vel.x *= 0.5;
          piece.userData.vel.z *= 0.5;
        }
        if (piece.userData.life <= 0) remove();
      }, 16);
    }
  }

  update(dt, effects) {
    if (this.trainGroup) {
      this.trainPos += dt * this.trainSpeed;
      this.trainGroup.position.x = this.trainBasePos.x + Math.sin(this.trainPos * 0.1) * 2;
    }
  }

  getCoverPositions() {
    return this.coverObjects.filter(c => c.hp > 0).map(c => c.pos);
  }

  reset() {
    for (const cover of this.coverObjects) {
      cover.hp = cover.maxHp;
      if (!cover.mesh.parent) {
        this.scene.add(cover.mesh);
        cover.mesh.visible = true;
      }
    }
  }

  cleanup() {
    for (const cover of this.coverObjects) {
      this.scene.remove(cover.mesh);
      cover.mesh.geometry.dispose();
      cover.mesh.material.dispose();
    }
    this.coverObjects = [];
  }
}
