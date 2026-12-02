import { getElevation } from './terrain.js';

export class EmergencyServices {
  constructor(scene) {
    this.scene = scene;
    this.active = false;
    this.crashLocation = new THREE.Vector3();
    this.fireExtinguished = false;
    this.fireHealth = 100;

    this.truck = this.createFireTruck();
    this.truck.visible = false;
    this.scene.add(this.truck);

    this.truckSpeed = 0;
    this.truckHeading = 0;

    // Fire & Smoke Particles
    this.particles = [];
    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);

    // Water Stream Particles
    this.waterParticles = [];
  }

  createFireTruck() {
    const truck = new THREE.Group();

    // Body
    const redMat = new THREE.MeshStandardMaterial({ color: 0xcc0000, roughness: 0.4 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x222222 });

    const chassisGeo = new THREE.BoxGeometry(4.2, 2.6, 9.5);
    const chassis = new THREE.Mesh(chassisGeo, redMat);
    chassis.position.y = 1.8;
    chassis.castShadow = true;
    truck.add(chassis);

    // Windshield
    const cabGeo = new THREE.BoxGeometry(4.0, 1.4, 2.8);
    const cabMat = new THREE.MeshStandardMaterial({ color: 0x112233 });
    const cab = new THREE.Mesh(cabGeo, cabMat);
    cab.position.set(0, 2.8, -2.4);
    truck.add(cab);

    // Flashing Emergency Light Bar
    const lightBarGeo = new THREE.BoxGeometry(2.2, 0.4, 0.6);
    this.lightBarMat = new THREE.MeshBasicMaterial({ color: 0x0055ff });
    const lightBar = new THREE.Mesh(lightBarGeo, this.lightBarMat);
    lightBar.position.set(0, 3.7, -2.4);
    truck.add(lightBar);

    // Wheels (6x6 heavy tender)
    const wheelGeo = new THREE.CylinderGeometry(0.8, 0.8, 0.6, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    [-3.0, 0.5, 3.0].forEach(z => {
      [-2.2, 2.2].forEach(x => {
        const wheel = new THREE.Mesh(wheelGeo, darkMat);
        wheel.position.set(x, 0.8, z);
        truck.add(wheel);
      });
    });

    // Roof Monitor (Water Cannon)
    const cannonGeo = new THREE.CylinderGeometry(0.18, 0.22, 1.8, 8);
    cannonGeo.rotateX(Math.PI / 2);
    this.cannon = new THREE.Mesh(cannonGeo, whiteMat);
    this.cannon.position.set(0, 3.6, -1.0);
    truck.add(this.cannon);

    return truck;
  }

  triggerCrash(planePos) {
    this.active = true;
    this.fireExtinguished = false;
    this.fireHealth = 100;
    this.crashLocation.copy(planePos);

    // Spawn ARFF Crash Tender from Fire Station ramp
    const stationRamp = new THREE.Vector3(150, getElevation(150, 200) + 1.0, 200);
    this.truck.position.copy(stationRamp);
    this.truck.quaternion.set(0, 0, 0, 1);
    this.truck.visible = true;
    this.truckSpeed = 0;

    // Direct truck towards crash site
    this.truck.lookAt(this.crashLocation.x, this.truck.position.y, this.crashLocation.z);
    this.truckHeading = this.truck.rotation.y;

    // Spawn Flame & Smoke Emitter
    this.initCrashFire();

    // Show Rescue HUD
    const rescueHud = document.getElementById('rescue-hud');
    if (rescueHud) rescueHud.classList.remove('hidden');
  }

  initCrashFire() {
    this.clearParticles();
    for (let i = 0; i < 40; i++) {
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(1.2 + Math.random() * 1.5, 8, 8),
        new THREE.MeshBasicMaterial({
          color: Math.random() > 0.4 ? 0xff4500 : 0x222222,
          transparent: true,
          opacity: 0.85
        })
      );
      p.position.copy(this.crashLocation);
      p.position.x += (Math.random() - 0.5) * 8;
      p.position.z += (Math.random() - 0.5) * 8;
      p.userData = {
        vy: 2 + Math.random() * 4,
        grow: 1 + Math.random() * 2,
        life: Math.random()
      };
      this.particleGroup.add(p);
      this.particles.push(p);
    }
  }

  clearParticles() {
    while (this.particleGroup.children.length > 0) {
      this.particleGroup.remove(this.particleGroup.children[0]);
    }
    this.particles = [];
  }

  shootWater(dt) {
    if (this.fireExtinguished) return;

    for (let i = 0; i < 3; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0x88ccff, transparent: true, opacity: 0.7 })
      );
      // Spawn at cannon nozzle
      const nozzlePos = this.truck.position.clone().add(new THREE.Vector3(0, 3.6, -1.8).applyQuaternion(this.truck.quaternion));
      drop.position.copy(nozzlePos);

      const fwd = new THREE.Vector3(0, 0.25, -1).applyQuaternion(this.truck.quaternion).normalize();
      fwd.x += (Math.random() - 0.5) * 0.1;
      fwd.z += (Math.random() - 0.5) * 0.1;

      drop.userData = {
        velocity: fwd.multiplyScalar(65 + Math.random() * 15),
        life: 0
      };
      this.scene.add(drop);
      this.waterParticles.push(drop);
    }

    // Extinguish crash fire if within 45 meters
    const distToWreck = this.truck.position.distanceTo(this.crashLocation);
    if (distToWreck < 45) {
      this.fireHealth = Math.max(0, this.fireHealth - 30 * dt);
      if (this.fireHealth <= 0) {
        this.fireExtinguished = true;
        this.clearParticles();
      }
    }
  }

  update(dt, controls) {
    if (!this.active) return;

    // Siren Light Strobe
    if (Math.floor(Date.now() / 150) % 2 === 0) {
      this.lightBarMat.color.setHex(0xff0022);
    } else {
      this.lightBarMat.color.setHex(0x0044ff);
    }

    // Fire Engine Driving Physics
    const accel = 25.0;
    const steer = 1.4;

    if (controls.pitch < -0.2) this.truckSpeed = Math.min(35, this.truckSpeed + accel * dt);
    else if (controls.pitch > 0.2) this.truckSpeed = Math.max(-12, this.truckSpeed - accel * dt);
    else this.truckSpeed = THREE.MathUtils.lerp(this.truckSpeed, 0, 1.8 * dt);

    if (Math.abs(this.truckSpeed) > 0.5) {
      const dir = this.truckSpeed > 0 ? 1 : -1;
      this.truckHeading -= controls.roll * steer * dt * dir;
      this.truck.rotation.y = this.truckHeading;
    }

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.truck.quaternion);
    this.truck.position.add(forward.multiplyScalar(this.truckSpeed * dt));

    const groundY = getElevation(this.truck.position.x, this.truck.position.z);
    this.truck.position.y = THREE.MathUtils.lerp(this.truck.position.y, groundY, 12 * dt);

    // Water Cannon Trigger
    if (controls.fireSuppression) {
      this.shootWater(dt);
    }

    // Update Water drops
    for (let i = this.waterParticles.length - 1; i >= 0; i--) {
      const drop = this.waterParticles[i];
      drop.userData.life += dt;
      drop.userData.velocity.y -= 18 * dt; // Gravity on water
      drop.position.addScaledVector(drop.userData.velocity, dt);

      if (drop.userData.life > 1.2 || drop.position.y < getElevation(drop.position.x, drop.position.z)) {
        this.scene.remove(drop);
        this.waterParticles.splice(i, 1);
      }
    }

    // Animate Fire & Smoke
    if (!this.fireExtinguished) {
      this.particles.forEach(p => {
        p.position.y += p.userData.vy * dt;
        p.scale.addScalar(p.userData.grow * dt);
                p.material.opacity = Math.max(0, p.material.opacity - 0.7 * dt);
        p.userData.life += dt;

        // Reset particle when it fades or lives past lifetime
        if (p.userData.life > 1.2 || p.material.opacity <= 0) {
          p.position.copy(this.crashLocation);
          p.position.x += (Math.random() - 0.5) * 8;
          p.position.z += (Math.random() - 0.5) * 8;
          p.scale.set(1, 1, 1);
          p.material.opacity = 0.85;
          p.userData.life = 0;
        }
      });
    }

    // Update Rescue HUD Elements
    const fireBar = document.getElementById('fire-health-bar');
    if (fireBar) {
      fireBar.style.width = `${Math.max(0, this.fireHealth)}%`;
    }

    const rescueStatus = document.getElementById('rescue-status');
    if (rescueStatus) {
      if (this.fireExtinguished) {
        rescueStatus.innerText = 'STATUS: FIRE EXTINGUISHED - SITE SECURED';
        rescueStatus.style.color = '#00ff88';
      } else {
        rescueStatus.innerText = `STATUS: ACTIVE EMERGENCY (${Math.round(this.fireHealth)}%)`;
        rescueStatus.style.color = '#ff3333';
      }
    }
  }

  reset() {
    this.active = false;
    this.truck.visible = false;
    this.truckSpeed = 0;
    this.fireExtinguished = false;
    this.fireHealth = 100;

    this.clearParticles();

    // Clean up any remaining water particles
    for (const drop of this.waterParticles) {
      this.scene.remove(drop);
    }
    this.waterParticles = [];

    const rescueHud = document.getElementById('rescue-hud');
    if (rescueHud) rescueHud.classList.add('hidden');
  }

  dispose() {
    this.reset();
    this.scene.remove(this.truck);
    this.scene.remove(this.particleGroup);
  }
}
