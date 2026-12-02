export function getElevation(x, z) {
  let h = Math.sin(x * 0.0003) * Math.cos(z * 0.0003) * 750;
  h += Math.sin(x * 0.0012 + 1.5) * Math.cos(z * 0.001 + 0.5) * 280;
  h += Math.sin(x * 0.0035) * Math.cos(z * 0.0035) * 60;

  // Level out runway area and airport campus
  const distRunway = Math.hypot(x, z * 0.1);
  const blend = Math.min(1.0, distRunway / 650);
  return h * blend;
}

export function createTerrain(scene) {
  const size = 60000;
  const segments = 200;
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, getElevation(x, z));
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0x2f5223,
    roughness: 0.95,
    metalness: 0.05,
    flatShading: true
  });

  const terrain = new THREE.Mesh(geo, mat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Runway Surface
  const rGeo = new THREE.PlaneGeometry(75, 2800);
  rGeo.rotateX(-Math.PI / 2);
  const rMat = new THREE.MeshStandardMaterial({ color: 0x1f1f1f, roughness: 0.8 });
  const runway = new THREE.Mesh(rGeo, rMat);
  runway.position.set(0, getElevation(0, 0) + 0.6, 0);
  runway.receiveShadow = true;
  scene.add(runway);

  // Runway Markings (Centerline dashes)
  for (let z = -1200; z <= 1200; z += 80) {
    const stripeGeo = new THREE.PlaneGeometry(2.4, 40);
    stripeGeo.rotateX(-Math.PI / 2);
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.set(0, getElevation(0, 0) + 0.7, z);
    scene.add(stripe);
  }

  // Taxiway
  const taxiGeo = new THREE.PlaneGeometry(35, 2800);
  taxiGeo.rotateX(-Math.PI / 2);
  const taxiMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b });
  const taxi = new THREE.Mesh(taxiGeo, taxiMat);
  taxi.position.set(110, getElevation(0, 0) + 0.55, 0);
  scene.add(taxi);

  // Airport Buildings & ATC Tower
  createAirportStructures(scene);
}

function createAirportStructures(scene) {
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a4055, roughness: 0.2 });

  // Main Terminal
  const terminalGeo = new THREE.BoxGeometry(70, 16, 260);
  const terminal = new THREE.Mesh(terminalGeo, concreteMat);
  terminal.position.set(220, 8, 0);
  terminal.castShadow = true;
  scene.add(terminal);

  // ATC Tower Base Shaft
  const towerShaftGeo = new THREE.CylinderGeometry(5, 7, 75, 16);
  const towerShaft = new THREE.Mesh(towerShaftGeo, concreteMat);
  towerShaft.position.set(190, 37.5, -280);
  towerShaft.castShadow = true;
  scene.add(towerShaft);

  // ATC Cab (Observation Deck)
  const cabGeo = new THREE.CylinderGeometry(9, 7, 10, 16);
  const cab = new THREE.Mesh(cabGeo, glassMat);
  cab.position.set(190, 78, -280);
  scene.add(cab);

  // Fire Station Hangar (ARFF Station)
  const stationGeo = new THREE.BoxGeometry(60, 12, 50);
  const stationMat = new THREE.MeshStandardMaterial({ color: 0x8b0000 });
  const station = new THREE.Mesh(stationGeo, stationMat);
  station.position.set(180, 6, 240);
  scene.add(station);
}
