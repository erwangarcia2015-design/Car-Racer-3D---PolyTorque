import * as THREE from 'three';
import type {
  BiomeTheme,
  CarBodyId,
  NitroFxKit,
  PaintFinish,
  PowerUpType,
  RimFinish,
  UnderglowKit,
} from './types';

export interface PlayerCarRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  shadowPlane: THREE.Mesh;
  underglowPlane: THREE.Mesh;
  underglowMat: THREE.MeshBasicMaterial;
  headlightBeamLeft: THREE.Mesh;
  headlightBeamRight: THREE.Mesh;
  wheels: THREE.Mesh[];
  wheelBaseY: number[];
  leftFlame: THREE.Mesh;
  rightFlame: THREE.Mesh;
  shieldMesh: THREE.Mesh;
  magnetRing: THREE.Mesh;
  accentStrips: THREE.MeshStandardMaterial;
  brakeLightMat: THREE.MeshStandardMaterial;
  headLightMat: THREE.MeshStandardMaterial;
  paintMat: THREE.MeshPhysicalMaterial;
  rimMat: THREE.MeshStandardMaterial;
  flameMat: THREE.MeshBasicMaterial;
}

const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 16);
wheelGeo.rotateZ(Math.PI / 2);
wheelGeo.userData.shared = true;
const wideWheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.38, 16);
wideWheelGeo.rotateZ(Math.PI / 2);
wideWheelGeo.userData.shared = true;
const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.3, 10);
rimGeo.rotateZ(Math.PI / 2);
rimGeo.userData.shared = true;
const wideRimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.4, 10);
wideRimGeo.rotateZ(Math.PI / 2);
wideRimGeo.userData.shared = true;

const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.88, metalness: 0.1 });
tireMat.userData.shared = true;
const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8d0db, roughness: 0.2, metalness: 0.92 });
rimMat.userData.shared = true;
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x0b1220,
  roughness: 0.06,
  metalness: 0.25,
  clearcoat: 1,
  clearcoatRoughness: 0.04,
});
glassMat.userData.shared = true;

function createWheel(
  x: number,
  y: number,
  z: number,
  wide = false,
  customRimMat?: THREE.MeshStandardMaterial,
): THREE.Mesh {
  const tire = new THREE.Mesh(wide ? wideWheelGeo : wheelGeo, tireMat);
  tire.position.set(x, y, z);
  tire.castShadow = true;
  const rim = new THREE.Mesh(wide ? wideRimGeo : rimGeo, customRimMat ?? rimMat);
  tire.add(rim);
  return tire;
}

