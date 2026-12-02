export const PLANE_CONFIGS = {
  f16: {
    name: 'F-16 VIPER',
    maxSpeedKts: 450,
    pitchRate: 1.6,
    rollRate: 2.8,
    yawRate: 0.8,
    liftCoeff: 1.2,
    stallSpeed: 70
  },
  c172: {
    name: 'CESSNA 172',
    maxSpeedKts: 140,
    pitchRate: 0.9,
    rollRate: 1.4,
    yawRate: 0.5,
    liftCoeff: 1.8,
    stallSpeed: 45
  },
  airliner: {
    name: 'BOEING 737',
    maxSpeedKts: 320,
    pitchRate: 0.65,
    rollRate: 0.9,
    yawRate: 0.35,
    liftCoeff: 1.5,
    stallSpeed: 85
  }
};

export function createAircraft(type = 'f16') {
  const group = new THREE.Group();
  group.userData.planeType = type;
  group.userData.animatedParts = [];

  if (type === 'f16') {
    buildF16(group);
  } else if (type === 'c172') {
    buildCessna(group);
  } else if (type === 'airliner') {
    buildAirliner(group);
  }

  return group;
}

// 1. F-16 Fast Jet
function buildF16(group) {
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x9fa8a3, metalness: 0.7, roughness: 0.3 });
  const canopyMat = new THREE.MeshPhysicalMaterial({ color: 0x113344, roughness: 0.1, transmission: 0.85, transparent: true });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x2e4053 });

  // Fuselage
  const fuseGeo = new THREE.ConeGeometry(1.2, 13, 24);
  fuseGeo.rotateX(Math.PI / 2);
  const fuse = new THREE.Mesh(fuseGeo, bodyMat);
  fuse.castShadow = true;
  group.add(fuse);

  // Cockpit
  const canopyGeo = new THREE.SphereGeometry(0.7, 16, 16);
  canopyGeo.scale(0.8, 0.85, 2.2);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 0.75, -1.2);
  group.add(canopy);

  // Delta Wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.5);
  wingShape.lineTo(6.5, -4.2);
  wingShape.lineTo(6.2, -5.6);
  wingShape.lineTo(0.5, -3.0);
  wingShape.lineTo(-0.5, -3.0);
  wingShape.lineTo(-6.2, -5.6);
  wingShape.lineTo(-6.5, -4.2);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.12, bevelEnabled: false });
  wingGeo.rotateX(Math.PI / 2);
  const wings = new THREE.Mesh(wingGeo, bodyMat);
  wings.position.set(0, 0, 1.2);
  wings.castShadow = true;
  group.add(wings);

  // Stabilizer
  const finGeo = new THREE.BufferGeometry();
  const finVerts = new Float32Array([
    0, 0, 0,
    0, 2.5, 2.0,
    0, 0, 2.4,
    0, 2.5, 2.0,
    0, 0, 2.4,
    0, 2.3, 2.4
  ]);
  finGeo.setAttribute('position', new THREE.BufferAttribute(finVerts, 3));
  finGeo.computeVertexNormals();
  const fin = new THREE.Mesh(finGeo, trimMat);
  fin.position.set(0, 0.5, 3.2);
  group.add(fin);
}

