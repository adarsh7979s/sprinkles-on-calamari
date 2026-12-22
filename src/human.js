import * as THREE from 'three';

// Sculpted, articulated, realistic-proportion 3D humans (capsules, tapered limbs,
// neck, ears, nose, brows, blinking eyes with sclera+iris, expressive mouth, shoes, hair).

export const SKIN_TONES = [0xf5d0b5, 0xe8be9e, 0xd4a373, 0xb67e52, 0x8d5524, 0xf7dac6];
export const HAIR_COLORS = [0x241712, 0x4a2f1f, 0x8c5a2b, 0xc89d54, 0x1a1a1f, 0x7c3424];

export function createHuman({
  shirt = 0xff595e,
  pants = 0x1d3557,
  skin = SKIN_TONES[0],
  hair = HAIR_COLORS[0],
  hairStyle = 'short', // 'short' | 'ponytail' | 'bun' | 'waves'
  hat = null, // null | 'sun' | 'chef' | 'clown' | 'mystic' | 'cap' | 'beanie' | 'hardhat' | 'headphones'
  shades = false,
  shoe = 0xffffff,
  scale = 1,
  build = 1, // 0.92..1.08 shoulder width variation
} = {}) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.62 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pants, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hair, roughness: 0.68 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoe, roughness: 0.55 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x1b1520 });
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x7a2b31 });

  // --- PELVIS / HIPS ---
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.155 * build, 0.165 * build, 0.15, 10), pantsMat);
  pelvis.position.y = 0.88;
  body.add(pelvis);

  // Subtle belt
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.162 * build, 0.162 * build, 0.045, 10),
    new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.5 })
  );
  belt.position.y = 0.955;
  body.add(belt);

  // --- TORSO (tapered chest + shoulders) ---
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.195 * build, 0.148 * build, 0.44, 12),
    shirtMat
  );
  torso.position.y = 1.18;
  body.add(torso);

  // Rounded shoulder cap
  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.24 * build, 5, 10), shirtMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.scale.set(0.85, 1, 0.72);
  shoulders.position.y = 1.34;
  body.add(shoulders);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.12, 8), skinMat);
  neck.position.y = 1.44;
  body.add(neck);

  // --- HEAD GROUP ---
  const headPivot = new THREE.Group();
  headPivot.position.y = 1.5;
  body.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 12), skinMat);
  head.scale.set(0.92, 1.09, 0.98);
  head.position.y = 0.11;
  headPivot.add(head);

  // Ears
  [-0.134, 0.134].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 7, 7), skinMat);
    ear.scale.set(0.55, 1.1, 0.8);
    ear.position.set(ex, 0.105, -0.01);
    headPivot.add(ear);
  });

  // Sculpted Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 7, 6), skinMat);
  nose.scale.set(0.85, 0.9, 1.35);
  nose.position.set(0, 0.095, 0.148);
  headPivot.add(nose);

  // Expressive Eyes (sclera + iris + eyelid blink scale!)
  const eyes = [];
  [-0.052, 0.052].forEach((ex) => {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(ex, 0.125, 0.128);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 7), whiteMat);
    sclera.scale.set(1.05, 0.85, 0.55);
    eyeGrp.add(sclera);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.013, 7, 6), darkMat);
    iris.position.z = 0.011;
    eyeGrp.add(iris);
    headPivot.add(eyeGrp);
    eyes.push(eyeGrp);

    // Eyebrow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.011, 0.014), hairMat);
    brow.position.set(ex, 0.158, 0.134);
    headPivot.add(brow);
  });
  if (shades) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x111118, roughness: 0.2, metalness: 0.65 });
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.046, 0.026), frameMat);
    glass.position.set(0, 0.124, 0.146);
    headPivot.add(glass);
  }

  // Mouth (calm smile -> wide O scream during Kraken panic!)
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), mouthMat);
  mouth.scale.set(1.35, 0.34, 0.45);
  mouth.position.set(0, 0.042, 0.136);
  headPivot.add(mouth);

  // --- HAIR / HATS ---
  if (hat === 'sun') {
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    hairCap.position.y = 0.125;
    headPivot.add(hairCap);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.025, 16), new THREE.MeshStandardMaterial({ color: 0xffe082, roughness: 0.78 }));
    brim.position.y = 0.215;
    headPivot.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.15, 0.1, 12), new THREE.MeshStandardMaterial({ color: 0xff595e, roughness: 0.7 }));
    crown.position.y = 0.26;
    headPivot.add(crown);
  } else if (hat === 'chef') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.145, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    band.position.y = 0.21;
    headPivot.add(band);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    puff.scale.set(1, 0.75, 1);
    puff.position.y = 0.31;
    headPivot.add(puff);
  } else if (hat === 'clown') {
    const redNose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 9, 8), new THREE.MeshStandardMaterial({ color: 0xff2b2b }));
    redNose.position.set(0, 0.092, 0.156);
    headPivot.add(redNose);
    [-0.145, 0.145].forEach((tx) => {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 7), new THREE.MeshStandardMaterial({ color: 0xff4d4d }));
      tuft.position.set(tx, 0.155, -0.02);
      headPivot.add(tuft);
    });
  } else if (hat === 'mystic') {
    const turban = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 9), new THREE.MeshStandardMaterial({ color: 0x6d28d9 }));
    turban.scale.set(1.02, 0.78, 1.05);
    turban.position.y = 0.21;
    headPivot.add(turban);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), new THREE.MeshStandardMaterial({ color: 0x80ffdb, emissive: 0x06d6a0 }));
    gem.position.set(0, 0.23, 0.165);
    headPivot.add(gem);
  } else if (hat === 'cap') {
    const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), shirtMat);
    capDome.position.y = 0.13;
    headPivot.add(capDome);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.16), pantsMat);
    visor.position.set(0, 0.165, 0.145);
    visor.rotation.x = 0.15;
    headPivot.add(visor);
  } else if (hat === 'beanie') {
    const knit = new THREE.Mesh(new THREE.SphereGeometry(0.162, 12, 9), shirtMat);
    knit.scale.set(0.96, 1.0, 1.02);
    knit.position.y = 0.18;
    headPivot.add(knit);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 7), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    pom.position.set(0, 0.34, -0.02);
    headPivot.add(pom);
  } else if (hat === 'hardhat') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.168, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.35 }));
    dome.position.y = 0.145;
    headPivot.add(dome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.2, 0.025, 12), new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.4 }));
    brim.position.set(0, 0.15, 0.025);
    headPivot.add(brim);
  } else if (hat === 'headphones') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.152, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    cap.position.y = 0.125;
    headPivot.add(cap);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.02, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x007766 }));
    band.position.y = 0.14;
    headPivot.add(band);
    [-0.152, 0.152].forEach((hx) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0xff2a6d, emissive: 0x550022 }));
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 0.11, 0);
      headPivot.add(cup);
    });
  } else {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.152, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    cap.scale.set(0.95, 1.06, 1.0);
    cap.position.y = 0.125;
    headPivot.add(cap);
    if (hairStyle === 'bun') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.072, 9, 8), hairMat);
      bun.position.set(0, 0.22, -0.13);
      headPivot.add(bun);
    } else if (hairStyle === 'ponytail') {
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.14, 4, 8), hairMat);
      tail.position.set(0, 0.1, -0.16);
      tail.rotation.x = 0.35;
      headPivot.add(tail);
    } else if (hairStyle === 'waves') {
      const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.16, 4, 9), hairMat);
      back.position.set(0, 0.05, -0.09);
      back.scale.set(1.2, 1, 0.7);
      headPivot.add(back);
    }
  }

  // --- ARTICULATED ARMS (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand) ---
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.235 * build, 1.34, 0);
    body.add(shoulder);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.15, 8), shirtMat);
    sleeve.position.y = -0.075;
    shoulder.add(sleeve);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.041, 0.2, 8), skinMat);
    upper.position.y = -0.19;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.24, 8), skinMat);
    forearm.position.y = -0.12;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 7), skinMat);
    hand.scale.set(0.85, 1.15, 0.7);
    hand.position.y = -0.255;
    elbow.add(hand);

    return { shoulder, elbow };
  }

  // --- ARTICULATED LEGS (Hip -> Thigh -> Knee -> Calf -> Sneaker) ---
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.098 * build, 0.84, 0);
    body.add(hip);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.06, 0.38, 9), pantsMat);
    thigh.position.y = -0.19;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.39;
    hip.add(knee);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.38, 9), skinMat);
    calf.position.y = -0.19;
    knee.add(calf);

    const shoeMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.1, 4, 8), shoeMat);
    shoeMesh.rotation.x = Math.PI / 2;
    shoeMesh.position.set(0, -0.41, 0.045);
    knee.add(shoeMesh);

    return { hip, knee };
  }

  const armL = makeArm(-1);
  const armR = makeArm(1);
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  return {
    root,
    body,
    headPivot,
    eyes,
    mouth,
    armL,
    armR,
    legL,
    legR,
    blinkTimer: 1.5 + Math.random() * 3.5,
  };
}