export function createPlayerCar(
  bodyId: CarBodyId,
  paint: PaintFinish,
  glow: UnderglowKit,
  shadowTex: THREE.CanvasTexture,
  underglowTex: THREE.CanvasTexture,
  beamTex: THREE.CanvasTexture,
  accentHex: string,
  rim: RimFinish,
  flame: NitroFxKit,
): PlayerCarRig {
  const group = new THREE.Group();

  // Soft contact shadow directly under car
  const isWideBody =
    bodyId === 'titan' || bodyId === 'apex_zero' || bodyId === 'gt' || bodyId === 'zenith_proto';
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(
      bodyId === 'titan' ? 3.1 : isWideBody ? 2.9 : 2.7,
      bodyId === 'titan' ? 6.0 : bodyId === 'apex_zero' || bodyId === 'zenith_proto' ? 5.9 : 5.3,
    ),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.82 }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.028;
  group.add(shadowPlane);

  // Real glowing neon underglow pool beneath the chassis
  const underglowMat = new THREE.MeshBasicMaterial({
    map: underglowTex,
    color: new THREE.Color(glow.id === 'none' ? '#000000' : glow.hex),
    transparent: true,
    opacity: glow.id === 'none' ? 0 : 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const underglowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(bodyId === 'titan' ? 3.8 : isWideBody ? 3.65 : 3.4, bodyId === 'titan' ? 6.8 : bodyId === 'apex_zero' ? 6.5 : 6.1),
    underglowMat,
  );
  underglowPlane.rotation.x = -Math.PI / 2;
  underglowPlane.position.y = 0.04;
  underglowPlane.visible = glow.id !== 'none';
  group.add(underglowPlane);

  // Headlight beams projected forward onto the asphalt
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beamGeo = new THREE.PlaneGeometry(2.6, 18);
  beamGeo.rotateX(-Math.PI / 2);

  const headlightBeamLeft = new THREE.Mesh(beamGeo, beamMat);
  headlightBeamLeft.position.set(-0.72, 0.05, -11.2);
  group.add(headlightBeamLeft);

  const headlightBeamRight = new THREE.Mesh(beamGeo, beamMat);
  headlightBeamRight.position.set(0.72, 0.05, -11.2);
  group.add(headlightBeamRight);

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(paint.hex),
    roughness: paint.roughness,
    metalness: paint.metalness,
    clearcoat: paint.finishType === 'Matte' ? 0.18 : 1,
    clearcoatRoughness:
      paint.finishType === 'Matte'
        ? 0.6
        : paint.finishType === 'Chrome'
          ? 0.04
          : Math.min(0.28, paint.roughness * 0.52),
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x151821, roughness: 0.55, metalness: 0.45 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd9e2ec, roughness: 0.14, metalness: 0.96 });
  const accentStrips = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.7,
    roughness: 0.25,
    metalness: 0.2,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0xff2a3c,
    emissive: 0xff2a3c,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdff6ff,
    emissiveIntensity: 2.2,
    roughness: 0.12,
  });
  const playerRimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(rim.hex),
    roughness: rim.roughness,
    metalness: rim.metalness,
  });

  const wheels: THREE.Mesh[] = [];
  let flameZ = 2.22;
  let flameX = 0.42;
  let flameY = 0.38;

  if (bodyId === 'muscle') {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.56, 4.48), paintMat);
    lower.position.set(0, 0.62, 0);
    lower.castShadow = true;
    bodyGroup.add(lower);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 1.7), paintMat);
    hood.position.set(0, 0.92, -1.25);
    bodyGroup.add(hood);

    const blower = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.32, 0.68), chromeMat);
    blower.position.set(0, 1.1, -1.18);
    bodyGroup.add(blower);
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.12), accentStrips);
    intake.position.set(0, 1.16, -1.52);
    bodyGroup.add(intake);

    for (const sx of [-0.26, 0.26]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 4.3), accentStrips);
      s.position.set(sx, 0.92, 0);
      bodyGroup.add(s);
    }

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.54, 1.75), glassMat);
    cabin.position.set(0, 1.14, 0.3);
    cabin.castShadow = true;
    bodyGroup.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.09, 1.25), paintMat);
    roof.position.set(0, 1.42, 0.32);
    bodyGroup.add(roof);

    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.18, 0.22), trimMat);
    spoiler.position.set(0, 1.0, 2.15);
    spoiler.rotation.x = -0.3;
    bodyGroup.add(spoiler);

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.16, 0.08), brakeLightMat);
    tailBar.position.set(0, 0.68, 2.25);
    bodyGroup.add(tailBar);

    for (const side of [-0.74, 0.74]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), headLightMat);
      hl.position.set(side, 0.65, -2.25);
      bodyGroup.add(hl);
    }

    wheels.push(
      createWheel(-1.05, 0.4, -1.35, true),
      createWheel(1.05, 0.4, -1.35, true),
      createWheel(-1.08, 0.4, 1.35, true),
      createWheel(1.08, 0.4, 1.35, true),
    );
    flameZ = 2.28;
    flameX = 0.55;
    flameY = 0.4;
  } else if (bodyId === 'formula') {
    const tub = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 4.15), paintMat);
    tub.position.set(0, 0.48, 0.05);
    tub.castShadow = true;
    bodyGroup.add(tub);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 1.35), paintMat);
    nose.position.set(0, 0.38, -2.1);
    nose.rotation.x = 0.12;
    bodyGroup.add(nose);

    const frontWing = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.08, 0.55), trimMat);
    frontWing.position.set(0, 0.22, -2.55);
    bodyGroup.add(frontWing);
    const wingTip = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.05, 0.14), accentStrips);
    wingTip.position.set(0, 0.26, -2.75);
    bodyGroup.add(wingTip);

    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 1.85), paintMat);
      pod.position.set(side * 0.68, 0.44, 0.25);
      bodyGroup.add(pod);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 1.7), accentStrips);
      stripe.position.set(side * 0.94, 0.48, 0.25);
      bodyGroup.add(stripe);
    }

    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 1.15), glassMat);
    cockpit.position.set(0, 0.72, 0.05);
    bodyGroup.add(cockpit);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), accentStrips);
    helmet.position.set(0, 0.9, 0.12);
    bodyGroup.add(helmet);

    const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, 0.95), paintMat);
    airbox.position.set(0, 0.88, 0.95);
    bodyGroup.add(airbox);

    for (const side of [-0.45, 0.45]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.28), trimMat);
      strut.position.set(side, 0.8, 1.95);
      bodyGroup.add(strut);
    }
    const rearWing = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.1, 0.56), trimMat);
    rearWing.position.set(0, 1.12, 2.02);
    bodyGroup.add(rearWing);

    const rainLight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.08), brakeLightMat);
    rainLight.position.set(0, 0.48, 2.15);
    bodyGroup.add(rainLight);

    wheels.push(
      createWheel(-1.12, 0.36, -1.52),
      createWheel(1.12, 0.36, -1.52),
      createWheel(-1.16, 0.4, 1.38, true),
      createWheel(1.16, 0.4, 1.38, true),
    );
    flameZ = 2.18;
    flameX = 0.24;
    flameY = 0.42;
  } else if (bodyId === 'titan') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.72, 4.95), paintMat);
    chassis.position.set(0, 0.78, 0);
    chassis.castShadow = true;
    bodyGroup.add(chassis);

    const bullBar = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.48, 0.28), chromeMat);
    bullBar.position.set(0, 0.66, -2.54);
    bodyGroup.add(bullBar);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.88, 2.15), glassMat);
    cab.position.set(0, 1.5, -0.35);
    cab.castShadow = true;
    bodyGroup.add(cab);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.12, 1.85), paintMat);
    roof.position.set(0, 1.98, -0.32);
    bodyGroup.add(roof);

    const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 0.22), accentStrips);
    lightBar.position.set(0, 2.08, -1.05);
    bodyGroup.add(lightBar);

    for (const side of [-0.98, 0.98]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 1.8), trimMat);
      rail.position.set(side, 1.34, 1.52);
      bodyGroup.add(rail);
    }

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.18, 0.1), brakeLightMat);
    tailBar.position.set(0, 0.88, 2.48);
    bodyGroup.add(tailBar);

    for (const side of [-0.78, 0.78]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.1), headLightMat);
      hl.position.set(side, 0.84, -2.48);
      bodyGroup.add(hl);
    }

    wheels.push(
      createWheel(-1.14, 0.4, -1.55, true),
      createWheel(1.14, 0.4, -1.55, true),
      createWheel(-1.14, 0.4, 1.55, true),
      createWheel(1.14, 0.4, 1.55, true),
    );
    flameZ = 2.52;
    flameX = 0.62;
    flameY = 0.56;
  } else if (bodyId === 'hyperion') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.4, 4.72), paintMat);
    hull.position.set(0, 0.5, 0);
    hull.castShadow = true;
    bodyGroup.add(hull);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.85), trimMat);
    splitter.position.set(0, 0.24, -2.22);
    bodyGroup.add(splitter);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.48, 2.35), glassMat);
    canopy.position.set(0, 0.92, -0.05);
    canopy.castShadow = true;
    bodyGroup.add(canopy);

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 3.8), accentStrips);
    spine.position.set(0, 0.95, 0.45);
    bodyGroup.add(spine);

    for (const side of [-0.88, 0.88]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 1.45), paintMat);
      fin.position.set(side, 0.96, 1.62);
      bodyGroup.add(fin);

      const finEdge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.42), accentStrips);
      finEdge.position.set(side, 1.32, 1.62);
      bodyGroup.add(finEdge);

      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 3.4), trimMat);
      pod.position.set(Math.sign(side) * 1.12, 0.34, 0.05);
      bodyGroup.add(pod);
    }

    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.08, 0.46), trimMat);
    wing.position.set(0, 1.26, 2.12);
    bodyGroup.add(wing);

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.1, 0.08), brakeLightMat);
    tailBar.position.set(0, 0.56, 2.38);
    bodyGroup.add(tailBar);

    for (const side of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.08), headLightMat);
      hl.position.set(side, 0.52, -2.38);
      bodyGroup.add(hl);
    }

    wheels.push(
      createWheel(-1.05, 0.4, -1.45, true),
      createWheel(1.05, 0.4, -1.45, true),
      createWheel(-1.08, 0.4, 1.45, true),
      createWheel(1.08, 0.4, 1.45, true),
    );
    flameZ = 2.4;
    flameX = 0.46;
    flameY = 0.4;
  } else if (bodyId === 'hatch') {
    // Kuro Hatch: boxy widebody rally hatchback with roof scoop and upper hatch wing
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.58, 3.85), paintMat);
    lower.position.set(0, 0.62, 0);
    lower.castShadow = true;
    bodyGroup.add(lower);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.62, 2.38), glassMat);
    upper.position.set(0, 1.2, 0.36);
    upper.castShadow = true;
    bodyGroup.add(upper);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.1, 2.28), paintMat);
    roof.position.set(0, 1.54, 0.36);
    bodyGroup.add(roof);

    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.54), trimMat);
    scoop.position.set(0, 1.66, -0.18);
    bodyGroup.add(scoop);

    const hatchWing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.1, 0.38), accentStrips);
    hatchWing.position.set(0, 1.6, 1.56);
    hatchWing.rotation.x = 0.14;
    bodyGroup.add(hatchWing);

    for (const side of [-1.02, 1.02]) {
      const flareF = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.96), trimMat);
      flareF.position.set(side, 0.54, -1.12);
      const flareR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.96), trimMat);
      flareR.position.set(side, 0.54, 1.12);
      bodyGroup.add(flareF, flareR);
    }

    // Rally quad fog lamps
    for (const side of [-0.52, -0.22, 0.22, 0.52]) {
      const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 10), headLightMat);
      fog.rotation.x = Math.PI / 2;
      fog.position.set(side, 0.52, -1.96);
      bodyGroup.add(fog);
    }

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 0.08), brakeLightMat);
    tailBar.position.set(0, 0.78, 1.94);
    bodyGroup.add(tailBar);

    wheels.push(
      createWheel(-1.02, 0.36, -1.12),
      createWheel(1.02, 0.36, -1.12),
      createWheel(-1.02, 0.36, 1.12),
      createWheel(1.02, 0.36, 1.12),
    );
    flameZ = 1.98;
    flameX = 0.42;
    flameY = 0.36;
  } else if (bodyId === 'drift') {
    // Ronin Drift: low JDM widebody with vented hood, side skirts & giant swan-neck GT wing
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.44, 4.46), paintMat);
    lower.position.set(0, 0.52, 0);
    lower.castShadow = true;
    bodyGroup.add(lower);

    const lip = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 0.68), trimMat);
    lip.position.set(0, 0.24, -2.14);
    bodyGroup.add(lip);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 1.56), paintMat);
    hood.position.set(0, 0.76, -1.24);
    hood.rotation.x = 0.08;
    bodyGroup.add(hood);

    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.44), trimMat);
    vent.position.set(0, 0.85, -1.15);
    bodyGroup.add(vent);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.46, 1.85), glassMat);
    cabin.position.set(0, 0.96, 0.24);
    cabin.castShadow = true;
    bodyGroup.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 1.18), trimMat);
    roof.position.set(0, 1.21, 0.26);
    bodyGroup.add(roof);

    for (const side of [-1, 1]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 3.1), trimMat);
      skirt.position.set(side * 1.06, 0.28, 0);
      const neon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 3.0), accentStrips);
      neon.position.set(side * 1.14, 0.28, 0);
      bodyGroup.add(skirt, neon);

      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.18), trimMat);
      strut.position.set(side * 0.62, 1.08, 2.02);
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.68), accentStrips);
      endplate.position.set(side * 1.16, 1.38, 2.08);
      bodyGroup.add(strut, endplate);
    }

    const gtWing = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.08, 0.56), trimMat);
    gtWing.position.set(0, 1.42, 2.08);
    gtWing.rotation.x = 0.08;
    bodyGroup.add(gtWing);

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.08), brakeLightMat);
    tailBar.position.set(0, 0.6, 2.25);
    bodyGroup.add(tailBar);

    for (const side of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.08), headLightMat);
      hl.position.set(side, 0.56, -2.25);
      bodyGroup.add(hl);
    }

    wheels.push(
      createWheel(-1.04, 0.36, -1.36, true),
      createWheel(1.04, 0.36, -1.36, true),
      createWheel(-1.06, 0.36, 1.36, true),
      createWheel(1.06, 0.36, 1.36, true),
    );
    flameZ = 2.3;
    flameX = 0.52;
    flameY = 0.36;
  } else if (bodyId === 'interceptor') {
    // Aegis Interceptor: armored pursuit sedan with bullbar & dual-tone roof lightbar
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.58, 4.72), paintMat);
    chassis.position.set(0, 0.64, 0);
    chassis.castShadow = true;
    bodyGroup.add(chassis);

    const pushBar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.44, 0.24), trimMat);
    pushBar.position.set(0, 0.58, -2.44);
    bodyGroup.add(pushBar);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.58, 2.24), glassMat);
    cabin.position.set(0, 1.2, 0.16);
    cabin.castShadow = true;
    bodyGroup.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.1, 1.84), paintMat);
    roof.position.set(0, 1.52, 0.16);
    bodyGroup.add(roof);

    // Dual-color pursuit lightbar
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.28), trimMat);
    barBase.position.set(0, 1.6, 0.05);
    const barLeft = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.14, 0.22),
      new THREE.MeshBasicMaterial({ color: 0xff2a4b }),
    );
    barLeft.position.set(-0.34, 1.66, 0.05);
    const barRight = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.14, 0.22),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    barRight.position.set(0.34, 1.66, 0.05);
    bodyGroup.add(barBase, barLeft, barRight);

    // Twin whip antennas
    for (const side of [-0.62, 0.62]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.9, 6), chromeMat);
      ant.position.set(side, 1.32, 2.02);
      bodyGroup.add(ant);
    }

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.08), brakeLightMat);
    tailBar.position.set(0, 0.72, 2.38);
    bodyGroup.add(tailBar);

    for (const side of [-0.74, 0.74]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), headLightMat);
      hl.position.set(side, 0.68, -2.38);
      bodyGroup.add(hl);
    }

    wheels.push(
      createWheel(-1.02, 0.4, -1.46, true),
      createWheel(1.02, 0.4, -1.46, true),
      createWheel(-1.02, 0.4, 1.46, true),
      createWheel(1.02, 0.4, 1.46, true),
    );
    flameZ = 2.4;
    flameX = 0.5;
    flameY = 0.42;
  } else if (bodyId === 'gt') {
    // Valkyrie LM: Le Mans endurance prototype with sculpted pods & long dorsal shark fin
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.34, 4.86), paintMat);
    deck.position.set(0, 0.44, 0);
    deck.castShadow = true;
    bodyGroup.add(deck);

    const noseSplitter = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 0.96), trimMat);
    noseSplitter.position.set(0, 0.22, -2.26);
    bodyGroup.add(noseSplitter);

    for (const side of [-0.82, 0.82]) {
      const fender = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 1.72), paintMat);
      fender.position.set(side, 0.58, -1.35);
      const rearArch = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 1.65), paintMat);
      rearArch.position.set(side, 0.6, 1.25);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 4.4), accentStrips);
      strip.position.set(Math.sign(side) * 1.14, 0.36, 0);
      bodyGroup.add(fender, rearArch, strip);
    }

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.52, 2.02), glassMat);
    canopy.position.set(0, 0.84, -0.18);
    canopy.castShadow = true;
    bodyGroup.add(canopy);

    // Signature Le Mans shark fin
    const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 2.1), paintMat);
    sharkFin.position.set(0, 1.0, 1.38);
    const finGlow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 2.1), accentStrips);
    finGlow.position.set(0, 1.32, 1.38);
    bodyGroup.add(sharkFin, finGlow);

    const rearWing = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.52), trimMat);
    rearWing.position.set(0, 1.18, 2.28);
    bodyGroup.add(rearWing);

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.08), brakeLightMat);
    tailBar.position.set(0, 0.52, 2.45);
    bodyGroup.add(tailBar);

    for (const side of [-0.82, 0.82]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.1), headLightMat);
      hl.position.set(side, 0.62, -2.22);
      bodyGroup.add(hl);
    }

    wheels.push(
      createWheel(-1.08, 0.4, -1.48, true),
      createWheel(1.08, 0.4, -1.48, true),
      createWheel(-1.1, 0.4, 1.48, true),
      createWheel(1.1, 0.4, 1.48, true),
    );
    flameZ = 2.48;
    flameX = 0.4;
    flameY = 0.36;
  } else if (bodyId === 'apex_zero') {
    // Solaris Zero: futuristic jet-wing wedge concept with triple fins & dual glowing turbine rings
    const wedge = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.36, 5.18), paintMat);
    wedge.position.set(0, 0.46, 0);
    wedge.castShadow = true;
    bodyGroup.add(wedge);

    const bladeL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 1.45), trimMat);
    bladeL.position.set(-0.96, 0.24, -2.32);
    const bladeR = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 1.45), trimMat);
    bladeR.position.set(0.96, 0.24, -2.32);
    bodyGroup.add(bladeL, bladeR);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.44, 2.6), glassMat);
    canopy.position.set(0, 0.82, -0.2);
    canopy.castShadow = true;
    bodyGroup.add(canopy);

    const halo = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.06, 2.68), accentStrips);
    halo.position.set(0, 1.04, -0.2);
    bodyGroup.add(halo);

    // Triple vertical aero tail fins
    for (const fx of [-1.04, 0, 1.04]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.88, 1.7), fx === 0 ? accentStrips : paintMat);
      fin.position.set(fx, 1.02, 1.65);
      bodyGroup.add(fin);
    }

    // Twin glowing rear jet turbine rings
    const turbineGeo = new THREE.TorusGeometry(0.32, 0.08, 10, 20);
    for (const side of [-0.52, 0.52]) {
      const ring = new THREE.Mesh(turbineGeo, accentStrips);
      ring.position.set(side, 0.48, 2.62);
      bodyGroup.add(ring);
    }

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.1, 0.08), brakeLightMat);
    tailBar.position.set(0, 0.66, 2.6);
    bodyGroup.add(tailBar);

    for (const side of [-0.78, 0.78]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.08), headLightMat);
      hl.position.set(side, 0.48, -2.6);
      bodyGroup.add(hl);
    }

    wheels.push(
      createWheel(-1.12, 0.4, -1.6, true),
      createWheel(1.12, 0.4, -1.6, true),
      createWheel(-1.14, 0.4, 1.6, true),
      createWheel(1.14, 0.4, 1.6, true),
    );
    flameZ = 2.66;
    flameX = 0.52;
    flameY = 0.48;
  } else if (bodyId === 'nova_ev') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.44, 4.42), paintMat);
    body.position.set(0, 0.52, 0);
    body.castShadow = true;
    bodyGroup.add(body);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.24, 1.35), paintMat);
    nose.position.set(0, 0.64, -1.45);
    nose.rotation.x = 0.16;
    bodyGroup.add(nose);

    const glassCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.46, 2.35), glassMat);
    glassCanopy.position.set(0, 0.96, 0.1);
    glassCanopy.castShadow = true;
    bodyGroup.add(glassCanopy);

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.07, 1.45), paintMat);
    roofCap.position.set(0, 1.2, 0.16);
    bodyGroup.add(roofCap);

    // Full-width EV front & rear LED lightbars
    const frontBar = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.07, 0.08), headLightMat);
    frontBar.position.set(0, 0.58, -2.23);
    bodyGroup.add(frontBar);
    const rearBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 0.08), brakeLightMat);
    rearBar.position.set(0, 0.66, 2.23);
    bodyGroup.add(rearBar);

    for (const side of [-1, 1]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 3.2), trimMat);
      skirt.position.set(side * 1.01, 0.3, 0);
      bodyGroup.add(skirt);
      const aeroLine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 2.9), accentStrips);
      aeroLine.position.set(side * 1.06, 0.42, 0);
      bodyGroup.add(aeroLine);
    }

    const ducktail = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 0.28), trimMat);
    ducktail.position.set(0, 0.88, 2.08);
    ducktail.rotation.x = -0.35;
    bodyGroup.add(ducktail);

    wheels.push(
      createWheel(-1.02, 0.36, -1.38),
      createWheel(1.02, 0.36, -1.38),
      createWheel(-1.04, 0.36, 1.38),
      createWheel(1.04, 0.36, 1.38),
    );
    flameZ = 2.28;
    flameX = 0.48;
    flameY = 0.36;
  } else if (bodyId === 'zenith_proto') {
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.36, 5.15), paintMat);
    core.position.set(0, 0.46, 0.05);
    core.castShadow = true;
    bodyGroup.add(core);

    const spearNose = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 1.75), paintMat);
    spearNose.position.set(0, 0.36, -2.05);
    spearNose.rotation.x = 0.11;
    bodyGroup.add(spearNose);

    const frontBlade = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.07, 0.54), trimMat);
    frontBlade.position.set(0, 0.22, -2.62);
    bodyGroup.add(frontBlade);
    const frontAccent = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.04, 0.1), accentStrips);
    frontAccent.position.set(0, 0.25, -2.86);
    bodyGroup.add(frontAccent);

    // Sweeping delta side pods + glowing vertical blade fins
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 3.05), paintMat);
      pod.position.set(side * 1.0, 0.46, 0.55);
      pod.castShadow = true;
      bodyGroup.add(pod);

      const podEdge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 2.95), accentStrips);
      podEdge.position.set(side * 1.29, 0.48, 0.55);
      bodyGroup.add(podEdge);

      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 1.55), trimMat);
      fin.position.set(side * 1.18, 0.88, 1.8);
      fin.rotation.x = -0.18;
      bodyGroup.add(fin);

      const finGlow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.12), accentStrips);
      finGlow.position.set(side * 1.18, 0.92, 2.52);
      bodyGroup.add(finGlow);
    }

    const bubble = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.42, 2.15), glassMat);
    bubble.position.set(0, 0.82, -0.08);
    bubble.castShadow = true;
    bodyGroup.add(bubble);

    // Central dorsal aero spine
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.54, 2.05), paintMat);
    spine.position.set(0, 0.94, 1.5);
    bodyGroup.add(spine);
    const spineGlow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 1.95), accentStrips);
    spineGlow.position.set(0, 1.21, 1.5);
    bodyGroup.add(spineGlow);

    const highWing = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.09, 0.56), trimMat);
    highWing.position.set(0, 1.28, 2.38);
    highWing.rotation.x = 0.08;
    highWing.castShadow = true;
    bodyGroup.add(highWing);

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.11, 0.08), brakeLightMat);
    tailBar.position.set(0, 0.64, 2.66);
    bodyGroup.add(tailBar);

    for (const side of [-0.68, 0.68]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.08), headLightMat);
      hl.position.set(side, 0.44, -2.72);
      bodyGroup.add(hl);
    }

    wheels.push(
      createWheel(-1.16, 0.4, -1.68, true),
      createWheel(1.16, 0.4, -1.68, true),
      createWheel(-1.2, 0.4, 1.66, true),
      createWheel(1.2, 0.4, 1.66, true),
    );
    flameZ = 2.72;
    flameX = 0.48;
    flameY = 0.46;
  } else {
    const lowerChassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.48, 4.35), paintMat);
    lowerChassis.position.set(0, 0.56, 0);
    lowerChassis.castShadow = true;
    lowerChassis.receiveShadow = true;
    bodyGroup.add(lowerChassis);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.1, 0.72), trimMat);
    splitter.position.set(0, 0.28, -2.02);
    bodyGroup.add(splitter);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.22, 1.45), paintMat);
    hood.position.set(0, 0.78, -1.18);
    hood.rotation.x = 0.09;
    bodyGroup.add(hood);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 3.85), accentStrips);
    stripe.position.set(0, 0.89, -0.05);
    bodyGroup.add(stripe);

    for (const side of [-1, 1]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 3.0), trimMat);
      skirt.position.set(side * 0.99, 0.34, 0.05);
      bodyGroup.add(skirt);

      const glowEdge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 2.8), accentStrips);
      glowEdge.position.set(side * 1.05, 0.32, 0.05);
      bodyGroup.add(glowEdge);
    }

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.52, 1.95), glassMat);
    cabin.position.set(0, 1.02, 0.18);
    cabin.castShadow = true;
    bodyGroup.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 1.25), paintMat);
    roof.position.set(0, 1.29, 0.22);
    bodyGroup.add(roof);

    for (const side of [-0.62, 0.62]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.24), trimMat);
      strut.position.set(side, 0.98, 1.88);
      bodyGroup.add(strut);
    }
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.08, 0.44), trimMat);
    wing.position.set(0, 1.2, 1.94);
    wing.rotation.x = 0.08;
    wing.castShadow = true;
    bodyGroup.add(wing);

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 0.08), brakeLightMat);
    tailBar.position.set(0, 0.66, 2.18);
    bodyGroup.add(tailBar);

    for (const side of [-0.68, 0.68]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.08), headLightMat);
      hl.position.set(side, 0.6, -2.18);
      bodyGroup.add(hl);
    }

    wheels.push(
      createWheel(-0.98, 0.36, -1.32),
      createWheel(0.98, 0.36, -1.32),
      createWheel(-0.98, 0.36, 1.32),
      createWheel(0.98, 0.36, 1.32),
    );
  }

  const wheelBaseY = wheels.map((w) => w.position.y);
  // Swap player wheel rim meshes onto the customizable per-car playerRimMat (leave traffic shared)
  wheels.forEach((w) => {
    w.children.forEach((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = playerRimMat;
      }
    });
    group.add(w);
  });

  const flameGeo = new THREE.ConeGeometry(0.16, 1.65, 10);
  flameGeo.rotateX(Math.PI / 2);
  flameGeo.translate(0, 0, 0.72);
  const flameMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(flame.hex),
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const leftFlame = new THREE.Mesh(flameGeo, flameMat);
  leftFlame.position.set(-flameX, flameY, flameZ);
  leftFlame.visible = false;
  bodyGroup.add(leftFlame);

  const rightFlame = new THREE.Mesh(flameGeo, flameMat);
  rightFlame.position.set(flameX, flameY, flameZ);
  rightFlame.visible = false;
  bodyGroup.add(rightFlame);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.75, 22, 14),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      wireframe: true,
      depthWrite: false,
    }),
  );
  shieldMesh.position.set(0, 0.9, 0);
  shieldMesh.scale.set(0.68, 0.56, 1.1);
  shieldMesh.visible = false;
  group.add(shieldMesh);

  const magnetRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.0, 0.06, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  magnetRing.rotation.x = Math.PI / 2;
  magnetRing.position.y = 0.25;
  magnetRing.visible = false;
  group.add(magnetRing);

  return {
    group,
    bodyGroup,
    shadowPlane,
    underglowPlane,
    underglowMat,
    headlightBeamLeft,
    headlightBeamRight,
    wheels,
    wheelBaseY,
    leftFlame,
    rightFlame,
    shieldMesh,
    magnetRing,
    accentStrips,
    brakeLightMat,
    headLightMat,
    paintMat,
    rimMat: playerRimMat,
    flameMat,
  };
}

