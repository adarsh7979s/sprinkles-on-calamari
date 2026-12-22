import * as THREE from 'three';

// Complete 13-Weapon Arsenal (plus always-available Punch & Kick!).
// Weak weapons damage enemy HP (100 HP + floating 3D bar) and aggro them to punch/kick back!
// Explosive launchers (missile, rocket, universe) INSTANT-BLAST every enemy in range at once!
//
// Tiers:
//   1 = soft/small props (bushes, flowers, crates, umbrellas, snowmen, signs, NPCs)
//   2 = wood & medium props (trees, sakura, pines, booths, arches, lamps, tiki, limbo)
//   3 = big rocks & heavy buildings (rocks, crags, arcade, lighthouse, shack, tent, gazebo, ferris, carousel, igloo, pillars)
//   4 = entire mountains & rolling hills
//   99 = THE ENTIRE UNIVERSE AT ONCE

export const WEAPON_ORDER = [
  'bat', 'axe', 'sword', 'hammer', 'saber',
  'pistol', 'smg', 'shotgun', 'freeze', 'flamethrower',
  'missile', 'rocket',
  'blue', 'red', 'purple',
  'universe',
];

export const WEAPONS = {
  bat: {
    id: 'bat', icon: '🏏', name: 'Homerun Bat', short: 'Bat',
    tier: 1, range: 5.8, cooldown: 0.36, damage: 34, blastRadius: 0, kind: 'melee', knockback: 20,
    desc: 'Light damage, HUGE knockback — send enemies flying!', color: 0xf4a261,
  },
  axe: {
    id: 'axe', icon: '🪓', name: 'Lumberjack Axe', short: 'Axe',
    tier: 2, range: 6.2, cooldown: 0.44, damage: 45, blastRadius: 0, kind: 'melee',
    desc: 'Chops down trees, wooden booths & damages enemies!', color: 0xff9f1c,
  },
  sword: {
    id: 'sword', icon: '⚔️', name: 'Golden Sword', short: 'Sword',
    tier: 2, range: 6.0, cooldown: 0.30, damage: 42, blastRadius: 0, kind: 'melee',
    desc: 'Fast golden cleave that slices props, trees & enemies!', color: 0xffd166,
  },
  hammer: {
    id: 'hammer', icon: '🔨', name: 'Bouncer Hammer', short: 'Hammer',
    tier: 2, range: 6.4, cooldown: 0.62, damage: 64, blastRadius: 0, kind: 'melee', knockback: 18,
    desc: 'Heavy ground slam that splashes dirt & smashes hard!', color: 0x9b5de5,
  },
  saber: {
    id: 'saber', icon: '🗡️', name: 'Plasma Saber', short: 'Saber',
    tier: 3, range: 6.8, cooldown: 0.28, damage: 58, blastRadius: 0, kind: 'melee',
    desc: 'Glowing energy blade that cuts trees, rocks & pillars!', color: 0x00f5d4,
  },
  pistol: {
    id: 'pistol', icon: '🔫', name: 'Arcade Pistol', short: 'Pistol',
    tier: 2, range: 72, cooldown: 0.24, damage: 28, blastRadius: 0, kind: 'bullet',
    desc: 'Precise laser bolts against props, booths & enemy HP!', color: 0x4cc9f0,
  },
  smg: {
    id: 'smg', icon: '⚡', name: 'Turbo SMG', short: 'SMG',
    tier: 1, range: 64, cooldown: 0.11, damage: 18, blastRadius: 0, kind: 'bullet',
    desc: 'Ultra-fast pew-pew bursts for shredding enemy HP!', color: 0xffe066,
  },
  shotgun: {
    id: 'shotgun', icon: '💥', name: 'Boom Shotgun', short: 'Shotgun',
    tier: 2, range: 40, cooldown: 0.66, damage: 24, pellets: 5, blastRadius: 0, kind: 'shotgun',
    desc: 'Blasts a 5-pellet spread — devastating up close!', color: 0xff595e,
  },
  freeze: {
    id: 'freeze', icon: '❄️', name: 'Frost Ray', short: 'Freeze',
    tier: 1, range: 62, cooldown: 0.34, damage: 30, blastRadius: 0, kind: 'freeze',
    desc: 'Chills enemies solid so they can’t punch or kick back!', color: 0x90e0ef,
  },
  flamethrower: {
    id: 'flamethrower', icon: '🔥', name: 'Volcano Torch', short: 'Flame',
    tier: 2, range: 42, cooldown: 0.16, damage: 26, blastRadius: 0, kind: 'flame',
    desc: 'Hurls blazing volcano fireballs that burn through crowds!', color: 0xff5400,
  },
  missile: {
    id: 'missile', icon: '🚀', name: 'Missile Launcher', short: 'Missile',
    tier: 3, range: 130, cooldown: 0.95, damage: 999, instantBlast: true, blastRadius: 16, kind: 'missile',
    desc: 'INSTANT BLAST: blows up big rocks, buildings & all enemies at once!', color: 0xff595e,
  },
  rocket: {
    id: 'rocket', icon: '💣', name: 'Rocket Launcher', short: 'Rocket',
    tier: 4, range: 320, cooldown: 1.35, damage: 999, instantBlast: true, blastRadius: 36, kind: 'rocket',
    desc: 'INSTANT BLAST: obliterates ENTIRE MOUNTAINS & crowds together!', color: 0xff7b00,
  },
  blue: {
    id: 'blue', icon: '🔵', name: 'Hollow Blue', short: 'Blue',
    tier: 3, range: 78, cooldown: 1.25, damage: 95, blastRadius: 18, kind: 'blue',
    desc: 'Lapse: Blue — creates a vacuum vortex that pulls everything inward! Mix with Red [X]!', color: 0x00a8ff,
  },
  red: {
    id: 'red', icon: '🔴', name: 'Hollow Red', short: 'Red',
    tier: 3, range: 78, cooldown: 1.15, damage: 180, instantBlast: true, blastRadius: 20, kind: 'red',
    desc: 'Reversal: Red — explosive outward blast (2x force)! Mix with Blue [X]!', color: 0xff1e56,
  },
  purple: {
    id: 'purple', icon: '🟣', name: 'Hollow Purple', short: 'Purple',
    tier: 5, range: 115, cooldown: 1.85, damage: 9999, instantBlast: true, blastRadius: 24, kind: 'purple',
    desc: 'Imaginary Technique: Purple — erases trees, rocks, buildings, mountains & crowds in a void beam!', color: 0x9b5de5,
  },
  universe: {
    id: 'universe', icon: '🌌', name: 'World Destroyer', short: 'Destroyer',
    tier: 99, range: 600, cooldown: 4.0, damage: 9999, instantBlast: true, blastRadius: 500, kind: 'universe',
    desc: 'RAREST SECRET: spawns a black hole & blasts the entire world!', color: 0xf15bb5,
  },
};