export function animateHuman(h, dt, time, opts = {}) {
  const { mode = 'idle', speed = 0, phase = 0, panic = false } = opts;

  // Natural blinking!
  h.blinkTimer -= dt;
  const blinkScale = h.blinkTimer < 0.11 ? 0.14 : 1;
  if (h.blinkTimer <= 0) h.blinkTimer = 2.6 + Math.random() * 3.6;
  for (const e of h.eyes) e.scale.y = blinkScale;

  // Mouth calm vs scream!
  if (panic) {
    h.mouth.scale.set(0.95, 1.35 + Math.sin(time * 22 + phase) * 0.25, 0.6);
  } else {
    h.mouth.scale.set(1.35, 0.34, 0.45);
  }

  if (panic) {
    const cyc = time * 15 + phase;
    h.body.position.y = Math.abs(Math.sin(cyc)) * 0.09;
    h.body.rotation.x = 0.16;
    h.legL.hip.rotation.x = Math.sin(cyc) * 0.85;
    h.legR.hip.rotation.x = -Math.sin(cyc) * 0.85;
    h.legL.knee.rotation.x = Math.max(0, -Math.sin(cyc)) * 0.7;
    h.legR.knee.rotation.x = Math.max(0, Math.sin(cyc)) * 0.7;
    h.armL.shoulder.rotation.z = 2.55 + Math.sin(cyc * 1.4) * 0.35;
    h.armR.shoulder.rotation.z = -2.55 - Math.sin(cyc * 1.4) * 0.35;
    h.armL.shoulder.rotation.x = 0;
    h.armR.shoulder.rotation.x = 0;
    h.armL.elbow.rotation.x = -0.35;
    h.armR.elbow.rotation.x = -0.35;
    h.headPivot.rotation.y = Math.sin(time * 9 + phase) * 0.25;
    return;
  }

  if (mode === 'jump') {
    h.body.position.y = 0;
    h.body.rotation.x = 0.1;
    h.legL.hip.rotation.x = -0.38;
    h.legL.knee.rotation.x = 0.65;
    h.legR.hip.rotation.x = 0.28;
    h.legR.knee.rotation.x = 0.35;
    h.armL.shoulder.rotation.z = 1.9;
    h.armR.shoulder.rotation.z = -1.9;
    h.armL.shoulder.rotation.x = -0.4;
    h.armR.shoulder.rotation.x = -0.4;
    return;
  }

  if (mode === 'walk' && speed > 0.4) {
    const cyc = time * Math.min(14, 5.5 + speed * 0.85) + phase;
    const amp = Math.min(1, speed / 7.5);
    h.body.position.y = Math.abs(Math.sin(cyc)) * 0.055 * amp;
    h.body.rotation.x = 0.06 * amp;
    h.legL.hip.rotation.x = Math.sin(cyc) * 0.65 * amp;
    h.legR.hip.rotation.x = -Math.sin(cyc) * 0.65 * amp;
    h.legL.knee.rotation.x = Math.max(0, -Math.sin(cyc)) * 0.55 * amp;
    h.legR.knee.rotation.x = Math.max(0, Math.sin(cyc)) * 0.55 * amp;
    h.armL.shoulder.rotation.x = -Math.sin(cyc) * 0.55 * amp;
    h.armR.shoulder.rotation.x = Math.sin(cyc) * 0.55 * amp;
    h.armL.shoulder.rotation.z = 0.08;
    h.armR.shoulder.rotation.z = -0.08;
    h.armL.elbow.rotation.x = -0.35 - Math.max(0, Math.sin(cyc)) * 0.3;
    h.armR.elbow.rotation.x = -0.35 - Math.max(0, -Math.sin(cyc)) * 0.3;
    h.headPivot.rotation.y = Math.sin(cyc * 0.5) * 0.05;
    return;
  }

  if (mode === 'dance') {
    const cyc = time * 4.5 + phase;
    h.body.position.y = Math.abs(Math.sin(cyc)) * 0.08;
    h.body.rotation.x = 0;
    h.body.rotation.z = Math.sin(cyc * 0.5) * 0.08;
    h.armL.shoulder.rotation.z = 0.9 + Math.sin(cyc) * 0.8;
    h.armR.shoulder.rotation.z = -0.9 + Math.sin(cyc) * 0.8;
    h.armL.elbow.rotation.x = -0.6;
    h.armR.elbow.rotation.x = -0.6;
    h.legL.hip.rotation.x = Math.sin(cyc) * 0.16;
    h.legR.hip.rotation.x = -Math.sin(cyc) * 0.16;
    h.legL.knee.rotation.x = 0;
    h.legR.knee.rotation.x = 0;
    return;
  }

  if (mode === 'wave') {
    h.body.position.y = 0;
    h.body.rotation.x = 0;
    h.armR.shoulder.rotation.z = -2.35 + Math.sin(time * 6 + phase) * 0.38;
    h.armR.elbow.rotation.x = -0.45;
    h.armL.shoulder.rotation.z = 0.1;
    h.armL.elbow.rotation.x = -0.15;
    h.legL.hip.rotation.x = 0;
    h.legR.hip.rotation.x = 0;
    return;
  }

  // Natural breathing idle!
  const breath = Math.sin(time * 2.1 + phase);
  h.body.position.y = breath * 0.012;
  h.body.rotation.x = 0;
  h.body.rotation.z = 0;
  h.legL.hip.rotation.x = 0;
  h.legR.hip.rotation.x = 0;
  h.legL.knee.rotation.x = 0;
  h.legR.knee.rotation.x = 0;
  h.armL.shoulder.rotation.x = 0;
  h.armR.shoulder.rotation.x = 0;
  h.armL.shoulder.rotation.z = 0.09 + breath * 0.03;
  h.armR.shoulder.rotation.z = -0.09 - breath * 0.03;
  h.armL.elbow.rotation.x = -0.18;
  h.armR.elbow.rotation.x = -0.18;
  h.headPivot.rotation.y = Math.sin(time * 0.8 + phase) * 0.16;
}