// 2. Cessna 172 High-Wing Propeller
function buildCessna(group) {
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xefefef, roughness: 0.5 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xba1313 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 0.1 });

  // Fuselage body
  const bodyGeo = new THREE.CylinderGeometry(0.8, 0.45, 9, 12);
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, whiteMat);
  group.add(body);

  // Cabin Windows
  const cabinGeo = new THREE.BoxGeometry(1.3, 0.9, 2.2);
  const cabin = new THREE.Mesh(cabinGeo, glassMat);
  cabin.position.set(0, 0.4, -0.6);
  group.add(cabin);

  // High Straight Wing
  const wingGeo = new THREE.BoxGeometry(11.5, 0.15, 1.8);
  const wing = new THREE.Mesh(wingGeo, whiteMat);
  wing.position.set(0, 1.1, -0.6);
  group.add(wing);

  // Wing Struts
  const strutGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.6);
  const strutL = new THREE.Mesh(strutGeo, redMat);
  strutL.position.set(-2.4, 0.3, -0.6);
  strutL.rotation.z = -0.6;
  group.add(strutL);

  const strutR = new THREE.Mesh(strutGeo, redMat);
  strutR.position.set(2.4, 0.3, -0.6);
  strutR.rotation.z = 0.6;
  group.add(strutR);

  // Tail Plane
  const hTailGeo = new THREE.BoxGeometry(3.6, 0.1, 0.9);
  const hTail = new THREE.Mesh(hTailGeo, redMat);
  hTail.position.set(0, 0.25, 4.0);
  group.add(hTail);

  const vTailGeo = new THREE.BoxGeometry(0.12, 1.6, 1.2);
  const vTail = new THREE.Mesh(vTailGeo, redMat);
  vTail.position.set(0, 0.95, 4.0);
  group.add(vTail);

  // Propeller
  const propGroup = new THREE.Group();
  const bladeGeo = new THREE.BoxGeometry(2.4, 0.14, 0.04);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  const spinnerGeo = new THREE.ConeGeometry(0.25, 0.6, 12);
  spinnerGeo.rotateX(-Math.PI / 2);
  const spinnerMat = new THREE.MeshStandardMaterial({ color: 0xcc2222 });
  const spinner = new THREE.Mesh(spinnerGeo, spinnerMat);

  propGroup.add(blade);
  propGroup.add(spinner);
  propGroup.position.set(0, 0, -4.6);
  group.add(propGroup);

  group.userData.animatedParts.push({ obj: propGroup, type: 'spin' });
}

// 3. Commercial Airliner (B737)
function buildAirliner(group) {
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.3 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x004080 });
  const engineMat = new THREE.MeshStandardMaterial({ color: 0x6c7a89, metalness: 0.6 });

  // Fuselage
  const fuseGeo = new THREE.CylinderGeometry(1.9, 1.4, 28, 20);
  fuseGeo.rotateX(Math.PI / 2);
  const fuselage = new THREE.Mesh(fuseGeo, whiteMat);
  group.add(fuselage);

  // Nose Cone
  const noseGeo = new THREE.SphereGeometry(1.89, 16, 16);
  noseGeo.scale(1, 1, 1.8);
  const nose = new THREE.Mesh(noseGeo, whiteMat);
  nose.position.set(0, 0, -14);
  group.add(nose);

  // Swept Wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 2);
  wingShape.lineTo(16, -10);
  wingShape.lineTo(15.5, -12);
  wingShape.lineTo(1, -6);
  wingShape.lineTo(-1, -6);
  wingShape.lineTo(-15.5, -12);
  wingShape.lineTo(-16, -10);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.35, bevelEnabled: false });
  wingGeo.rotateX(Math.PI / 2);
  const wing = new THREE.Mesh(wingGeo, whiteMat);
  wing.position.set(0, -0.6, 2);
  group.add(wing);

  // Twin Jet Engines under wings
  [-5.8, 5.8].forEach(x => {
    const engGeo = new THREE.CylinderGeometry(0.85, 0.8, 4.2, 16);
    engGeo.rotateX(Math.PI / 2);
    const eng = new THREE.Mesh(engGeo, engineMat);
    eng.position.set(x, -1.6, 0);
    group.add(eng);

    const fanGeo = new THREE.CylinderGeometry(0.7, 0.7, 0.2, 12);
    fanGeo.rotateX(Math.PI / 2);
    const fan = new THREE.Mesh(fanGeo, new THREE.MeshBasicMaterial({ color: 0x111111 }));
    fan.position.set(x, -1.6, -2.1);
    group.add(fan);
  });

  // Vertical Tail
  const tailGeo = new THREE.BoxGeometry(0.3, 5.2, 4.4);
  const tail = new THREE.Mesh(tailGeo, blueMat);
  tail.position.set(0, 3.4, 12);
  group.add(tail);

  // Horizontal Tail
  const hTailGeo = new THREE.BoxGeometry(9, 0.2, 2.4);
  const hTail = new THREE.Mesh(hTailGeo, blueMat);
  hTail.position.set(0, 1.2, 13);
  group.add(hTail);
}