// ALL 10 world weapon pickups are now TRULY HIDDEN (zero minimap dots, subtle low shimmer, tucked behind landmarks!)
// Plus 3 NPC Quests: Ruins Guard -> sword, DJ SynthStem -> saber, Lava Geologist -> missile
export const PICKUP_SPECS = [
  { id: 'bat',          x: 6.8,    z: -50.2,  y: 1.15, hidden: true, hint: 'Behind the Arcade wall in the grass.' },
  { id: 'axe',          x: -43.5,  z: -48.5,  y: 1.15, hidden: true, hint: 'Behind the Chill Tiki Bar counter.' },
  { id: 'pistol',       x: 26.5,   z: -18.5,  y: 1.15, hidden: true, hint: 'Behind the purple Fortune Teller Tent.' },
  { id: 'smg',          x: 27.6,   z: -27.5,  y: 1.15, hidden: true, hint: 'Behind the spinning Carnival Carousel.' },
  { id: 'hammer',       x: 81.5,   z: -72.5,  y: 1.15, hidden: true, hint: 'Tucked behind the East Park Gazebo.' },
  { id: 'shotgun',      x: 166.5,  z: 16.5,   y: 1.35, hidden: true, hint: 'Behind the leaning Cursed Shack.' },
  { id: 'freeze',       x: 57.5,   z: -112.5, y: 1.22, hidden: true, hint: 'Behind the Frosty Peak Igloo.' },
  { id: 'flamethrower', x: -66.5,  z: -83.5,  y: 1.20, hidden: true, hint: 'Behind the East Volcano basalt ridge.' },
  { id: 'rocket',       x: -165.0, z: 16.0,   y: 1.50, hidden: true, hint: 'Behind the Haunted Lighthouse tower.' },
  { id: 'blue',         x: -24.0,  z: -89.0,  y: 1.22, hidden: false, limitless: true, hint: 'Glowing electric-blue orb by the Sakura Garden Koi Pond.' },
  { id: 'red',          x: -62.0,  z: -83.0,  y: 1.22, hidden: false, limitless: true, hint: 'Glowing crimson orb at the eastern edge of Volcano Ridge.' },
  { id: 'purple',       x: -158.0, z: -16.0,  y: 1.52, hidden: false, limitless: true, hint: 'Glowing violet Void Altar at Haunted Lighthouse Cove (or mix Blue + Red!).' },
  { id: 'universe',     x: -112.0, z: -114.0, y: 1.20, hidden: true, hint: 'Deep behind the darkest far-NW volcano crag…' },
];