export function createOverheadGantry(accentHex: string, laneHex: string): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1d2433, roughness: 0.42, metalness: 0.82 });
  const glowAccent = new THREE.MeshBasicMaterial({ color: new THREE.Color(accentHex) });
  const glowLane = new THREE.MeshBasicMaterial({ color: new THREE.Color(laneHex) });

  // Twin side pillars
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.8, 0.55), steelMat);
    pillar.position.set(side * 7.6, 4.4, 0);
    g.add(pillar);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 7.6, 0.6), glowAccent);
    strip.position.set(side * 7.32, 4.2, 0);
    g.add(strip);
  }

  // Crossbar truss
  const beam = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.85, 0.72), steelMat);
  beam.position.set(0, 8.6, 0);
  g.add(beam);

  const edgeBar = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.14, 0.8), glowLane);
  edgeBar.position.set(0, 8.15, 0);
  g.add(edgeBar);

  // Overhead glowing lane chevron lights
  for (const lx of [-3.45, 0, 3.45]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.36, 0.12), glowAccent);
    panel.position.set(lx, 8.6, 0.4);
    g.add(panel);
  }

  return g;
}

export function createMountainRing(groundHex: string, horizonHex: string): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(groundHex).lerp(new THREE.Color(horizonHex), 0.38),
    roughness: 0.96,
    metalness: 0.04,
    flatShading: true,
    fog: true,
  });

  // Dramatic left & right layered mountain silhouettes along the distant horizon
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const dist = 165 + (i % 3) * 18;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist - 40;
    // Keep straight ahead center slightly open so the sun shines cleanly
    if (Math.abs(x) < 38 && z < -100) continue;

    const h = 24 + ((i * 19) % 36);
    const r = 24 + ((i * 13) % 20);
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), mat);
    peak.position.set(x, h * 0.42, z);
    peak.rotation.y = i * 1.3;
    g.add(peak);
  }
  return g;
}

