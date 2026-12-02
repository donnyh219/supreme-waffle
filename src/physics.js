import { getElevation } from './terrain.js';
import { PLANE_CONFIGS } from './aircraft.js';

export class FlightPhysics {
  constructor(aircraft) {
    this.aircraft = aircraft;
    this.planeType = aircraft.userData.planeType || 'f16';
    this.config = PLANE_CONFIGS[this.planeType];

    this.speed = 100.0;
    this.pitchRate = 0;
    this.rollRate = 0;
    this.yawRate = 0;
    this.gForce = 1.0;
    this.isCrashed = false;

    this.reset();
  }

  setPlaneType(type) {
    this.planeType = type;
    this.config = PLANE_CONFIGS[type];
  }

  reset() {
    this.aircraft.position.set(0, getElevation(0, 0) + 4.5, 950);
    this.aircraft.quaternion.set(0, 0, 0, 1);
    this.speed = 60.0;
    this.isCrashed = false;
    this.pitchRate = 0;
    this.rollRate = 0;
    this.yawRate = 0;
  }

  update(dt, controls) {
    if (this.isCrashed) return;

    const cfg = this.config;

    // Angular responsiveness based on aircraft model & speed dynamic pressure
    const dynamicPressure = Math.min(1.4, Math.max(0.2, this.speed / 120.0));
    const targetPitchRate = controls.pitch * cfg.pitchRate * dynamicPressure;
    const targetRollRate = controls.roll * cfg.rollRate * dynamicPressure;
    const targetYawRate = controls.yaw * cfg.yawRate * dynamicPressure;

    this.pitchRate = THREE.MathUtils.lerp(this.pitchRate, targetPitchRate, 6 * dt);
    this.rollRate = THREE.MathUtils.lerp(this.rollRate, targetRollRate, 7 * dt);
    this.yawRate = THREE.MathUtils.lerp(this.yawRate, targetYawRate, 5 * dt);

    this.aircraft.rotateX(this.pitchRate * dt);
    this.aircraft.rotateZ(-this.rollRate * dt);
    this.aircraft.rotateY(this.yawRate * dt);

    // Engine thrust & linear velocity
    const targetSpeed = (controls.throttle / 100) * cfg.maxSpeedKts;
    this.speed = THREE.MathUtils.lerp(this.speed, targetSpeed, 0.45 * dt);

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.aircraft.quaternion);
    const velocity = forward.clone().multiplyScalar(this.speed * dt * 9.5);

    // Lift and gravity
    const liftRatio = Math.min(1.2, Math.max(0.0, (this.speed - cfg.stallSpeed * 0.5) / cfg.stallSpeed));
    const lift = new THREE.Vector3(0, 1, 0)
      .applyQuaternion(this.aircraft.quaternion)
      .multiplyScalar(9.8 * 2.8 * dt * liftRatio * cfg.liftCoeff);

    const gravity = new THREE.Vector3(0, -9.8 * 2.8 * dt, 0);

    this.aircraft.position.add(velocity);
    this.aircraft.position.add(lift);
    this.aircraft.position.add(gravity);

    this.gForce = 1.0 + (this.pitchRate * (this.speed / 35.0));

    // Ground interaction & Crash check
    const groundAlt = getElevation(this.aircraft.position.x, this.aircraft.position.z);
    const clearance = 2.4;

    if (this.aircraft.position.y <= groundAlt + clearance) {
      // Check for hard crash: steep pitch, upside down roll, or high vertical descent
      const euler = new THREE.Euler().setFromQuaternion(this.aircraft.quaternion, 'YXZ');
      const pitchDeg = Math.abs(euler.x * (180 / Math.PI));
      const rollDeg = Math.abs(euler.z * (180 / Math.PI));

      if (pitchDeg > 28 || rollDeg > 45 || this.speed > 210) {
        this.isCrashed = true;
      } else {
        // Safe ground roll landing
        this.aircraft.position.y = groundAlt + clearance;
        euler.x = 0;
        euler.z = 0;
        this.aircraft.quaternion.setFromEuler(euler);
        this.speed *= 0.97;
      }
    }
  }
}