// Build stylized 3D mesh for every weapon (used in 1P camera, 3P hand, and hidden pedestals)
export function createWeaponMesh(id) {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.72, roughness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x261a33, roughness: 0.6 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x8c5a2b, roughness: 0.85 });

  if (id === 'bat') {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.025, 1.05, 8), new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.65 }));
    stick.position.y = 0.45; g.add(stick);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 7), new THREE.MeshBasicMaterial({ color: 0xff595e }));
    band.position.y = 0.06; g.add(band);
  } else if (id === 'axe') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.92, 6), wood);
    handle.position.y = 0.24; g.add(handle);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.06), metal);
    blade.position.set(0.14, 0.56, 0); g.add(blade);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.05), new THREE.MeshBasicMaterial({ color: 0xff595e }));
    edge.position.set(0.3, 0.56, 0); g.add(edge);
  } else if (id === 'sword') {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.28, 6), dark);
    g.add(grip);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.08), new THREE.MeshStandardMaterial({ color: 0xffc83b, metalness: 0.8, roughness: 0.2 }));
    guard.position.y = 0.15; g.add(guard);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.88, 0.025), new THREE.MeshStandardMaterial({ color: 0xffe066, metalness: 0.7, roughness: 0.18, emissive: 0x6b4300, emissiveIntensity: 0.35 }));
    blade.position.y = 0.62; g.add(blade);
  } else if (id === 'hammer') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 1.05, 7), wood);
    shaft.position.y = 0.36; g.add(shaft);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.28), new THREE.MeshStandardMaterial({ color: 0x9b5de5, metalness: 0.55, roughness: 0.3 }));
    head.position.y = 0.86; g.add(head);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.18), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    rim.position.y = 0.86; g.add(rim);
  } else if (id === 'saber') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.32, 8), dark);
    g.add(hilt);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.0, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    core.position.y = 0.64; g.add(core);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 1.04, 8), new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.58 }));
    glow.position.y = 0.64; g.add(glow);
  } else if (id === 'pistol') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.42), dark);
    body.position.set(0, 0.06, -0.14); g.add(body);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.11), wood);
    grip.position.set(0, -0.08, 0.0); grip.rotation.x = 0.22; g.add(grip);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 8), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 }));
    tip.rotation.x = Math.PI / 2; tip.position.set(0, 0.09, -0.38); g.add(tip);
  } else if (id === 'smg') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.62), dark);
    body.position.set(0, 0.06, -0.18); g.add(body);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.1), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
    mag.position.set(0, -0.14, -0.12); g.add(mag);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.28, 7), metal);
    bar.rotation.x = Math.PI / 2; bar.position.set(0, 0.09, -0.56); g.add(bar);
  } else if (id === 'shotgun') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.85), wood);
    stock.position.set(0, 0.04, -0.2); g.add(stock);
    [-0.04, 0.04].forEach((xo) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.62, 8), metal);
      b.rotation.x = Math.PI / 2; b.position.set(xo, 0.1, -0.52); g.add(b);
    });
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0xff595e }));
    tip.position.set(0, 0.1, -0.82); g.add(tip);
  } else if (id === 'freeze') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.65, 8), new THREE.MeshStandardMaterial({ color: 0x48bfe3, roughness: 0.25, metalness: 0.5 }));
    body.rotation.x = Math.PI / 2; body.position.set(0, 0.08, -0.2); g.add(body);
    const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: 0xdff6ff }));
    crys.position.set(0, 0.08, -0.62); g.add(crys);
  } else if (id === 'flamethrower') {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.55, 8), new THREE.MeshStandardMaterial({ color: 0xff5400, roughness: 0.4 }));
    tank.rotation.x = Math.PI / 2; tank.position.set(0, 0.04, -0.15); g.add(tank);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 0.46, 8), dark);
    nozzle.rotation.x = Math.PI / 2; nozzle.position.set(0, 0.1, -0.52); g.add(nozzle);
    const pilot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    pilot.position.set(0, 0.1, -0.78); g.add(pilot);
  } else if (id === 'missile') {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.96, 10), new THREE.MeshStandardMaterial({ color: 0x4f772d, roughness: 0.6 }));
    tube.rotation.x = Math.PI / 2; tube.position.set(0, 0.08, -0.2); g.add(tube);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.26, 10), new THREE.MeshStandardMaterial({ color: 0xff3b3b, emissive: 0x800000, emissiveIntensity: 0.6 }));
    nose.rotation.x = -Math.PI / 2; nose.position.set(0, 0.08, -0.78); g.add(nose);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 10), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    band.rotation.x = Math.PI / 2; band.position.set(0, 0.08, -0.45); g.add(band);
  } else if (id === 'rocket') {
    const matR = new THREE.MeshStandardMaterial({ color: 0x2b2430, metalness: 0.55, roughness: 0.35 });
    [-0.1, 0.1].forEach((xo) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 1.15, 10), matR);
      t.rotation.x = Math.PI / 2; t.position.set(xo, 0.08, -0.26); g.add(t);
      const war = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 9), new THREE.MeshBasicMaterial({ color: 0xff7b00 }));
      war.rotation.x = -Math.PI / 2; war.position.set(xo, 0.08, -0.92); g.add(war);
    });
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.08), new THREE.MeshStandardMaterial({ color: 0xffbe0b, metalness: 0.6 }));
    shield.position.set(0, 0.12, -0.35); g.add(shield);
  } else if (id === 'blue' || id === 'red' || id === 'purple') {
    const coreHex = id === 'blue' ? 0xdff6ff : id === 'red' ? 0xffe0e9 : 0xf7e6ff;
    const midHex = id === 'blue' ? 0x0088ff : id === 'red' ? 0xff1e56 : 0x9b5de5;
    const ringHex = id === 'blue' ? 0x00f5d4 : id === 'red' ? 0xff758f : 0xf15bb5;
    const rad = id === 'purple' ? 0.24 : 0.19;
    const core = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.72, 12, 10), new THREE.MeshBasicMaterial({ color: coreHex }));
    core.position.set(0, 0.12, -0.24); g.add(core);
    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(rad * 1.18, 12, 10),
      new THREE.MeshBasicMaterial({ color: midHex, transparent: true, opacity: 0.62, depthWrite: false })
    );
    aura.position.copy(core.position); g.add(aura);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(rad * 1.65, 0.022, 6, 20), new THREE.MeshBasicMaterial({ color: ringHex }));
    r1.position.copy(core.position); r1.rotation.x = Math.PI * 0.36; g.add(r1);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(rad * 1.95, 0.018, 6, 20), new THREE.MeshBasicMaterial({ color: id === 'purple' ? 0x00a8ff : midHex, transparent: true, opacity: 0.85 }));
    r2.position.copy(core.position); r2.rotation.y = Math.PI * 0.45; g.add(r2);
    if (id === 'purple') {
      const r3 = new THREE.Mesh(new THREE.TorusGeometry(rad * 2.15, 0.016, 6, 20), new THREE.MeshBasicMaterial({ color: 0xff1e56, transparent: true, opacity: 0.85 }));
      r3.position.copy(core.position); r3.rotation.x = -Math.PI * 0.38; g.add(r3);
    }
  } else {
    // World Destroyer / Universe Blaster
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    core.position.set(0, 0.12, -0.3); g.add(core);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 18), new THREE.MeshBasicMaterial({ color: 0xf15bb5 }));
    ring1.position.set(0, 0.12, -0.3); g.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 6, 18), new THREE.MeshBasicMaterial({ color: 0x00f5d4 }));
    ring2.rotation.y = Math.PI / 2; ring2.position.set(0, 0.12, -0.3); g.add(ring2);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.42), new THREE.MeshStandardMaterial({ color: 0x3a0ca3, emissive: 0x9b5de5, emissiveIntensity: 0.8 }));
    rail.position.set(0, 0.06, -0.05); g.add(rail);
  }
  return g;
}