export function createRivalGate(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.92 });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.2, 0.32), goldMat);
    post.position.set(side * 6.5, 3.1, 0);
    g.add(post);
  }

  const arch = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.42, 0.32), goldMat);
  arch.position.set(0, 6.1, 0);
  g.add(arch);

  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 5.8), beamMat);
  curtain.position.set(0, 2.9, 0);
  g.add(curtain);

  return g;
}

export function createBoostPad(accentHex: string): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.06, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x101828, roughness: 0.4, metalness: 0.7 }),
  );
  base.position.y = 0.03;
  g.add(base);

  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(accentHex) });
  for (let i = -1; i <= 1; i++) {
    const left = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.04, 0.28), glowMat);
    left.position.set(-0.36, 0.08, i * 1.4);
    left.rotation.y = 0.55;
    const right = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.04, 0.28), glowMat);
    right.position.set(0.36, 0.08, i * 1.4);
    right.rotation.y = -0.55;
    g.add(left, right);
  }
  return g;
}

export function createJumpRamp(accentHex: string): THREE.Group {
  const g = new THREE.Group();
  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(5.6, 0);
  rampShape.lineTo(5.6, 1.35);
  rampShape.closePath();

  const geo = new THREE.ExtrudeGeometry(rampShape, { depth: 2.3, bevelEnabled: false });
  geo.rotateY(Math.PI / 2);
  geo.translate(-1.15, 0, 2.8);

  const rampMat = new THREE.MeshStandardMaterial({ color: 0x2a3346, roughness: 0.55, metalness: 0.55 });
  const ramp = new THREE.Mesh(geo, rampMat);
  ramp.castShadow = true;
  ramp.receiveShadow = true;
  g.add(ramp);

  const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(accentHex) });
  for (const side of [-1.14, 1.14]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 5.75), stripMat);
    strip.position.set(side, 0.72, 0);
    strip.rotation.x = 0.236;
    g.add(strip);
  }

  return g;
}

export function createTrafficCar(colorHex: number, shadowTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 4.9),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.72 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  g.add(shadow);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.26,
    metalness: 0.58,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.62, 4.15), bodyMat);
  base.position.y = 0.62;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 2.1), glassMat);
  cabin.position.set(0, 1.15, 0.12);
  cabin.castShadow = true;
  g.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.65), bodyMat);
  roof.position.set(0, 1.44, 0.14);
  g.add(roof);

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2222,
    emissiveIntensity: 2.0,
  });
  const signalLeftMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
  const signalRightMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });

  for (const side of [-0.66, 0.66]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.08), tailMat);
    tl.position.set(side, 0.72, 2.08);
    g.add(tl);
  }

  const leftSig = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.1), signalLeftMat);
  leftSig.position.set(-0.92, 0.72, 2.08);
  leftSig.name = 'sigLeft';
  leftSig.visible = false;
  g.add(leftSig);

  const rightSig = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.1), signalRightMat);
  rightSig.position.set(0.92, 0.72, 2.08);
  rightSig.name = 'sigRight';
  rightSig.visible = false;
  g.add(rightSig);

  g.add(createWheel(-0.92, 0.36, -1.25));
  g.add(createWheel(0.92, 0.36, -1.25));
  g.add(createWheel(-0.92, 0.36, 1.25));
  g.add(createWheel(0.92, 0.36, 1.25));

  return g;
}