export function createPickupBeacon(spec) {
  const w = WEAPONS[spec.id];
  const root = new THREE.Group();
  root.position.set(spec.x, spec.y, spec.z);

  // Discrete hidden pedestal (no tall lighthouse beacons spoiling secret spots!)
  const isLim = Boolean(spec.limitless);
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(isLim ? 0.78 : 0.58, isLim ? 0.96 : 0.72, isLim ? 0.38 : 0.24, 12),
    new THREE.MeshStandardMaterial({ color: isLim ? 0x1e1836 : spec.id === 'universe' ? 0x240b3d : 0x5c5366, roughness: 0.45, metalness: isLim ? 0.4 : 0.1 })
  );
  ped.position.y = isLim ? 0.19 : 0.12;
  root.add(ped);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(isLim ? 0.85 : 0.62, isLim ? 1.25 : 0.82, 24),
    new THREE.MeshBasicMaterial({ color: w.color, side: THREE.DoubleSide, transparent: true, opacity: isLim ? 0.88 : 0.42 })
  );
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05;
  root.add(ring);

  const mesh = createWeaponMesh(spec.id);
  mesh.scale.setScalar(spec.id === 'purple' ? 2.1 : isLim ? 1.85 : spec.id === 'universe' ? 1.45 : 1.18);
  mesh.position.y = isLim ? 1.55 : 1.05;
  root.add(mesh);

  // Limitless orbs emit tall vibrant energy columns so players can spot & collect them across the island!
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(isLim ? 0.22 : 0.08, isLim ? 0.62 : 0.34, isLim ? 18.0 : spec.id === 'universe' ? 3.8 : 4.6, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: w.color, transparent: true, opacity: isLim ? 0.24 : spec.id === 'universe' ? 0.1 : 0.13, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.position.y = isLim ? 9.0 : spec.id === 'universe' ? 1.9 : 2.3;
  root.add(beam);

  return { spec, root, mesh, ring, beam, collected: false };
}