export function createTruck(colorHex: number, shadowTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 6.9),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.76 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  g.add(shadow);

  const cargoMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.48, metalness: 0.28 });
  const cabMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.32, metalness: 0.55 });

  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.35, 4.65), cargoMat);
  cargo.position.set(0, 1.65, 0.72);
  cargo.castShadow = true;
  cargo.receiveShadow = true;
  g.add(cargo);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x222732, roughness: 0.6, metalness: 0.5 });
  const backFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.2, 0.1), frameMat);
  backFrame.position.set(0, 2.75, 3.04);
  g.add(backFrame);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.55, 1.55), cabMat);
  cab.position.set(0, 1.25, -2.35);
  cab.castShadow = true;
  g.add(cab);

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff2a3c,
    emissive: 0xff2a3c,
    emissiveIntensity: 2.0,
  });
  for (const side of [-0.88, 0.88]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), tailMat);
    tl.position.set(side, 0.72, 3.06);
    g.add(tl);
  }
  const topMarker = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.08), tailMat);
  topMarker.position.set(0, 2.66, 3.06);
  g.add(topMarker);

  g.add(createWheel(-1.05, 0.36, -2.15));
  g.add(createWheel(1.05, 0.36, -2.15));
  g.add(createWheel(-1.05, 0.36, 1.75));
  g.add(createWheel(1.05, 0.36, 1.75));

  return g;
}

export function createBarrier(hazardTex: THREE.CanvasTexture, accentHex: string): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x3b404c, roughness: 0.88, metalness: 0.08 });
  const stripeMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.48, metalness: 0.25 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 2.4,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.65, 0.72), baseMat);
  base.position.y = 0.325;
  base.castShadow = true;
  g.add(base);

  const board = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.56, 0.24), stripeMat);
  board.position.y = 1.02;
  board.castShadow = true;
  g.add(board);

  for (const side of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.14), baseMat);
    post.position.set(side, 0.92, 0);
    g.add(post);

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), beaconMat);
    beacon.position.set(side, 1.44, 0);
    g.add(beacon);
  }

  return g;
}

export function createCargoDrone(accentHex: string, shadowTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 2.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  g.add(shadow);

  const hull = new THREE.Group();
  hull.name = 'droneHull';
  hull.position.y = 1.25;
  g.add(hull);

  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2432, roughness: 0.42, metalness: 0.72 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 2.2,
  });

  const core = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.55, 1.45), darkMat);
  core.castShadow = true;
  hull.add(core);

  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.12), glowMat);
  eye.position.set(0, 0.02, 0.74);
  hull.add(eye);

  const rotorGeo = new THREE.TorusGeometry(0.42, 0.055, 8, 18);
  rotorGeo.rotateX(Math.PI / 2);
  for (const [rx, rz] of [
    [-0.92, -0.82],
    [0.92, -0.82],
    [-0.92, 0.82],
    [0.92, 0.82],
  ] as const) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.14), darkMat);
    arm.position.set(rx * 0.72, 0.22, rz * 0.72);
    hull.add(arm);

    const ring = new THREE.Mesh(rotorGeo, glowMat);
    ring.position.set(rx, 0.28, rz);
    hull.add(ring);
  }

  return g;
}

export function createCoinMesh(): THREE.Group {
  const g = new THREE.Group();
  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xffc83b,
    emissive: 0xffa000,
    emissiveIntensity: 0.7,
    roughness: 0.2,
    metalness: 0.92,
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.11, 10, 20), coinMat);
  g.add(rim);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 16), coinMat);
  disc.rotation.x = Math.PI / 2;
  g.add(disc);
  return g;
}

export function createPowerUpMesh(type: PowerUpType): THREE.Group {
  const g = new THREE.Group();
  const color = type === 'shield' ? 0x38bdf8 : type === 'magnet' ? 0xf43f5e : 0xa78bfa;
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.6,
    roughness: 0.16,
    metalness: 0.72,
  });

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.07, 8, 24),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 }),
  );
  g.add(ring);

  if (type === 'shield') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), mat);
    g.add(core);
  } else if (type === 'magnet') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.12, 8, 16, Math.PI * 1.15), mat);
    arc.rotation.z = -Math.PI * 0.07;
    g.add(arc);
  } else {
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 6), mat);
    top.rotation.x = Math.PI;
    top.position.y = 0.2;
    const bot = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 6), mat);
    bot.position.y = -0.2;
    g.add(top, bot);
  }

  return g;
}

export function createSceneryProp(theme: BiomeTheme, seed: number): THREE.Group {
  const g = new THREE.Group();
  const accent = new THREE.Color(theme.accentColor);
  const lane = new THREE.Color(theme.laneLineColor);
  const ground = new THREE.Color(theme.groundColor);

  const scaleVar = 0.75 + (seed % 100) / 140;

  if (theme.sceneryStyle === 'city' || theme.sceneryStyle === 'industrial') {
    const h = (9 + (seed % 20)) * scaleVar;
    const w = 3.2 + (seed % 4) * 1.1;
    const d = 3.2 + ((seed >> 2) % 4) * 1.0;

    const towerMat = new THREE.MeshStandardMaterial({
      color: ground.clone().lerp(new THREE.Color('#2a3142'), 0.45),
      roughness: 0.62,
      metalness: 0.58,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat);
    body.position.y = h / 2;
    g.add(body);

    const bandMat = new THREE.MeshStandardMaterial({
      color: seed % 2 === 0 ? accent : lane,
      emissive: seed % 2 === 0 ? accent : lane,
      emissiveIntensity: 1.65,
      roughness: 0.2,
    });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.32, d + 0.08), bandMat);
    strip.position.y = h - 0.8;
    g.add(strip);

    const midStrip = new THREE.Mesh(new THREE.BoxGeometry(0.22, h * 0.7, d + 0.06), bandMat);
    midStrip.position.set(0, h * 0.46, 0);
    g.add(midStrip);

    // Rooftop antenna beacon
    if (seed % 3 === 0) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 6), towerMat);
      mast.position.y = h + 1.6;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), bandMat);
      tip.position.y = h + 3.2;
      g.add(mast, tip);
    }
  } else if (theme.sceneryStyle === 'canyon') {
    const h = (6 + (seed % 14)) * scaleVar;
    const rTop = 1.6 + (seed % 3) * 0.8;
    const rBot = rTop + 1.8;
    const rockMat = new THREE.MeshStandardMaterial({
      color: ground.clone().offsetHSL(0.01, 0.05, ((seed % 5) - 2) * 0.025),
      roughness: 0.92,
      metalness: 0.02,
      flatShading: true,
    });
    const mesa = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 7), rockMat);
    mesa.position.y = h / 2;
    g.add(mesa);

    if (seed % 3 === 0) {
      const cMat = new THREE.MeshStandardMaterial({ color: 0x3b6e4c, roughness: 0.88 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.8, 6), cMat);
      trunk.position.set(0, 1.4, rBot * 0.7);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.1, 6), cMat);
      arm.position.set(0.45, 1.9, rBot * 0.7);
      arm.rotation.z = -0.65;
      g.add(trunk, arm);
    }
  } else if (theme.sceneryStyle === 'coast') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4d38, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e6f5c, roughness: 0.78 });
    const h = 5.5 + (seed % 4) * 0.9;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, h, 7), trunkMat);
    trunk.position.y = h / 2;
    trunk.rotation.z = (seed % 2 === 0 ? 1 : -1) * 0.12;
    g.add(trunk);

    const crownX = -Math.sin(trunk.rotation.z) * (h / 2);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.6, 5), leafMat);
      frond.position.set(crownX + Math.cos(angle) * 0.95, h - 0.1, Math.sin(angle) * 0.95);
      frond.rotation.z = -Math.cos(angle) * 1.15;
      frond.rotation.x = Math.sin(angle) * 1.15;
      g.add(frond);
    }
  } else {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.92 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x264e4d, roughness: 0.85, flatShading: true });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6eff5, roughness: 0.72 });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.2, 6), trunkMat);
    trunk.position.y = 1.1;
    g.add(trunk);

    const cone1 = new THREE.Mesh(new THREE.ConeGeometry(1.9 * scaleVar, 4.2 * scaleVar, 7), pineMat);
    cone1.position.y = 3.2 * scaleVar;
    const cone2 = new THREE.Mesh(new THREE.ConeGeometry(1.35 * scaleVar, 3.2 * scaleVar, 7), pineMat);
    cone2.position.y = 5.4 * scaleVar;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.75 * scaleVar, 1.5 * scaleVar, 7), snowMat);
    cap.position.y = 6.7 * scaleVar;
    g.add(cone1, cone2, cap);
  }

  return g;
}

export function createStreetLamp(accentHex: string): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a303d, roughness: 0.5, metalness: 0.72 });
  const lightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(accentHex) });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 6), poleMat);
  pole.position.y = 3.1;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.16), poleMat);
  arm.position.set(1.0, 6.1, 0);
  g.add(arm);

  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 0.24), lightMat);
  bulb.position.set(1.55, 6.0, 0);
  g.add(bulb);

  return g;
}

export function createSkyDome(skyColor: string, horizonColor: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(skyColor) },
      bottomColor: { value: new THREE.Color(horizonColor) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t = clamp(pow(max(h, 0.0), 0.52), 0.0, 1.0);
        vec3 col = mix(bottomColor, topColor, t);
        float band = exp(-abs(h - 0.03) * 18.0) * 0.22;
        gl_FragColor = vec4(col + bottomColor * band, 1.0);
      }
    `,
  });
}
