import * as THREE from 'three';
import { createHuman, HAIR_COLORS, SKIN_TONES } from './human.js';
import { CollisionWorld } from './physics.js';

// HUGE 360m x 260m Tropical-Meets-Haunted Archipelago!
// Main Island: 240m wide x 132m deep (-120..+120, -128..+4)
// West Haunted Lighthouse Island: -176..-128
// East Cursed Dock & Chapel Island: +128..+176
// Grand Pier extends out to z = 72 overlooking the Kraken trench (z = 84)!

export const WORLD_BOUNDS = { minX: -174, maxX: 174, minZ: -124, maxZ: 82 };

export function getGroundHeight(x, z) {
  // West Haunted Lighthouse Island
  if (x >= -176 && x <= -128 && z >= -34 && z <= 28) {
    return { y: 1.5, surface: 'stone' };
  }
  // Wide West Bridge (generous overlap with main island -120 & west island -128)
  if (x >= -130 && x <= -118 && z >= -18 && z <= -6) {
    return { y: 1.35, surface: 'wood' };
  }
  // East Cursed Dock & Chapel Island
  if (x >= 128 && x <= 176 && z >= -30 && z <= 28) {
    return { y: 1.35, surface: 'wood' };
  }
  // Wide East Bridge (generous overlap with main island +120 & east island +128)
  if (x >= 118 && x <= 130 && z >= -17 && z <= -5) {
    return { y: 1.28, surface: 'wood' };
  }
  // Grand T-End Pier (z: 62..73)
  if (z >= 62 && z <= 73.5 && Math.abs(x) <= 16.5) {
    return { y: 1.85, surface: 'wood' };
  }
  // Extended Main Pier (z: -7..62)
  if (z >= -7 && z <= 62 && Math.abs(x) <= 7.2) {
    return { y: 1.85, surface: 'wood' };
  }
  // Pier Entry Ramp
  if (z >= -11.5 && z < -7 && Math.abs(x) <= 7.2) {
    return { y: 1.15 + ((z + 11.5) / 4.5) * 0.7, surface: 'wood' };
  }
  // Side Speedboat Dock (east off main pier)
  if (z >= 26 && z <= 34 && x >= 6.8 && x <= 23.5) {
    return { y: x < 9.0 ? 1.85 - ((x - 6.8) / 2.2) * 0.6 : 1.25, surface: 'wood' };
  }
  // MASSIVE Main Island (240m x 132m = ~31,680 sq units!)
  if (Math.abs(x) <= 120.5 && z >= -128.5 && z <= 4.0) {
    if (z <= -4) {
      return { y: 1.15, surface: z < -34 ? 'grass' : 'sand' };
    }
    return { y: THREE.MathUtils.lerp(1.15, 0.08, THREE.MathUtils.clamp((z + 4) / 8.0, 0, 1)), surface: 'sand' };
  }
  return { y: -1.6, surface: 'water' };
}

function makePlankTexture(dark = false) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const tones = dark ? ['#5d505c', '#4e424d', '#685866', '#443943'] : ['#cf9460', '#be814d', '#d8a06d', '#b57845'];
  for (let i = 0; i < 8; i++) {
    const y = i * 32;
    ctx.fillStyle = tones[i % tones.length]; ctx.fillRect(0, y, 256, 30);
    // Subtle wood-grain streaks + crisp top bevel highlight (Roblox-Future wood finish!)
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,238,204,0.22)';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.16)' : 'rgba(110,66,28,0.16)';
    for (let g = 0; g < 6; g++) ctx.fillRect(Math.random() * 60, y + 6 + g * 4, 150 + Math.random() * 90, 1.5);
    // Recessed plank seam & tiny nail heads
    ctx.fillStyle = dark ? '#241c26' : '#5f3b1c'; ctx.fillRect(0, y + 30, 256, 2);
    const nx = (i % 2 === 0 ? 18 : 140);
    ctx.fillStyle = dark ? '#1c1520' : '#4a2e16';
    ctx.fillRect(nx, y + 6, 4, 4); ctx.fillRect(nx, y + 20, 4, 4);
    ctx.fillRect((nx + 128) % 248, y + 6, 4, 4); ctx.fillRect((nx + 128) % 248, y + 20, 4, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 8); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSandTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6da92'; ctx.fillRect(0, 0, 256, 256);
  // Soft wind-carved beach ripple dunes
  for (let y = 0; y < 256; y += 24) {
    const grad = ctx.createLinearGradient(0, y, 0, y + 24);
    grad.addColorStop(0, 'rgba(255,250,224,0.22)');
    grad.addColorStop(0.5, 'rgba(218,168,84,0.14)');
    grad.addColorStop(1, 'rgba(255,250,224,0.0)');
    ctx.fillStyle = grad; ctx.fillRect(0, y, 256, 24);
  }
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,252,235,0.48)' : 'rgba(188,136,64,0.26)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2.4, 2.4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(28, 10); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeGrassTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#48b86a'; ctx.fillRect(0, 0, 256, 256);
  // Lush dappled sunlit patches + stylized grass blades + tiny wildflowers
  for (let p = 0; p < 18; p++) {
    ctx.fillStyle = p % 2 === 0 ? 'rgba(104,224,126,0.2)' : 'rgba(34,116,66,0.14)';
    ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 256, 22 + Math.random() * 24, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 1100; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(132,236,136,0.38)' : 'rgba(32,110,62,0.3)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2.5, 5.5);
  }
  for (let f = 0; f < 22; f++) {
    ctx.fillStyle = f % 3 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(255,224,102,0.7)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 14); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePathTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b9a384'; ctx.fillRect(0, 0, 256, 256);
  const cols = ['#e9dac0', '#e0cfa9', '#efe2cb', '#d8c59e'];
  for (let r = 0; r < 4; r++) {
    const off = (r % 2) * 32;
    for (let k = -1; k < 5; k++) {
      ctx.fillStyle = cols[(r * 3 + k + 4) % cols.length];
      ctx.fillRect(k * 64 + off + 3, r * 64 + 3, 58, 58);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(k * 64 + off + 3, r * 64 + 3, 58, 4);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 16); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWaterTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#00a8cc'; ctx.fillRect(0, 0, 256, 256);
  // Crisp Roblox-style shimmering water caustic rings!
  for (let i = 0; i < 48; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 12 + Math.random() * 26;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(180,250,255,0.34)' : 'rgba(0,95,148,0.28)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r * 0.72, (i % 5) * 0.3, 0, Math.PI * 2); ctx.stroke();
  }
  for (let s = 0; s < 140; s++) {
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 6, 1.8);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(22, 22); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeStripeTexture(a, b, count = 8) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const s = 256 / count;
  for (let i = 0; i < count; i++) { ctx.fillStyle = i % 2 === 0 ? a : b; ctx.fillRect(i * s, 0, s + 1, 256); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSignTexture(text, bg, fg, sub = '') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 140;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 140);
  ctx.strokeStyle = fg; ctx.lineWidth = 10; ctx.strokeRect(8, 8, 496, 124);
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 39px sans-serif'; ctx.fillText(text, 256, sub ? 54 : 72);
  if (sub) { ctx.font = 'bold 25px sans-serif'; ctx.fillText(sub, 256, 102); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeRitualCircle(color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.strokeStyle = color; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(128, 128, 82, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
    const x = 128 + Math.cos(a) * 102, y = 128 + Math.sin(a) * 102;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 6.4),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.96, side: THREE.DoubleSide })
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function buildWorld3D(scene) {
  const refs = {
    waterMesh: null, waterBase: null, waterTex: null, skyUniforms: null, sunDisc: null, sunHalo: null, clouds: [],
    distantBoats: [], mountains: [],
    ferrisWheel: null, ferrisGondolas: [], ferrisDeck: null, ferrisTargetSpeed: 0.28, ferrisSpeed: 0.28,
    carouselPivot: null, lighthouseBeam: null, lighthouseBeamMat: null,
    bellPivot: null, bellSwing: 0, bellVel: 0,
    candyCloud: null, cornDogSign: null, cornDogJump: 0, crystalBall: null,
    lobsterGroup: null, lobsterSpin: 0,
    sandcastle: null, sandcastleRuins: null, limboPole: null, limboAnim: 0,
    dunkButton: null, dunkPlank: null, trampPad: null, trampBounce: 0,
    volleyball: null, volleyballVel: 0, volleyballY: 3.1, volleyballZ: 0.8,
    campfireFlame: null, campfireBoost: 0,
    rituals: { tide: null, candle: null, tent: null },
    ritualBeams: { tide: null, candle: null, tent: null },
    candleFlames: [], tentEyes: [], stringBulbs: [], palmCrowns: [], buoys: [], fireflies: [],
    discoTiles: [], koiFish: [], lavaMat: null, sunCrystal: null,
    destructibles: [], magmaCores: [],
    targetRing: null,
    natureGroup: new THREE.Group(),
    colliders: new CollisionWorld(),
  };

  scene.add(refs.natureGroup);
  const col = refs.colliders;
  const regD = (obj, x, z, r, tier, kind, name, hp = 1) => {
    refs.destructibles.push({
      id: `d_${refs.destructibles.length}`,
      obj, x, z, y: obj.position.y, r, tier, kind, name, hp, maxHp: hp,
      destroyed: false, topple: null,
      origPos: obj.position.clone(),
      origRot: obj.rotation.clone(),
      origScale: obj.scale.clone(),
    });
    return obj;
  };

  // --- GORGEOUS LAYERED SKY DOME (with live GLSL Sky Corruption!) ---
  refs.skyUniforms = {
    uTop: { value: new THREE.Color(0x1477d4) },
    uMid: { value: new THREE.Color(0x52c4ff) },
    uHor: { value: new THREE.Color(0xffe9c7) },
    uCorrupt: { value: 0.0 },
    uTime: { value: 0.0 },
  };
  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(520, 28, 18),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: refs.skyUniforms,
      vertexShader: `varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `
        uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor;
        uniform float uCorrupt; uniform float uTime;
        varying vec3 vP;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          vec3 n = normalize(vP);
          float h = max(n.y, 0.0);
          vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.28, h));
          col = mix(col, uTop, smoothstep(0.24, 0.82, h));
          if (uCorrupt > 0.005) {
            float ang = atan(n.z, n.x);
            float swirl = sin(ang * 7.0 + uTime * 2.4 + h * 11.0) * cos(ang * 5.0 - uTime * 1.9 + h * 8.0);
            float crack = smoothstep(0.68 - uCorrupt * 0.34, 0.92 - uCorrupt * 0.28, abs(swirl));
            float band = step(0.84 - uCorrupt * 0.14, fract(n.y * 18.0 + uTime * 0.7 + hash(vec2(floor(ang * 6.0), floor(uTime * 7.0)))));
            vec3 voidCol = vec3(0.04, 0.01, 0.08);
            vec3 tearCol = mix(vec3(0.95, 0.16, 0.56), vec3(0.05, 0.96, 0.84), 0.5 + 0.5 * sin(ang * 3.0 + uTime * 4.0));
            col = mix(col, voidCol, uCorrupt * (0.55 + 0.35 * (1.0 - crack)));
            col = mix(col, tearCol, clamp((crack * 0.85 + band * 0.65) * uCorrupt, 0.0, 1.0));
            col += vec3(0.55, 0.0, 0.25) * band * uCorrupt * 0.4;
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  ));

  // Glowing golden sun + soft atmospheric halo
  refs.sunDisc = new THREE.Mesh(new THREE.SphereGeometry(14, 14, 14), new THREE.MeshBasicMaterial({ color: 0xfff5b8 }));
  refs.sunDisc.position.set(-85, 86, 260); scene.add(refs.sunDisc);
  refs.sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(28, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.26, depthWrite: false })
  );
  refs.sunHalo.position.copy(refs.sunDisc.position); scene.add(refs.sunHalo);

  // Scenic distant drifting clouds
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.86 });
  for (let i = 0; i < 16; i++) {
    const cg = new THREE.Group();
    for (let p = 0; p < 4; p++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(5 + (p % 2) * 2.5, 0), cloudMat);
      m.position.set((p - 1.5) * 5.2, (p % 2) * 1.4, (Math.random() - 0.5) * 3);
      m.scale.set(1.4, 0.52, 0.9); cg.add(m);
    }
    cg.position.set(-210 + i * 28, 48 + (i % 4) * 12, -160 + (i % 5) * 76);
    cg.userData.bx = cg.position.x; cg.userData.spd = 0.8 + (i % 3) * 0.4;
    scene.add(cg); refs.clouds.push(cg);
  }

  // --- SCENIC DISTANT MOUNTAINS & VOLCANO ISLANDS (Dramatic Rich Background!) ---
  const mtnMat = new THREE.MeshStandardMaterial({ color: 0x3f6e8c, roughness: 0.95, flatShading: true });
  const mtnCapMat = new THREE.MeshStandardMaterial({ color: 0xdff5ff, roughness: 0.9, flatShading: true });
  [
    [-220, -210, 68, 72], [-115, -245, 58, 62], [0, -265, 86, 84],
    [135, -235, 64, 68], [240, -195, 74, 70],
    [-275, 45, 62, 54], [275, 65, 58, 50],
    [-210, 235, 68, 62], [220, 225, 72, 68],
  ].forEach(([mx, mz, r, h]) => {
    const grp = new THREE.Group(); grp.position.set(mx, -2, mz);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mtnMat); cone.position.y = h / 2; grp.add(cone);
    if (h > 64) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.34, h * 0.28, 7), mtnCapMat);
      cap.position.y = h * 0.86; grp.add(cap);
    }
    scene.add(grp); refs.mountains.push(grp);
    regD(grp, mx, mz, r * 0.95, 4, 'mountain', 'Giant Mountain', 1);
  });

  // --- ENORMOUS SPARKLING OCEAN (Roblox-style animated caustic shimmer!) ---
  const waterGeo = new THREE.PlaneGeometry(760, 720, 28, 24);
  waterGeo.rotateX(-Math.PI / 2);
  const waterTex = makeWaterTexture();
  const waterMesh = new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, map: waterTex, roughness: 0.14, metalness: 0.24, flatShading: false }));
  waterMesh.position.set(0, 0, 10); scene.add(waterMesh);
  refs.waterMesh = waterMesh; refs.waterBase = waterGeo.attributes.position.array.slice(); refs.waterTex = waterTex;

  // Distant cruising sailboats on the horizon!
  const sailMat = new THREE.MeshBasicMaterial({ color: 0xfffdf5, side: THREE.DoubleSide });
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x7a4b2b });
  [-1, 1, -1].forEach((dir, i) => {
    const sb = new THREE.Group();
    sb.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 6.2), hullMat));
    const sail = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7.2, 3), sailMat);
    sail.position.set(0, 4.2, 0); sail.scale.set(0.18, 1, 1); sb.add(sail);
    sb.position.set(-140 + i * 110, 0.4, 118 + i * 32);
    sb.userData = { dir, speed: 3.5 + i * 1.2 };
    scene.add(sb); refs.distantBoats.push(sb);
  });

  // Floating buoys
  const buoyMat = new THREE.MeshStandardMaterial({ color: 0xff595e });
  [[-46, 26], [46, 36], [-84, 30], [84, 28], [-32, 62], [32, 62]].forEach(([bx, bz]) => {
    const bg = new THREE.Group(); bg.position.set(bx, 0.25, bz);
    bg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 1.5, 7), buoyMat));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
    bulb.position.y = 1.2; bg.add(bulb); scene.add(bg); refs.buoys.push(bg);
  });

  // --- MASSIVE 240m x 132m MAIN ISLAND ---
  const sandMat = new THREE.MeshStandardMaterial({ map: makeSandTexture(), roughness: 0.94 });
  const grassMat = new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 0.96 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7f8592, roughness: 0.95 });

  // Wide golden sandy beach belt (z: -34..+4)
  const beachFront = new THREE.Mesh(new THREE.BoxGeometry(240, 2.3, 38), sandMat);
  beachFront.position.set(0, 0.0, -15); scene.add(beachFront);
  const shoreSlope = new THREE.Mesh(new THREE.BoxGeometry(240, 0.45, 5.5), new THREE.MeshStandardMaterial({ color: 0xe6c174, roughness: 0.85 }));
  shoreSlope.position.set(0, 0.56, 3.6); shoreSlope.rotation.x = 0.24; scene.add(shoreSlope);
  // Crisp continuous shoreline foam slightly seaward of waves (no Z-fighting!)
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(244, 2.4), new THREE.MeshBasicMaterial({ color: 0xf0fdff, transparent: true, opacity: 0.82 }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(0, 0.22, 6.4); scene.add(foam);

  // Huge lush grassy island interior (z: -128..-34, 240m x 94m!)
  const grassMesh = new THREE.Mesh(new THREE.BoxGeometry(240, 2.3, 94), grassMat);
  grassMesh.position.set(0, 0.0, -81); scene.add(grassMesh);

  // Rolling decorative grassy hills behind the ruins so the land feels truly vast!
  [[-96, -118, 28, 12], [-34, -124, 32, 16], [42, -122, 30, 14], [102, -116, 26, 11]].forEach(([hx, hz, r, h]) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), new THREE.MeshStandardMaterial({ color: 0x3ea460, roughness: 0.95, flatShading: true }));
    hill.position.set(hx, h * 0.45, hz); scene.add(hill);
    regD(hill, hx, hz, r * 0.72, 4, 'mountain', 'Island Hill', 1);
  });

  // Boardwalk Promenade & Stone Trails linking every single zone!
  const woodMat = new THREE.MeshStandardMaterial({ map: makePlankTexture(false), roughness: 0.86 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: makePlankTexture(true), roughness: 0.92 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x6c4523, roughness: 0.92 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.72 });
  const pathMat = new THREE.MeshStandardMaterial({ map: makePathTexture(), roughness: 0.82 });

  const promenade = new THREE.Mesh(new THREE.BoxGeometry(208, 0.16, 5.2), woodMat);
  promenade.position.set(0, 1.21, -29); scene.add(promenade);
  // Central stone avenue leading to Arcade & Sun-Temple Ruins (starts behind spawn plaza!)
  const southPath = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.14, 62), pathMat);
  southPath.position.set(0, 1.2, -60); scene.add(southPath);
  const crossPath = new THREE.Mesh(new THREE.BoxGeometry(156, 0.12, 4.4), pathMat);
  crossPath.position.set(0, 1.19, -66); scene.add(crossPath);

  // South-Central Plaza Carpet
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 12.8, 0.15, 22), new THREE.MeshStandardMaterial({ color: 0xfff0c4, roughness: 0.85 }));
  plaza.position.set(0, 1.18, -15); scene.add(plaza);

  // Freshwater Oasis Lagoon + Decorative Footbridge (South-West!)
  const oasis = new THREE.Mesh(new THREE.CircleGeometry(13.5, 20), new THREE.MeshStandardMaterial({ color: 0x2ec4b6, roughness: 0.18, metalness: 0.22 }));
  oasis.rotation.x = -Math.PI / 2; oasis.position.set(-72, 1.2, -68); scene.add(oasis);
  const oasisRim = new THREE.Mesh(new THREE.TorusGeometry(13.6, 0.8, 6, 22), sandMat);
  oasisRim.rotation.x = Math.PI / 2; oasisRim.position.set(-72, 1.18, -68); scene.add(oasisRim);
  const oasisBridge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 29), woodMat);
  oasisBridge.position.set(-72, 1.48, -68); scene.add(oasisBridge);
  // Tropical lily pads & tiki torches around the Chill Oasis
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x38b000, roughness: 0.7 });
  [[-66, -64], [-78, -62], [-64, -73], [-80, -72], [-76, -59]].forEach(([lx, lz], i) => {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(1.1 + (i % 2) * 0.4, 10, 0.25, Math.PI * 1.85), lilyMat);
    pad.rotation.x = -Math.PI / 2; pad.position.set(lx, 1.24, lz); scene.add(pad);
  });
  [[-61, -62], [-61, -74], [-83, -62], [-83, -74]].forEach(([tx, tz]) => {
    const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.8, 6), postMat);
    tp.position.set(tx, 2.55, tz); scene.add(tp);
    const tf = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 6), new THREE.MeshBasicMaterial({ color: 0xff9f1c }));
    tf.position.set(tx, 4.25, tz); scene.add(tf);
    col.addCircle(tx, tz, 0.28, 3.8);
  });

  // --- NEW BIOME 1: VOLCANO OBSIDIAN RIDGE (NW: x -116..-56, z -120..-80) ---
  const volFloor = new THREE.Mesh(new THREE.BoxGeometry(60, 0.12, 40), new THREE.MeshStandardMaterial({ color: 0x2b2430, roughness: 0.96 }));
  volFloor.position.set(-86, 1.19, -100); scene.add(volFloor);
  const lavaMat = new THREE.MeshStandardMaterial({ color: 0xff5400, emissive: 0xff4500, emissiveIntensity: 1.35, roughness: 0.35 });
  refs.lavaMat = lavaMat;
  const lavaPool = new THREE.Mesh(new THREE.CircleGeometry(8.5, 18), lavaMat);
  lavaPool.rotation.x = -Math.PI / 2; lavaPool.position.set(-86, 1.27, -100); scene.add(lavaPool);
  col.addCircle(-86, -100, 7.6, 1.8); // Keep players from stepping deep inside molten lava
  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x3b3342, roughness: 0.92, flatShading: true });
  [
    [-106, -92, 4.4, 9.2], [-66, -90, 4.2, 8.6], [-102, -112, 5.2, 11.4],
    [-70, -112, 4.8, 10.6], [-86, -115, 6.2, 14.5], [-110, -106, 3.8, 7.4],
  ].forEach(([vx, vz, r, h]) => {
    const crag = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), basaltMat);
    crag.position.set(vx, 1.15 + h * 0.48, vz); scene.add(crag);
    col.addCircle(vx, vz, r * 0.72, h);
    regD(crag, vx, vz, r * 0.85, 4, 'mountain', 'Volcano Peak', 1);
  });
  // Glowing lava fissure vents & sign
  [[-96, -88], [-76, -88]].forEach(([vx, vz]) => {
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 1.2, 7), basaltMat);
    vent.position.set(vx, 1.75, vz); scene.add(vent);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.95, 8), lavaMat);
    glow.rotation.x = -Math.PI / 2; glow.position.set(vx, 2.38, vz); scene.add(glow);
    col.addCircle(vx, vz, 1.45, 2.5);
    regD(vent, vx, vz, 2.0, 3, 'rock', 'Lava Vent', 1);
  });
  // 3 Quest Magma Cores for Lava Geologist -> unlocks Missile Launcher!
  const coreGeo = new THREE.OctahedronGeometry(0.62, 0);
  [[-97, -96], [-75, -96], [-86, -90.5]].forEach(([cx, cz], i) => {
    const core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    core.position.set(cx, 2.4, cz);
    core.visible = false;
    scene.add(core);
    refs.magmaCores.push({ mesh: core, x: cx, z: cz, collected: false, idx: i });
  });
  const volSign = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.2, 0.2), new THREE.MeshStandardMaterial({ map: makeSignTexture('VOLCANO RIDGE', '#3b151e', '#ffbe55', 'Extra Spicy Zone') }));
  volSign.position.set(-86, 3.2, -82); scene.add(volSign);
  col.addCircle(-86, -82.18, 0.35, 3.8);
  const volPost = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.1, 6), postMat);
  volPost.position.set(-86, 2.1, -82.18); scene.add(volPost);
  regD(volSign, -86, -82, 2.8, 1, 'prop', 'Volcano Sign', 1);

  // --- NEW BIOME 2: SAKURA BLOSSOM ZEN GARDEN (West-North: x -54..-18, z -120..-76) ---
  const sakFloor = new THREE.Mesh(new THREE.BoxGeometry(36, 0.12, 44), new THREE.MeshStandardMaterial({ color: 0x9ad18b, roughness: 0.94 }));
  sakFloor.position.set(-36, 1.19, -98); scene.add(sakFloor);
  // Iconic vermilion Torii Gate (walk right through!)
  const toriiMat = new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.55 });
  const torii = new THREE.Group(); torii.position.set(-36, 1.15, -79);
  [-3.6, 3.6].forEach((tx) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 8), toriiMat);
    p.position.set(tx, 3.1, 0); torii.add(p);
    col.addCircle(-36 + tx, -79, 0.45, 6.8);
  });
  const tBeam1 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.55, 0.72), toriiMat); tBeam1.position.set(0, 6.1, 0); torii.add(tBeam1);
  const tCap = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.35, 0.95), new THREE.MeshStandardMaterial({ color: 0x221a24 })); tCap.position.set(0, 6.5, 0); torii.add(tCap);
  const tBeam2 = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.38, 0.48), toriiMat); tBeam2.position.set(0, 4.9, 0); torii.add(tBeam2);
  scene.add(torii);
  regD(torii, -36, -79, 4.4, 2, 'building', 'Torii Gate', 1);
  // Serene Koi Pond + animated swimming koi fish!
  const koiPond = new THREE.Mesh(new THREE.CircleGeometry(7.2, 18), new THREE.MeshStandardMaterial({ color: 0x48bfe3, roughness: 0.14, metalness: 0.25 }));
  koiPond.rotation.x = -Math.PI / 2; koiPond.position.set(-36, 1.27, -98); scene.add(koiPond);
  const pondRim = new THREE.Mesh(new THREE.TorusGeometry(7.35, 0.52, 6, 20), stoneMat);
  pondRim.rotation.x = Math.PI / 2; pondRim.position.set(-36, 1.28, -98); scene.add(pondRim);
  const koiColors = [0xff6b35, 0xffd166, 0xffffff, 0xff3b6b];
  for (let i = 0; i < 4; i++) {
    const kf = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 4, 6), new THREE.MeshBasicMaterial({ color: koiColors[i] }));
    kf.rotation.x = Math.PI / 2;
    scene.add(kf);
    refs.koiFish.push({ mesh: kf, cx: -36, cz: -98, r: 2.2 + i * 1.15, ang: i * 1.55, spd: (i % 2 ? 1 : -1) * (0.55 + i * 0.12) });
  }
  [[-33, -95], [-39, -101], [-32, -102]].forEach(([lx, lz]) => {
    const lotus = new THREE.Mesh(new THREE.CircleGeometry(0.85, 8, 0.2, Math.PI * 1.8), lilyMat);
    lotus.rotation.x = -Math.PI / 2; lotus.position.set(lx, 1.29, lz); scene.add(lotus);
    const flw = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffb3c6 }));
    flw.position.set(lx, 1.42, lz); scene.add(flw);
  });
  // Sculpted pink Sakura Cherry-Blossom Trees
  const sakBark = new THREE.MeshStandardMaterial({ color: 0x5c3d35, roughness: 0.92 });
  const sakPinkA = new THREE.MeshStandardMaterial({ color: 0xffb3c6, roughness: 0.85, flatShading: true });
  const sakPinkB = new THREE.MeshStandardMaterial({ color: 0xff8fab, roughness: 0.85, flatShading: true });
  [[-48, -88], [-24, -88], [-49, -106], [-23, -106], [-44, -114], [-28, -114]].forEach(([sx, sz], i) => {
    const st = new THREE.Group(); st.position.set(sx, 1.2, sz);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 4.8, 7), sakBark); tr.position.y = 2.4; st.add(tr);
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 1), i % 2 ? sakPinkA : sakPinkB); c1.scale.set(1.25, 0.72, 1.2); c1.position.set(0, 5.2, 0); st.add(c1);
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 0), sakPinkA); c2.scale.set(1.2, 0.75, 1.1); c2.position.set(1.4, 4.6, 0.6); st.add(c2);
    scene.add(st);
    col.addCircle(sx, sz, 0.58, 6.2);
    regD(st, sx, sz, 2.2, 2, 'tree', 'Sakura Tree', 1);
  });
  [[-42, -84], [-30, -84]].forEach(([lx, lz]) => {
    const ln = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.8, 0.75), stoneMat); ln.position.set(lx, 2.05, lz); scene.add(ln);
    const lb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshBasicMaterial({ color: 0xffe599 })); lb.position.set(lx, 3.1, lz); scene.add(lb);
    col.addCircle(lx, lz, 0.55, 3.6);
    regD(ln, lx, lz, 1.0, 2, 'prop', 'Stone Lantern', 1);
  });

  // --- NEW BIOME 3: FROSTY GLACIER & SNOW PEAK (NE: x +48..+116, z -120..-76) ---
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f8ff, roughness: 0.85 });
  const iceMat = new THREE.MeshStandardMaterial({ color: 0x90e0ef, roughness: 0.08, metalness: 0.35 });
  const snowFloor = new THREE.Mesh(new THREE.BoxGeometry(68, 0.14, 44), snowMat);
  snowFloor.position.set(82, 1.19, -98); scene.add(snowFloor);
  const icePond = new THREE.Mesh(new THREE.CircleGeometry(9.0, 20), iceMat);
  icePond.rotation.x = -Math.PI / 2; icePond.position.set(82, 1.28, -98); scene.add(icePond);
  // Igloo dome
  const igloo = new THREE.Group(); igloo.position.set(62, 1.22, -108);
  const igDome = new THREE.Mesh(new THREE.SphereGeometry(3.8, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), snowMat); igloo.add(igDome);
  const igDoor = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.8, 2.2), snowMat); igDoor.position.set(0, 0.9, 3.2); igloo.add(igDoor);
  const igGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.3), new THREE.MeshBasicMaterial({ color: 0xffc857 })); igGlow.position.set(0, 0.72, 4.32); igloo.add(igGlow);
  scene.add(igloo);
  col.addCircle(62, -108, 3.7, 4.8);
  regD(igloo, 62, -108, 4.2, 3, 'building', 'Snow Igloo', 1);
  // 2 Cute Snowmen
  [[96, -88], [62, -88]].forEach(([sx, sz]) => {
    const sm = new THREE.Group(); sm.position.set(sx, 1.24, sz);
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), snowMat); b1.position.y = 0.95; sm.add(b1);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), snowMat); b2.position.y = 2.15; sm.add(b2);
    const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), snowMat); b3.position.y = 3.1; sm.add(b3);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 6), new THREE.MeshBasicMaterial({ color: 0xff7b00 })); nose.rotation.x = Math.PI / 2; nose.position.set(0, 3.1, 0.55); sm.add(nose);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.65, 8), new THREE.MeshStandardMaterial({ color: 0x1e1330 })); hat.position.y = 3.78; sm.add(hat);
    scene.add(sm);
    col.addCircle(sx, sz, 1.0, 4.0);
    regD(sm, sx, sz, 1.35, 1, 'prop', 'Snowman', 1);
  });
  // Snow-capped Pine Trees
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.9, flatShading: true });
  [[54, -84], [108, -84], [55, -114], [108, -112], [98, -114], [76, -116]].forEach(([px, pz]) => {
    const pn = new THREE.Group(); pn.position.set(px, 1.2, pz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.48, 2.2, 6), postMat);
    trunk.position.set(0, 1.1, 0); pn.add(trunk);
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.2, 7), pineMat); c1.position.y = 3.6; pn.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(2.0, 3.4, 7), pineMat); c2.position.y = 5.6; pn.add(c2);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.0, 7), snowMat); cap.position.y = 6.9; pn.add(cap);
    scene.add(pn);
    col.addCircle(px, pz, 0.72, 7.6);
    regD(pn, px, pz, 2.0, 2, 'tree', 'Snow Pine', 1);
  });
  // Candy-cane striped lampposts & sign
  const candyMat = new THREE.MeshStandardMaterial({ map: makeStripeTexture('#ff3b5c', '#ffffff', 8) });
  [[74, -84], [90, -84]].forEach(([lx, lz]) => {
    const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 4.4, 8), candyMat); lp.position.set(lx, 3.4, lz); scene.add(lp);
    const lb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 7), new THREE.MeshBasicMaterial({ color: 0xdff6ff })); lb.position.set(lx, 5.7, lz); scene.add(lb);
    col.addCircle(lx, lz, 0.3, 5.6);
  });
  const snowSign = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.15, 0.2), new THREE.MeshStandardMaterial({ map: makeSignTexture('FROSTY PEAK', '#dff6ff', '#1d3557', 'Slippery Ice & Snowmen!') }));
  snowSign.position.set(82, 3.2, -79); scene.add(snowSign);
  [80.2, 83.8].forEach((sx) => {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.1, 6), postMat);
    sp.position.set(sx, 2.1, -79.16); scene.add(sp);
  });

  // --- NEW BIOME 4: NEON SYNTH DISCO PLAZA (East-Mid: x +48..+82, z -56..-36) ---
  const neonBase = new THREE.Mesh(new THREE.BoxGeometry(30, 0.14, 18), new THREE.MeshStandardMaterial({ color: 0x160f2b, roughness: 0.35, metalness: 0.6 }));
  neonBase.position.set(64, 1.19, -46); scene.add(neonBase);
  const discoCols = [0x00f5d4, 0xff2a6d, 0x9b5de5, 0xffd166, 0x4cc9f0];
  for (let gx = 0; gx < 6; gx++) {
    for (let gz = 0; gz < 4; gz++) {
      const mat = new THREE.MeshBasicMaterial({ color: discoCols[(gx + gz) % discoCols.length] });
      const tile = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.08, 2.55), mat);
      tile.position.set(57.5 + gx * 2.7, 1.28, -50.1 + gz * 2.7);
      scene.add(tile);
      refs.discoTiles.push({ mat, idx: gx * 3 + gz * 5 });
    }
  }
  // Glowing Neon Archways
  [-53.5, -38.5].forEach((az, ai) => {
    const ncol = ai === 0 ? 0x00f5d4 : 0xff2a6d;
    const nMat = new THREE.MeshBasicMaterial({ color: ncol });
    [-8.5, 8.5].forEach((dx) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.4, 0.45), nMat);
      p.position.set(64 + dx, 3.9, az); scene.add(p);
      col.addBox(64 + dx, az, 0.35, 0.35, 6.6);
    });
    const top = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.48, 0.48), nMat);
    top.position.set(64, 6.6, az); scene.add(top);
  });
  // DJ Booth + Twin Speaker Stacks
  const djDesk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 5.4), new THREE.MeshStandardMaterial({ color: 0x241046, emissive: 0x4c1d95, emissiveIntensity: 0.45 }));
  djDesk.position.set(76, 2.1, -46); scene.add(djDesk); col.addBox(76, -46, 1.4, 2.8, 3.1);
  regD(djDesk, 76, -46, 2.8, 2, 'prop', 'DJ Booth', 1);
  const djSign = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.2, 0.2), new THREE.MeshStandardMaterial({ map: makeSignTexture('NEON DISCO', '#160a2e', '#00f5d4', 'Dance Party Plaza!') }));
  djSign.position.set(76, 4.7, -46); djSign.rotation.y = -Math.PI / 2; scene.add(djSign);
  regD(djSign, 76, -46, 2.4, 1, 'prop', 'Neon Sign', 1);
  [-4.4, 4.4].forEach((dz) => {
    const spk = new THREE.Mesh(new THREE.BoxGeometry(2.0, 4.2, 2.0), new THREE.MeshStandardMaterial({ color: 0x1b1526 }));
    spk.position.set(76, 3.25, -46 + dz); scene.add(spk); col.addBox(76, -46 + dz, 1.1, 1.1, 5.4);
    regD(spk, 76, -46 + dz, 1.8, 2, 'prop', 'Disco Speaker', 1);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.1, 6, 12), new THREE.MeshBasicMaterial({ color: 0xff2a6d }));
    ring.rotation.y = Math.PI / 2; ring.position.set(74.95, 3.8, -46 + dz); scene.add(ring);
  });

  // --- EXTENDED GRAND PIER (z = -7..62) & T-END (z = 62..73) ---
  const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.55, 69), woodMat);
  mainDeck.position.set(0, 1.58, 27.5); scene.add(mainDeck);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.45, 4.7), woodMat);
  ramp.position.set(0, 1.32, -9.1); ramp.rotation.x = -0.17; scene.add(ramp);
  const endDeck = new THREE.Mesh(new THREE.BoxGeometry(33, 0.55, 11.5), woodMat);
  endDeck.position.set(0, 1.58, 67.7); scene.add(endDeck);
  const dock = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.45, 8.0), woodMat);
  dock.position.set(15.8, 1.03, 30); scene.add(dock);
  const dockRamp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 7.6), woodMat);
  dockRamp.position.set(8.0, 1.38, 30); dockRamp.rotation.z = -0.26; scene.add(dockRamp);

  // Festive String Lights & Hanging Garland Wires down the Grand Pier
  const lightCols = [0xffd166, 0xff595e, 0x06d6a0, 0x4cc9f0, 0xf15bb5];
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x261a33 });
  for (let z = 4; z <= 56; z += 13) {
    [-6.7, 6.7].forEach((x, idx) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 4.6, 6), railMat); p.position.set(x, 4.0, z); scene.add(p);
      const col = lightCols[(idx + Math.round(z)) % lightCols.length];
      const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.0 });
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 7), mat); b.position.set(x, 6.4, z); scene.add(b); refs.stringBulbs.push(mat);
    });
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-6.7, 6.25, z), new THREE.Vector3(0, 4.9, z), new THREE.Vector3(6.7, 6.25, z));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.045, 4, false), wireMat));
    for (let i = 1; i <= 5; i++) {
      const pt = curve.getPoint(i / 6);
      const col = lightCols[(i + z) % lightCols.length];
      const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.95 });
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), mat); b.position.copy(pt); scene.add(b); refs.stringBulbs.push(mat);
    }
  }

  // Decorative wooden side rails on main pier (leaving open gap at z=26..34 for the boat dock!)
  const westRail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 66), railMat);
  westRail.position.set(-6.85, 2.7, 27); scene.add(westRail);
  const eastRailA = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 31), railMat);
  eastRailA.position.set(6.85, 2.7, 9.5); scene.add(eastRailA);
  const eastRailB = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 26), railMat);
  eastRailB.position.set(6.85, 2.7, 48); scene.add(eastRailB);

  // --- ENTRANCE ARCH ---
  const arch = new THREE.Group(); arch.position.set(0, 1.85, -6.2);
  [-6.2, 6.2].forEach((x) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 6.2, 8), new THREE.MeshStandardMaterial({ map: makeStripeTexture('#ff595e', '#fff8eb', 6) }));
    p.position.set(x, 3.1, 0); arch.add(p);
    col.addCircle(x, -6.2, 0.62, 8.2);
  });
  const banner = new THREE.Mesh(new THREE.BoxGeometry(12.6, 2.1, 0.45), new THREE.MeshStandardMaterial({ map: makeSignTexture('SUNNY PIER CARNIVAL', '#fff8eb', '#d6363c', 'Chill Beach · Haunted Isles') }));
  banner.position.set(0, 6.1, 0); arch.add(banner); scene.add(arch);
  regD(arch, 0, -6.2, 6.4, 3, 'building', 'Pier Arch', 1);

  // --- GIANT BRASS FOG BELL (z = 68.5) ---
  const bellArch = new THREE.Group(); bellArch.position.set(0, 1.85, 68.5);
  [-2.8, 2.8].forEach((x) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.58, 5.6, 0.58), postMat); p.position.set(x, 2.8, 0); bellArch.add(p);
    col.addBox(x, 68.5, 0.36, 0.36, 7.6);
  });
  const cross = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.55, 0.65), postMat); cross.position.set(0, 5.45, 0); bellArch.add(cross);
  const bellSign = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.2, 0.18), new THREE.MeshStandardMaterial({ map: makeSignTexture('DO NOT RING', '#ffd166', '#221633', 'Calls the Big Wet Noodle') }));
  bellSign.position.set(0, 6.4, 0); bellArch.add(bellSign);
  const bellPivot = new THREE.Group(); bellPivot.position.set(0, 5.15, 0);
  const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 1.32, 1.65, 12), new THREE.MeshStandardMaterial({ color: 0xffc83b, metalness: 0.72, roughness: 0.24, emissive: 0x6b4300, emissiveIntensity: 0.4 }));
  bellBody.position.y = -1.1; bellPivot.add(bellBody); bellArch.add(bellPivot); scene.add(bellArch); refs.bellPivot = bellPivot;

  // --- CARNIVAL & RESORT LANDMARKS ---
  // Ferris Wheel (solid base center + side support legs)
  col.addBox(-22, -24, 3.2, 2.4, 2.5);
  // Spinning Carousel
  col.addCircle(21, -24, 4.3, 2.0);
  // Pier Arcade
  col.addBox(0, -48, 4.7, 2.5, 6.2);
  // Ancient Sun-Temple pillars + central altar
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    col.addCircle(Math.cos(a) * 11.5, -92 + Math.sin(a) * 9.5, 0.85, 7.5);
  }
  col.addBox(0, -92, 2.35, 1.65, 2.65);
  // East Park Gazebo pillars (walk inside freely between pillars!)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    col.addCircle(74 + Math.cos(a) * 4.8, -68 + Math.sin(a) * 4.8, 0.3, 5.8);
  }
  // Booths, Statues, Tents, Tanks, Bars, Crates, Shacks, Lighthouse, Gravestones!
  col.addBox(-9.5, -13, 1.35, 0.9, 3.2);       // Cotton Candy Cart
  col.addBox(10, -12.5, 2.3, 1.5, 4.2);        // Calamari Dog Stand
  col.addCircle(-18, -9, 2.3, 2.85);           // Golden Lobster Pedestal (jumpable!)
  col.addCircle(22, -14, 3.4, 5.6);            // Fortune Teller Tent
  col.addBox(20, -5.5, 1.75, 1.45, 3.9);       // Dunk Tank glass
  col.addBox(-22, -1.5, 1.9, 1.9, 3.4, 'sandcastle'); // Sandcastle (removed when smashed!)
  col.addCircle(-12.2, -3.5, 0.28, 3.2);       // Limbo post L
  col.addCircle(-8.8, -3.5, 0.28, 3.2);        // Limbo post R
  col.addBox(-38, -46, 3.0, 1.2, 2.9);         // Tiki Bar counter
  col.addCircle(-33.2, -43.5, 1.15, 2.2);      // Campfire stone ring
  col.addCircle(51.8, -18, 0.25, 4.4);         // Volleyball post L
  col.addCircle(60.2, -18, 0.25, 4.4);         // Volleyball post R
  col.addCircle(-82, -18, 4.3, 6.2);           // Haunted Mirror Tent
  col.addCircle(-158, 12, 3.9, 24);            // Haunted Lighthouse Tower
  col.addBox(-140, 10, 0.75, 0.35, 3.8);       // Gravestones
  col.addBox(-142, -18, 0.75, 0.35, 3.8);
  col.addBox(-164, -18, 0.75, 0.35, 3.8);
  col.addBox(-138, -2, 0.75, 0.35, 3.8);
  col.addBox(160, 12, 3.8, 3.6, 6.8);          // Leaning Cursed Shack
  // Wooden Crates (jumpable!)
  col.addBox(-4.8, 5.2, 0.62, 0.62, 2.95);
  col.addBox(-5.6, 6.4, 0.54, 0.54, 2.85);
  // String light poles along pier
  for (let z = 4; z <= 56; z += 13) {
    col.addCircle(-6.7, z, 0.25, 6.6);
    col.addCircle(6.7, z, 0.25, 6.6);
  }
  // Beach umbrella poles
  [[-15, -3], [6, -2.2], [26, -1.2], [74, -8], [-48, -4], [-98, -2], [98, -2]].forEach(([ux, uz]) => col.addCircle(ux, uz, 0.22, 4.5));

  // Decorative Grassy Hills? Keep them outside playable paths & solid
  [[-96, -118, 22, 12], [-34, -124, 26, 16], [42, -122, 24, 14], [102, -116, 20, 11]].forEach(([hx, hz, r, h]) => {
    col.addCircle(hx, hz, r * 0.55, h);
  });

  // Ferris Wheel
  const fg = new THREE.Group(); fg.position.set(-22, 1.15, -24); fg.rotation.y = 0.5;
  [-1.9, 1.9].forEach((zOff) => [-3.2, 3.2].forEach((xt) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.44, 13.5, 6), railMat);
    leg.position.set(xt * 0.55, 6.2, zOff); leg.rotation.z = xt > 0 ? 0.26 : -0.26; fg.add(leg);
  }));
  const wp = new THREE.Group(); wp.position.set(0, 12.2, 0);
  wp.add(new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.3, 6, 22), new THREE.MeshStandardMaterial({ color: 0xff595e })));
  const gCols = [0xffd166, 0x06d6a0, 0x4cc9f0, 0xf15bb5, 0xff9f1c, 0x9b5de5];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 18.4, 4), railMat); sp.rotation.z = a; wp.add(sp);
    const gp = new THREE.Group(); gp.position.set(Math.cos(a) * 9.2, Math.sin(a) * 9.2, 0);
    const car = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 2.0), new THREE.MeshStandardMaterial({ color: gCols[i % gCols.length] }));
    car.position.y = -0.95; gp.add(car); wp.add(gp); refs.ferrisGondolas.push(gp);
  }
  fg.add(wp); refs.ferrisWheel = wp;
  const fDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.38, 4.4), new THREE.MeshStandardMaterial({ color: 0xffd166 }));
  fDeck.position.set(3.2, 0.2, 6.2); fg.add(fDeck); refs.ferrisDeck = fDeck; scene.add(fg);
  regD(fg, -22, -24, 6.8, 3, 'building', 'Ferris Wheel', 1);

  // Spinning Carousel
  const carG = new THREE.Group(); carG.position.set(21, 1.15, -24);
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.0, 0.55, 14), new THREE.MeshStandardMaterial({ color: 0xffe082 })); cBase.position.y = 0.28; carG.add(cBase);
  const cPivot = new THREE.Group(); carG.add(cPivot);
  const cPole = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 5.0, 8), railMat); cPole.position.y = 2.6; cPivot.add(cPole);
  const cTop = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.6, 12), new THREE.MeshStandardMaterial({ map: makeStripeTexture('#ff595e', '#fff8eb', 10) })); cTop.position.y = 6.0; cPivot.add(cTop);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.5, 5), new THREE.MeshStandardMaterial({ color: 0xffc83b })); pole.position.set(Math.cos(a) * 3.6, 2.8, Math.sin(a) * 3.6); cPivot.add(pole);
    const horse = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 4, 6), new THREE.MeshStandardMaterial({ color: gCols[i % gCols.length] }));
    horse.rotation.z = Math.PI / 2; horse.position.set(Math.cos(a) * 3.6, 1.7 + Math.sin(i * 2) * 0.3, Math.sin(a) * 3.6); cPivot.add(horse);
  }
  scene.add(carG); refs.carouselPivot = cPivot;
  regD(carG, 21, -24, 5.2, 3, 'building', 'Carousel', 1);

  // Arcade & Ancient Sun-Temple Ruins
  const arc = new THREE.Group(); arc.position.set(0, 1.15, -48);
  const arcBox = new THREE.Mesh(new THREE.BoxGeometry(9.2, 4.8, 4.8), new THREE.MeshStandardMaterial({ color: 0x3a0ca3 })); arcBox.position.y = 2.4; arc.add(arcBox);
  const arcSign = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.45, 0.25), new THREE.MeshStandardMaterial({ map: makeSignTexture('PIER ARCADE', '#1a1130', '#4cc9f0', 'Haunted High Scores') }));
  arcSign.position.set(0, 5.5, 2.45); arc.add(arcSign); scene.add(arc);
  regD(arc, 0, -48, 5.4, 3, 'building', 'Pier Arcade', 1);

  const ruinG = new THREE.Group(); ruinG.position.set(0, 1.15, -92);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const h = 3.6 + (i % 3) * 2.2;
    const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, h, 8), stoneMat);
    colMesh.position.set(Math.cos(a) * 11.5, h / 2, Math.sin(a) * 9.5); ruinG.add(colMesh);
    regD(colMesh, Math.cos(a) * 11.5, -92 + Math.sin(a) * 9.5, 1.35, 3, 'rock', 'Ruins Pillar', 1);
  }
  const altar = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.5, 3.2), stoneMat); altar.position.y = 0.75; ruinG.add(altar);
  const sunCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f1c, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.4 }));
  sunCrystal.position.set(0, 4.2, 0); ruinG.add(sunCrystal); refs.sunCrystal = sunCrystal;
  scene.add(ruinG);

  // East Park Gazebo Overlook
  const gaz = new THREE.Group(); gaz.position.set(74, 1.15, -68);
  gaz.add(new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.4, 0.5, 8), woodMat));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.4, 6), railMat); p.position.set(Math.cos(a) * 4.8, 2.2, Math.sin(a) * 4.8); gaz.add(p);
  }
  const gRoof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 2.8, 8), new THREE.MeshStandardMaterial({ color: 0x06d6a0 })); gRoof.position.y = 5.6; gaz.add(gRoof);
  scene.add(gaz);
  regD(gaz, 74, -68, 6.2, 3, 'building', 'Park Gazebo', 1);

  // Cotton Candy, Calamari Dogs, Lobster, Fortune, Dunk Tank, Sandcastle, Limbo, Trampoline
  const cc = new THREE.Group(); cc.position.set(-9.5, 1.15, -13);
  const ccB = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 1.7), new THREE.MeshStandardMaterial({ map: makeStripeTexture('#ff595e', '#fff8eb', 6) })); ccB.position.y = 0.85; cc.add(ccB);
  const ccA = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.1, 7), new THREE.MeshStandardMaterial({ color: 0xff99c8 })); ccA.position.y = 3.25; cc.add(ccA);
  const cCloud = new THREE.Group(); cCloud.position.set(0, 2.35, 0);
  cCloud.add(new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 7), new THREE.MeshStandardMaterial({ color: 0xff70a6 })));
  const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.52, 8, 7), new THREE.MeshStandardMaterial({ color: 0x70d6ff })); p2.position.set(0.42, 0.2, 0.15); cCloud.add(p2); cc.add(cCloud); refs.candyCloud = cCloud; scene.add(cc);
  regD(cc, -9.5, -13, 2.2, 2, 'prop', 'Cotton Candy Booth', 1);

  const cd = new THREE.Group(); cd.position.set(10, 1.15, -12.5); cd.rotation.y = -0.25;
  const cdB = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.3, 2.8), new THREE.MeshStandardMaterial({ map: makeStripeTexture('#06d6a0', '#fff8eb', 6) })); cdB.position.y = 1.15; cd.add(cdB);
  const cdR = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.45, 3.6), new THREE.MeshStandardMaterial({ color: 0xff595e })); cdR.position.y = 3.2; cd.add(cdR);
  const cdSign = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.1, 0.2), new THREE.MeshStandardMaterial({ map: makeSignTexture('CALAMARI DOGS', '#ffd166', '#221633', 'Now w/ Sprinkles!') })); cdSign.position.set(0, 4.1, 1.3); cd.add(cdSign);
  const dog = new THREE.Group(); dog.position.set(0, 5.65, 0);
  dog.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.8, 6), new THREE.MeshStandardMaterial({ color: 0xe6ccb2 })));
  const dCore = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.2, 5, 10), new THREE.MeshStandardMaterial({ color: 0xf4a261 }));
  dCore.position.y = 0.6; dog.add(dCore);
  [0xff595e, 0x06d6a0, 0x4cc9f0, 0xf15bb5, 0xffffff].forEach((sc, i) => {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.12), new THREE.MeshBasicMaterial({ color: sc }));
    const a = i * 1.25; sp.position.set(Math.cos(a) * 0.42, 0.25 + i * 0.18, Math.sin(a) * 0.42); sp.rotation.z = 0.5; dog.add(sp);
  });
  cd.add(dog); refs.cornDogSign = dog; scene.add(cd);
  regD(cd, 10, -12.5, 2.8, 2, 'prop', 'Calamari Stand', 1);

  const lobG = new THREE.Group(); lobG.position.set(-18, 1.15, -9);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 1.7, 9), railMat); ped.position.y = 0.85; lobG.add(ped);
  const lobModel = new THREE.Group(); lobModel.position.y = 2.55;
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc83b, metalness: 0.72, roughness: 0.24 });
  const lBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 1.8, 6, 10), gold); lBody.rotation.z = Math.PI * 0.35; lobModel.add(lBody);
  const lTail = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.2, 6), gold); lTail.position.set(-1.35, -0.55, 0); lTail.rotation.z = Math.PI * 0.68; lobModel.add(lTail);
  [-0.95, 0.95].forEach((zo) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.4, 6), gold); arm.position.set(0.95, 0.65, zo * 0.75); arm.rotation.x = zo > 0 ? 0.55 : -0.55; lobModel.add(arm);
    const claw = new THREE.Mesh(new THREE.SphereGeometry(0.52, 8, 7), gold); claw.scale.set(1.35, 0.82, 0.85); claw.position.set(1.15, 1.35, zo * 1.15); lobModel.add(claw);
  });
  const lCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.4, 6), new THREE.MeshStandardMaterial({ color: 0xff595e }));
  lCrown.position.set(0.85, 1.2, 0); lobModel.add(lCrown);
  lobG.add(lobModel); refs.lobsterGroup = lobModel; scene.add(lobG);
  regD(lobG, -18, -9, 2.6, 3, 'rock', 'Golden Lobster', 1);

  const ft = new THREE.Group(); ft.position.set(22, 1.15, -14); ft.rotation.y = -0.55;
  const fBody = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 3.2, 8), new THREE.MeshStandardMaterial({ map: makeStripeTexture('#6d28d9', '#f59e0b', 8) })); fBody.position.y = 1.6; ft.add(fBody);
  const fRoof = new THREE.Mesh(new THREE.ConeGeometry(4.0, 2.8, 8), new THREE.MeshStandardMaterial({ color: 0x4c1d95 })); fRoof.position.y = 4.6; ft.add(fRoof);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 10), new THREE.MeshStandardMaterial({ color: 0x80ffdb, emissive: 0x48bfe3, emissiveIntensity: 1.0 })); orb.position.set(0, 1.9, 3.6); ft.add(orb); refs.crystalBall = orb; scene.add(ft);
  regD(ft, 22, -14, 3.9, 3, 'building', 'Fortune Tent', 1);

  const dt = new THREE.Group(); dt.position.set(20, 1.15, -5.5); dt.rotation.y = -0.35;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 2.6), new THREE.MeshStandardMaterial({ color: 0x4cc9f0, transparent: true, opacity: 0.55 })); glass.position.y = 1.1; dt.add(glass);
  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 1.4), new THREE.MeshStandardMaterial({ color: 0xffd166 })); plank.position.set(0, 2.7, 0); dt.add(plank); refs.dunkPlank = plank;
  const dBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.28, 10), new THREE.MeshStandardMaterial({ color: 0xff3b3b, emissive: 0x800000 })); dBtn.position.set(2.35, 0.14, 1.6); dt.add(dBtn); refs.dunkButton = dBtn; scene.add(dt);
  regD(dt, 20, -5.5, 2.5, 2, 'prop', 'Dunk Tank', 1);

  const sc = new THREE.Group(); sc.position.set(-22, 1.12, -1.5);
  const keep = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 3.2), sandMat); keep.position.y = 0.9; sc.add(keep);
  [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].forEach(([tx, tz]) => { const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 2.8, 7), sandMat); tw.position.set(tx, 1.4, tz); sc.add(tw); });
  scene.add(sc); refs.sandcastle = sc;
  const ruins = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8, 0), sandMat); ruins.scale.set(1.8, 0.35, 1.6); ruins.position.set(-22, 1.25, -1.5); ruins.visible = false; scene.add(ruins); refs.sandcastleRuins = ruins;

  const limbo = new THREE.Group(); limbo.position.set(-10.5, 1.12, -3.5);
  [-1.7, 1.7].forEach((x) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.0, 6), postMat); s.position.set(x, 1.0, 0); limbo.add(s); });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.9, 6), new THREE.MeshStandardMaterial({ color: 0xffd166 })); pole.rotation.z = Math.PI / 2; pole.position.y = 1.42; limbo.add(pole); refs.limboPole = pole; scene.add(limbo);

  const tr = new THREE.Group(); tr.position.set(34, 1.15, -6);
  const trF = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.22, 6, 16), new THREE.MeshStandardMaterial({ color: 0xff595e })); trF.rotation.x = Math.PI / 2; trF.position.y = 0.72; tr.add(trF);
  const trP = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.18, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0xffd166 })); trP.position.y = 0.72; tr.add(trP); refs.trampPad = trP; scene.add(tr);

  // Tiki Bar + Campfire
  const tiki = new THREE.Group(); tiki.position.set(-38, 1.15, -46);
  const tkBar = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.6, 2.2), new THREE.MeshStandardMaterial({ color: 0xa47148 })); tkBar.position.y = 0.8; tiki.add(tkBar);
  const tkRoof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0xd4a373 })); tkRoof.position.y = 4.2; tiki.add(tkRoof);
  [[-2.4, -0.8], [2.4, -0.8], [-2.4, 0.8], [2.4, 0.8]].forEach(([px, pz]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 6), postMat); p.position.set(px, 1.9, pz); tiki.add(p); });
  const tkSign = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.9, 0.18), new THREE.MeshStandardMaterial({ map: makeSignTexture('CHILL TIKI BAR', '#06d6a0', '#221633', 'Zero Stress Zone') })); tkSign.position.set(0, 3.05, 1.25); tiki.add(tkSign);
  const pit = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.25, 6, 10), new THREE.MeshStandardMaterial({ color: 0x6c757d })); pit.rotation.x = Math.PI / 2; pit.position.set(4.8, 0.2, 2.5); tiki.add(pit);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.6, 7), new THREE.MeshBasicMaterial({ color: 0xff7b00 })); flame.position.set(4.8, 0.9, 2.5); tiki.add(flame); refs.campfireFlame = flame; scene.add(tiki);
  regD(tiki, -38, -46, 3.6, 2, 'building', 'Tiki Bar', 1);

  // Volleyball Court
  const vb = new THREE.Group(); vb.position.set(56, 1.15, -18);
  [-4.2, 4.2].forEach((x) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 6), railMat); p.position.set(x, 1.6, 0); vb.add(p); });
  const net = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.3, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })); net.position.set(0, 2.35, 0); vb.add(net);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff8eb })); ball.position.set(0, 3.2, 0.8); vb.add(ball); refs.volleyball = ball; scene.add(vb);
  regD(vb, 56, -18, 4.4, 2, 'prop', 'Volleyball Net', 1);

  // --- 3 HAUNTED ZONES + RITUAL SKY BEAMS ---
  function makeBeam(x, z, col) {
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 3.0, 28, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
    );
    b.position.set(x, 14, z); scene.add(b); return b;
  }

  // Haunted Tent (-82, -18) + Offering Ritual (-82, -10)
  const hTent = new THREE.Group(); hTent.position.set(-82, 1.15, -18);
  const htBody = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 4.6, 8), new THREE.MeshStandardMaterial({ map: makeStripeTexture('#1f122b', '#4d194d', 8) })); htBody.position.y = 2.3; hTent.add(htBody);
  const htRoof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3.5, 8), new THREE.MeshStandardMaterial({ color: 0x160a24 })); htRoof.position.y = 6.1; hTent.add(htRoof);
  const htSign = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.15, 0.2), new THREE.MeshStandardMaterial({ map: makeSignTexture('HAUNTED TENT', '#160a24', '#ff2a6d', 'Do Not Blink') })); htSign.position.set(0, 4.4, 4.3); hTent.add(htSign);
  [-0.5, 0.5].forEach((ex) => { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), new THREE.MeshBasicMaterial({ color: 0x39ff14 })); eye.position.set(ex, 1.9, 4.35); hTent.add(eye); refs.tentEyes.push(eye); });
  scene.add(hTent);
  regD(hTent, -82, -18, 4.8, 3, 'building', 'Haunted Tent', 1);
  const tentCircle = makeRitualCircle('#39ff14'); tentCircle.position.set(-82, 1.24, -10); scene.add(tentCircle); refs.rituals.tent = tentCircle;
  refs.ritualBeams.tent = makeBeam(-82, -10, 0x39ff14);

  // West Haunted Lighthouse Island (-176..-128) + Tide Ritual (-148, -4)
  const wBridge = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.55, 12.2), darkWoodMat); wBridge.position.set(-124, 1.1, -12); scene.add(wBridge);
  const wIsland = new THREE.Mesh(new THREE.BoxGeometry(48, 2.8, 62), stoneMat); wIsland.position.set(-152, 0.1, -3); scene.add(wIsland);
  const lh = new THREE.Group(); lh.position.set(-158, 1.5, 12);
  const lhTower = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 4.0, 22, 10), new THREE.MeshStandardMaterial({ map: makeStripeTexture('#d62828', '#e5e5e5', 6) })); lhTower.position.y = 11; lh.add(lhTower);
  const lhTop = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.0, 10), new THREE.MeshStandardMaterial({ color: 0x1d1626 })); lhTop.position.y = 23.5; lh.add(lhTop);
  const beamPivot = new THREE.Group(); beamPivot.position.y = 21;
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(7.5, 40, 12, 1, true), beamMat); beam.rotation.z = Math.PI / 2; beam.position.x = 20; beamPivot.add(beam);
  lh.add(beamPivot); refs.lighthouseBeam = beamPivot; refs.lighthouseBeamMat = beamMat; scene.add(lh);
  regD(lh, -158, 12, 4.6, 3, 'building', 'Haunted Lighthouse', 1);
  [[-140, 10], [-142, -18], [-164, -18], [-138, -2]].forEach(([gx, gz]) => { const g = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.2, 0.42), stoneMat); g.position.set(gx, 2.5, gz); g.rotation.z = (Math.random() - 0.5) * 0.24; scene.add(g); regD(g, gx, gz, 1.3, 3, 'rock', 'Gravestone', 1); });
  const tideCircle = makeRitualCircle('#00f5d4'); tideCircle.position.set(-148, 1.58, -4); scene.add(tideCircle); refs.rituals.tide = tideCircle;
  refs.ritualBeams.tide = makeBeam(-148, -4, 0x00f5d4);

  // East Cursed Dock & Chapel Island (+128..+176) + Candle Ritual (148, -2)
  const eBridge = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.55, 12.2), darkWoodMat); eBridge.position.set(124, 1.04, -11); scene.add(eBridge);
  const eDock = new THREE.Mesh(new THREE.BoxGeometry(48, 1.1, 58), darkWoodMat); eDock.position.set(152, 0.8, -1); scene.add(eDock);
  const shack = new THREE.Group(); shack.position.set(160, 1.35, 12); shack.rotation.y = -0.35; shack.rotation.z = 0.08;
  shack.add(new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.8, 6.8), darkWoodMat));
  const sRoof = new THREE.Mesh(new THREE.ConeGeometry(6.0, 3.0, 4), new THREE.MeshStandardMaterial({ color: 0x261d29 })); sRoof.position.y = 4.4; sRoof.rotation.y = Math.PI / 4; shack.add(sRoof); scene.add(shack);
  regD(shack, 160, 12, 4.6, 3, 'building', 'Cursed Shack', 1);
  const candleCircle = makeRitualCircle('#ff595e'); candleCircle.position.set(148, 1.44, -2); scene.add(candleCircle); refs.rituals.candle = candleCircle;
  refs.ritualBeams.candle = makeBeam(148, -2, 0xff595e);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const cx = 148 + Math.cos(a) * 3.1, cz = -2 + Math.sin(a) * 3.1;
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.25, 6), new THREE.MeshStandardMaterial({ color: 0xfff5e4 })); wax.position.set(cx, 1.95, cz); scene.add(wax);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffa600 })); fl.position.set(cx, 2.75, cz); fl.scale.set(0.8, 1.6, 0.8); fl.visible = false; scene.add(fl); refs.candleFlames.push(fl);
  }

  // Crates hiding baby
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xa47148 });
  [[-4.8, 2.4, 5.2, 1.1], [-5.6, 2.35, 6.4, 0.95]].forEach(([x, y, z, s]) => { const cr = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), crateMat); cr.position.set(x, y, z); scene.add(cr); regD(cr, x, z, 0.9, 1, 'prop', 'Wooden Crate', 1); });

  // Active target pulsing ground highlight ring!
  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(2.0, 2.55, 24),
    new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.visible = false;
  scene.add(targetRing);
  refs.targetRing = targetRing;

  // Beach Umbrellas
  [[-15, -3, 0xff595e], [6, -2.2, 0x06d6a0], [26, -1.2, 0x4cc9f0], [74, -8, 0xffd166], [-48, -4, 0xf15bb5], [-98, -2, 0x06d6a0], [98, -2, 0xff595e]].forEach(([x, z, col]) => {
    const ug = new THREE.Group(); ug.position.set(x, 1.1, z);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 5), railMat); p.position.y = 1.6; ug.add(p);
    const top = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.9, 8), new THREE.MeshStandardMaterial({ color: col })); top.position.y = 3.1; ug.add(top); scene.add(ug);
    regD(ug, x, z, 1.8, 1, 'prop', 'Beach Umbrella', 1);
  });

  // Ghost fireflies
  const ffMat = new THREE.MeshBasicMaterial({ color: 0x80ffdb });
  for (let i = 0; i < 24; i++) {
    const zone = i < 8 ? [-148, -4] : i < 16 ? [148, -2] : [-82, -12];
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), ffMat);
    m.position.set(zone[0] + (Math.random() - 0.5) * 24, 2.2 + Math.random() * 4.5, zone[1] + (Math.random() - 0.5) * 24);
    m.userData = { bx: m.position.x, by: m.position.y, bz: m.position.z, ph: i * 1.3 };
    scene.add(m); refs.fireflies.push(m);
  }

  return refs;
}

// Scatter real imported SimpleNaturePack FBX models across the huge island!
export function populateImportedNature(refs, models) {
  if (!models || !models.cloneNature) return 0;
  refs.natureGroup.clear();
  refs.colliders.clearByTag('nature');
  refs.destructibles = refs.destructibles.filter((d) => !d.isNature);
  let placed = 0;
  const add = (name, x, z, h, rotY = 0, colRadius = 0, colTop = 0, tier = 2, kind = 'tree') => {
    const m = models.cloneNature(name, h);
    if (!m) return;
    const g = getGroundHeight(x, z);
    const yBase = g.surface === 'water' ? 1.15 : g.y;
    m.position.set(x, yBase, z);
    m.rotation.y = rotY;
    refs.natureGroup.add(m);
    if (colRadius > 0) refs.colliders.addCircle(x, z, colRadius, yBase + colTop, '', 'nature');
    refs.destructibles.push({
      id: `nat_${placed}`,
      obj: m, x, z, y: yBase, r: Math.max(1.2, colRadius * 2.1),
      tier, kind, name, hp: 1, maxHp: 1, isNature: true,
      destroyed: false, topple: null,
      origPos: m.position.clone(), origRot: m.rotation.clone(), origScale: m.scale.clone(),
    });
    placed++;
  };

  const trees = ['Tree_01', 'Tree_02', 'Tree_03', 'Tree_04', 'Tree_05'];
  const treeSpots = [
    [-108, -48], [-96, -54], [-54, -44], [-18, -104], [18, -104], [40, -96],
    [108, -46], [98, -52], [44, -52],
    [-26, -68], [26, -66], [-96, -20], [96, -20], [108, -68], [-110, -72],
    [-144, 20], [-168, -22], [142, 20], [166, -20],
  ];
  treeSpots.forEach(([x, z], i) => add(trees[i % trees.length], x, z, 7.5 + (i % 4) * 1.6, i * 1.1, 0.72, 9.0, 2, 'tree'));

  [[-46, -42], [-28, -58], [32, -48], [86, -48], [-88, -62], [88, -62], [-16, -78], [16, -78]].forEach(([x, z], i) => add(i % 2 ? 'Bush_01' : 'Bush_02', x, z, 2.2 + (i % 2) * 0.5, i * 0.9, 0.9, 2.0, 1, 'prop'));
  [[-114, -14], [-136, -24], [-168, 16], [134, -22], [168, 22], [-56, -78], [52, -88], [-106, -8]].forEach(([x, z], i) => add(['Rock_01', 'Rock_02', 'Rock_04'][i % 3], x, z, 2.4 + (i % 3) * 0.8, i * 0.7, 1.35, 2.6, 3, 'rock'));
  [[-24, -44], [24, -44], [-58, -54], [58, -54], [-12, -62], [12, -62], [-44, -84], [44, -84]].forEach(([x, z], i) => add('Flowers_01', x, z, 0.9, i * 1.3, 0, 0, 1, 'prop'));
  [[-86, -12], [-78, -24], [-142, -8], [-154, -12], [142, -6], [154, 4]].forEach(([x, z], i) => add('Mushroom_01', x, z, 1.0, i * 0.8, 0, 0, 1, 'prop'));
  [[-70, -24], [-134, 8], [138, 12], [-30, -82]].forEach(([x, z], i) => add('Stump_01', x, z, 1.3, i, 0.65, 1.3, 2, 'prop'));
  return placed;
}

export function createNPCs3D(scene, models = null) {
  // 38 lively, visually distinct NPCs across ALL 9 environments — strolling routes, wandering, jogging, skating & dancing!
  const specs = [
    // --- Carnival Plaza & Booths ---
    { pos: [-9.5, 1.15, -15.2], yaw: Math.PI, glb: 'michelle', tint: 0xff70a6, tintMix: 0.25, role: 'dance', behavior: 'dance', panicable: true, name: 'Samba Vendor', line: 'Try the giant pink cotton candy — I literally can’t stop dancing!' },
    { pos: [10.4, 1.15, -15.8], yaw: Math.PI, glb: 'cesium', role: 'idle', behavior: 'idle', panicable: true, name: 'Calamari Chef', line: 'Rainbow sprinkles on fried calamari! Local legend!' },
    { pos: [22, 1.15, -10.8],   yaw: Math.PI + 0.5, glb: 'alicia', role: 'wave', behavior: 'wave', panicable: false, name: 'Alicia (Anime Mystic)', line: 'Three rituals wake the Kraken… and behind the darkest far-northwest volcano crag sleeps the Universe Blaster!' },
    { pos: [20, 3.9, -5.5],     yaw: Math.PI + 0.35, glb: null, shirt: 0xffd166, pants: 0xff595e, hat: 'clown', role: 'clown', behavior: 'idle', panicable: false, name: 'Grumpy Clown', line: 'Don’t you dare touch that red button!' },
    { pos: [-13.5, 1.12, -3.5], yaw: Math.PI, glb: 'xbot', tint: 0x06d6a0, tintMix: 0.55, role: 'dance', behavior: 'dance', panicable: true, name: 'Cyber Dancer', line: 'How low can you go? Not through the pole!' },
    { pos: [-7.5, 1.12, -3.5],  yaw: Math.PI, glb: 'michelle', tint: 0x4cc9f0, tintMix: 0.28, role: 'dance', behavior: 'dance', panicable: true, name: 'Michelle', line: 'Best sunny samba vibes on the coast!' },
    { pos: [-4.5, 1.85, 6.2],   yaw: Math.PI, glb: null, shirt: 0xfff8eb, pants: 0x90dbf4, scale: 0.48, role: 'baby', behavior: 'idle', panicable: false, name: 'Suspicious Baby', line: 'Goo goo ga ga (translates to: ring the bell).' },
    { pos: [0, 1.15, -21],      glb: null, shirt: 0xff9f1c, pants: 0x3a86ff, hat: 'cap', scale: 0.72, behavior: 'circle', cx: 0, cz: -17, r: 7.5, speed: 5.4, panicable: true, name: 'Zoomy Kid', line: 'BETCHA CAN’T CATCH ME! Check out the Neon Disco east!' },

    // --- Grand Pier Strollers & Joggers ---
    { pos: [-3.4, 1.85, 16],    yaw: Math.PI, glb: 'robot', tint: 0x00bbf9, tintMix: 0.48, role: 'wave', behavior: 'route', route: [[-3.4, 8], [-3.4, 38], [-3.4, 56], [-3.4, 24]], speed: 3.1, pause: 1.6, panicable: true, name: 'Buddy Bot', line: 'BEEP! Have you seen the giant bell at the end of the pier?' },
    { pos: [3.2, 1.85, 34],     yaw: Math.PI, glb: 'soldier', tint: 0xffbe0b, tintMix: 0.3, role: 'idle', behavior: 'route', route: [[3.2, 16], [3.2, 48], [3.2, 34]], speed: 3.4, pause: 1.2, panicable: true, name: 'Sgt. Vacation', line: 'Escape speedboat is parked right down that side dock!' },
    { pos: [0.5, 1.85, 50],     glb: null, shirt: 0xf15bb5, pants: 0x1d3557, hat: 'sun', shades: true, hairStyle: 'waves', behavior: 'route', route: [[1.6, 56], [-1.6, 4], [1.6, 28]], speed: 2.6, pause: 2.2, panicable: true, name: 'Pier Tourist', line: 'Best sunset view on the whole archipelago!' },
    { pos: [-1.4, 1.85, 22],    glb: 'xbot', tint: 0xff595e, tintMix: 0.58, scale: 0.96, behavior: 'jog', route: [[-1.6, -18], [-1.6, 58], [1.8, 58], [1.8, -18]], speed: 6.4, pause: 0.2, panicable: true, name: 'Pier Sprinter', line: 'Cardio day! Four laps before the Kraken wakes!' },

    // --- Sunny Beach & Boardwalk Promenade (constant bustling motion!) ---
    { pos: [-20.0, 1.12, -1.2], yaw: Math.PI, glb: null, shirt: 0x4cc9f0, pants: 0xffbe0b, scale: 0.72, role: 'idle', behavior: 'wander', roamR: 4.0, speed: 2.2, pause: 1.8, panicable: true, name: 'Sand Architect', line: 'Took me 4 hours to build this castle!' },
    { pos: [-23.8, 1.12, 0.2],  yaw: Math.PI, glb: null, shirt: 0xf15bb5, pants: 0x8338ec, scale: 0.68, hairStyle: 'waves', role: 'idle', behavior: 'wander', roamR: 3.5, speed: 2.4, pause: 2.0, panicable: true, name: 'Castle Guard', line: 'Please watch your step!' },
    { pos: [12, 1.05, -2.5],    yaw: Math.PI, glb: 'astronaut', role: 'wave', behavior: 'wander', roamR: 10, speed: 2.7, pause: 1.8, panicable: true, name: 'Beach Astronaut', line: 'Psst! Someone stashed an Arcade Pistol right behind the purple Fortune Tent!' },
    { pos: [-38, 1.15, -29],    glb: null, shirt: 0x06d6a0, pants: 0x264653, hat: 'sun', shades: true, behavior: 'route', route: [[-88, -29], [-32, -29], [28, -29], [88, -29], [28, -29], [-32, -29]], speed: 3.5, pause: 0.9, panicable: true, name: 'Promenade Walker', line: 'This boardwalk connects the whole island from coast to coast!' },
    { pos: [42, 1.15, -28],     glb: 'cesium', tint: 0xffd166, tintMix: 0.35, behavior: 'route', route: [[92, -29], [-40, -29], [12, -29]], speed: 3.2, pause: 1.0, panicable: true, name: 'Coast Explorer', line: 'Wait until you see the Volcano, Sakura Garden, and Snow Peak north!' },
    { pos: [-28, 1.15, -7],     glb: null, shirt: 0xff595e, pants: 0xffffff, hat: 'cap', shades: true, behavior: 'jog', route: [[-74, -6], [-18, -6], [34, -6], [78, -6], [34, -6], [-18, -6]], speed: 6.2, pause: 0.1, panicable: true, name: 'Beach Jogger', line: 'Don’t forget sunscreen — or lava boots up northwest!' },
    { pos: [44, 1.15, -8],      glb: null, shirt: 0x9b5de5, pants: 0xfff8eb, hat: 'sun', hairStyle: 'ponytail', behavior: 'wander', roamR: 16, speed: 2.5, pause: 2.0, panicable: true, name: 'Shell Collector', line: 'I found a seashell that sounds like calliope music.' },
    { pos: [-56, 1.15, -12],    glb: 'robot', tint: 0xff595e, tintMix: 0.55, scale: 0.9, behavior: 'wander', roamR: 14, speed: 3.1, pause: 1.4, panicable: true, name: 'Lifeguard Bot', line: 'SCANNING: ZERO SHARKS. ONE SUSPICIOUS SQUID.' },

    // --- Chill Oasis & Tiki Jungle (SW) ---
    { pos: [-38, 1.15, -42],    yaw: 0.4, glb: 'robot', tint: 0x06d6a0, tintMix: 0.5, role: 'dance', behavior: 'dance', panicable: true, name: 'DJ Robo-Tiki', line: 'Grab the Lumberjack Axe right beside the campfire! Chops trees & booths!' },
    { pos: [-42, 1.15, -48],    glb: null, shirt: 0xf4a261, pants: 0x2a9d8f, hat: 'sun', shades: true, behavior: 'wander', roamR: 9, speed: 2.4, pause: 1.9, panicable: true, name: 'Tiki Mixologist', line: 'Pineapple juice? Always fresh. Calamari sprinkles? Maybe.' },
    { pos: [-72, 1.5, -56],     glb: null, shirt: 0x4cc9f0, pants: 0x1d3557, hat: 'cap', hairStyle: 'bun', behavior: 'route', route: [[-72, -55], [-72, -80]], speed: 2.8, pause: 1.8, panicable: true, name: 'Lagoon Stroller', line: 'Look at the lily pads — this lagoon is peak chill!' },
    { pos: [-56, 1.15, -66],    glb: 'astronaut', tint: 0x80ffdb, tintMix: 0.3, scale: 0.94, behavior: 'route', route: [[-56, -66], [-18, -66], [30, -66], [-18, -66]], speed: 3.2, pause: 1.0, panicable: true, name: 'Island Hiker', line: 'Heading between the Oasis and Neon Disco!' },

    // --- Neon Synth Disco Plaza (East-Mid: 64, -46) ---
    { pos: [74, 1.15, -46],     yaw: -Math.PI / 2, glb: 'brainstem', tint: 0x00f5d4, tintMix: 0.38, role: 'dance', behavior: 'dance', panicable: false, name: 'DJ SynthStem', line: 'WELCOME TO THE NEON DISCO! Step onto the floor!' },
    { pos: [61, 1.28, -48],     glb: 'michelle', tint: 0xff2a6d, tintMix: 0.32, role: 'dance', behavior: 'dance', panicable: true, name: 'Disco Diva', line: 'Best beats north of the pier!' },
    { pos: [66, 1.28, -43],     glb: 'xbot', tint: 0x9b5de5, tintMix: 0.62, role: 'dance', behavior: 'dance', panicable: true, name: 'Laser X-Bot', line: 'BEEP BOOP! MY SERVOS HAVE RHYTHM!' },
    { pos: [63, 1.28, -46],     glb: null, shirt: 0xff2a6d, pants: 0x1e1330, hat: 'headphones', shades: true, behavior: 'circle', cx: 64, cz: -46, r: 5.5, speed: 3.6, panicable: true, name: 'Neon Raver', line: 'Spin the lights! Check out Frosty Peak just north of here!' },
    { pos: [58, 1.28, -42],     glb: 'robot', tint: 0xff00aa, tintMix: 0.45, scale: 0.92, role: 'dance', behavior: 'dance', panicable: true, name: 'Groove Bot', line: 'Synchronized dancing module: ENGAGED!' },

    // --- Sakura Blossom Zen Garden (-36, -98) ---
    { pos: [-31.5, 1.15, -73.5], yaw: 0.3, glb: 'gojo', role: 'idle', behavior: 'idle', panicable: false, name: 'Satoru Gojo', line: 'Hollow Purple isn’t lying around — grab Hollow Blue by the Koi Pond & Hollow Red by Volcano Ridge, then MIX [X]! Press [B] to drop my blindfold!' },
    { pos: [-36, 1.15, -83],    glb: null, shirt: 0xffb3c6, pants: 0x5c3d35, hairStyle: 'bun', behavior: 'circle', cx: -36, cz: -98, r: 9.8, speed: 2.3, panicable: true, name: 'Sakura Stroller', line: 'Watch the koi fish circle under the cherry blossoms...' },
    { pos: [-36, 1.15, -72],    glb: 'xbot', tint: 0xff8fab, tintMix: 0.55, scale: 0.95, behavior: 'route', route: [[-36, -70], [-36, -86], [-26, -88], [-26, -108], [-36, -86]], speed: 2.6, pause: 2.0, panicable: true, name: 'Zen Bot', line: 'Inner peace achieved amidst pink petals.' },

    // --- Frosty Glacier Peak (82, -98) ---
    { pos: [82, 1.28, -91.5],   glb: null, shirt: 0x4cc9f0, pants: 0x1d3557, hat: 'beanie', behavior: 'circle', cx: 82, cz: -98, r: 6.5, speed: 5.8, panicable: true, name: 'Ice Skater', line: 'WHOOSH! How did snow end up on a tropical island?!' },
    { pos: [70, 1.22, -94],     glb: null, shirt: 0xff595e, pants: 0x264653, hat: 'beanie', shades: true, behavior: 'wander', roamR: 8.5, speed: 2.5, pause: 1.8, panicable: true, name: 'Snow Scout', line: 'Igloo’s cozy and the snowmen never melt!' },
    { pos: [92, 1.22, -104],    glb: 'fox', tint: 0xeaf6ff, tintMix: 0.72, scale: 0.95, role: 'fox', behavior: 'circle', cx: 82, cz: -98, r: 12.2, speed: 4.8, panicable: true, name: 'Arctic Fox', line: 'Yip! (Fluffy snow zoomies!)' },
    { pos: [72, 1.22, -85],     glb: 'robot', tint: 0x90e0ef, tintMix: 0.55, scale: 0.98, behavior: 'route', route: [[68, -86], [94, -86], [94, -92]], speed: 2.9, pause: 1.5, panicable: true, name: 'Frost Bot', line: 'RUMOR: A MOUNTAIN-BLASTING Rocket Launcher is hidden behind the Haunted Lighthouse!' },

    // --- Volcano Obsidian Ridge (-86, -100) ---
    { pos: [-86, 1.2, -88.5],   glb: null, shirt: 0xff7b00, pants: 0x2b2430, hat: 'hardhat', shades: true, behavior: 'circle', cx: -86, cz: -100, r: 11.4, speed: 3.1, panicable: true, name: 'Lava Geologist', line: 'Careful around the crater — extra spicy magma!' },
    { pos: [-74, 1.2, -96],     glb: 'brainstem', tint: 0xff5400, tintMix: 0.45, scale: 1.05, behavior: 'wander', roamR: 6, speed: 2.4, pause: 2.0, panicable: true, name: 'Magma Mech', line: 'THERMAL LEVELS: MAXIMUM. GREAT FOR MARSHMALLOWS.' },
    { pos: [-96, 1.2, -86],     glb: 'soldier', tint: 0xd62828, tintMix: 0.4, behavior: 'route', route: [[-98, -85], [-74, -85]], speed: 3.2, pause: 1.4, panicable: true, name: 'Ember Guard', line: 'Keep your toes off the glowing fissures!' },

    // --- Ancient Sun-Temple Ruins (0, -92) & Resort Park ---
    { pos: [0, 1.15, -80],      yaw: 0, glb: 'soldier', tint: 0x9b5de5, tintMix: 0.35, role: 'idle', behavior: 'circle', cx: 0, cz: -92, r: 14.5, speed: 3.0, panicable: true, name: 'Ruins Guard', line: 'These stone pillars guard the floating Sun Crystal!' },
    { pos: [2, 1.15, -62],      glb: null, shirt: 0xffe082, pants: 0x5c3d35, hat: 'sun', hairStyle: 'waves', behavior: 'route', route: [[2, -56], [2, -78], [-2, -78], [-2, -56]], speed: 2.6, pause: 1.8, panicable: true, name: 'Temple Historian', line: 'The Sakura Garden lies west, Frosty Peak to the east!' },
    { pos: [56, 1.15, -21],     yaw: 0, glb: 'xbot', tint: 0xff9f1c, tintMix: 0.42, role: 'wave', behavior: 'wander', roamR: 4.5, speed: 2.6, pause: 1.5, panicable: true, name: 'X-Bot Volley', line: 'Walk right in and spike the ball!' },
    { pos: [74, 1.15, -65],     yaw: -0.4, glb: 'brainstem', role: 'idle', behavior: 'wander', roamR: 3.8, speed: 2.0, pause: 2.4, panicable: true, name: 'Mech Watcher', line: 'Scanning Neon Disco south and Frosty Peak north...' },
    { pos: [36, 1.15, -54],     yaw: 0, glb: 'fox', role: 'fox', behavior: 'circle', cx: 34, cz: -54, r: 8.5, speed: 5.2, panicable: true, name: 'Island Fox', line: 'Yip! (The park fox approves of your parkour.)' },
    { pos: [48, 1.15, -66],     glb: null, shirt: 0x06d6a0, pants: 0x264653, hat: 'cap', behavior: 'route', route: [[32, -66], [68, -66], [68, -58]], speed: 3.1, pause: 1.6, panicable: true, name: 'Park Stroller', line: 'Follow the cross path east to the Gazebo & Disco!' },

    // --- Haunted Lighthouse Cove (West Island) & Cursed Dock (East Island) ---
    { pos: [-146, 1.5, 4],      glb: null, shirt: 0x3a506b, pants: 0x1c2541, hat: 'beanie', behavior: 'route', route: [[-144, 6], [-156, -12], [-140, -10]], speed: 2.4, pause: 2.2, panicable: false, name: 'Lighthouse Keeper', line: 'Light the Tide Ritual circle — if you dare...' },
    { pos: [-152, 1.5, -12],    glb: 'cesium', tint: 0x80ffdb, tintMix: 0.6, behavior: 'wander', roamR: 11, speed: 2.2, pause: 2.0, panicable: true, name: 'Misty Wanderer', line: 'Ooh... the fog whispers near the tombstones.' },
    { pos: [148, 1.35, -10],    glb: 'soldier', tint: 0x6d28d9, tintMix: 0.45, behavior: 'route', route: [[142, -12], [156, -12], [152, 6]], speed: 2.5, pause: 2.0, panicable: false, name: 'Bayou Watchman', line: 'The five candles ignite when the ritual begins.' },
    { pos: [144, 1.35, 6],      glb: 'xbot', tint: 0x4cc9f0, tintMix: 0.45, behavior: 'wander', roamR: 9, speed: 2.3, pause: 1.9, panicable: true, name: 'Dock Shade', line: 'Do you hear the floorboards creaking beneath us?' },
  ];

  return specs.map((s, i) => {
    let imported = null;
    if (models && s.glb && models.has && models.has(s.glb)) {
      imported = models.spawn(s.glb, { tint: s.tint, tintMix: s.tintMix, scale: s.scale });
    }
    const h = imported || createHuman({
      shirt: s.shirt, pants: s.pants,
      skin: SKIN_TONES[i % SKIN_TONES.length], hair: HAIR_COLORS[i % HAIR_COLORS.length],
      hairStyle: s.hairStyle || 'short', hat: s.hat || null, shades: Boolean(s.shades),
      scale: s.scale || 0.94 + (i % 4) * 0.04, build: 0.92 + (i % 3) * 0.07,
    });
    h.root.position.set(s.pos[0], s.pos[1], s.pos[2]);
    h.root.rotation.y = s.yaw || 0;
    if (s.role === 'baby') {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      stick.position.set(0.55, 1.35, 0.35); h.root.add(stick);
      const pop = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.16, 12), new THREE.MeshStandardMaterial({ color: 0xff595e }));
      pop.rotation.x = Math.PI / 2; pop.position.set(0.55, 2.2, 0.35); h.root.add(pop);
    }
    scene.add(h.root);
    return {
      ...h, isImported: Boolean(imported), isGLB: Boolean(imported && imported.isGLB),
      home: new THREE.Vector3(s.pos[0], s.pos[1], s.pos[2]),
      role: s.role || 'idle', behavior: s.behavior || 'idle',
      route: s.route || null, routeIdx: 0,
      cx: s.cx ?? s.pos[0], cz: s.cz ?? s.pos[2], orbitR: s.r || 6,
      roamR: s.roamR || 8, speed: s.speed || 2.8, pauseDur: s.pause ?? 1.4,
      targetX: s.pos[0], targetZ: s.pos[2], waitTimer: (i % 4) * 0.35,
      name: s.name, line: s.line,
      panicable: s.panicable, phase: i * 1.17, panicAngle: i * 0.85, dunked: false, dunkFall: 0,
    };
  });
}

export function createSeaMonster3D(scene) {
  const root = new THREE.Group(); root.position.set(0, -28, 84);
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x6c2bd9, roughness: 0.4, flatShading: true, emissive: 0x260852, emissiveIntensity: 0.5 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf15bb5, roughness: 0.48, emissive: 0x4f0e38, emissiveIntensity: 0.4 });
  const mantle = new THREE.Mesh(new THREE.IcosahedronGeometry(9.6, 1), skinMat); mantle.scale.set(1.15, 1.48, 1.0); mantle.position.set(0, 14.5, 2.5); root.add(mantle);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(8.0, 11.0, 19, 10), skinMat); torso.position.set(0, 2.5, 1.2); root.add(torso);
  const eyeMats = [];
  [-4.6, 4.6].forEach((ex) => {
    const eMat = new THREE.MeshBasicMaterial({ color: 0xffe066 }); eyeMats.push(eMat);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 10), eMat); eye.position.set(ex, 12.2, -5.6); root.add(eye);
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.9, 0.4), new THREE.MeshBasicMaterial({ color: 0x150a26 })); pupil.position.set(ex * 0.96, 12.2, -7.2); root.add(pupil);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.85, 1.2), skinMat); brow.position.set(ex, 14.4, -6.0); brow.rotation.z = ex > 0 ? 0.32 : -0.32; root.add(brow);
  });
  const mawGroup = new THREE.Group(); mawGroup.position.set(0, 5.2, -9.0);
  mawGroup.add(new THREE.Mesh(new THREE.TorusGeometry(4.1, 1.0, 8, 16), bellyMat));
  const hole = new THREE.Mesh(new THREE.CircleGeometry(3.9, 16), new THREE.MeshBasicMaterial({ color: 0xff2a6d, side: THREE.DoubleSide })); hole.position.z = 0.25; mawGroup.add(hole); root.add(mawGroup);
  const tentacles = [];
  [{ x: -13, z: -8, ry: 0.45 }, { x: 13, z: -8, ry: -0.45 }, { x: -18, z: -22, ry: 0.72 }, { x: 18, z: -22, ry: -0.72 }, { x: -10, z: -1, ry: 0.2 }, { x: 10, z: -1, ry: -0.2 }].forEach((pl, idx) => {
    const base = new THREE.Group(); base.position.set(pl.x, -0.5, pl.z); base.rotation.y = pl.ry;
    const segs = []; let parent = base;
    for (let s = 0; s < 5; s++) {
      const sp = new THREE.Group();
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.35, 1.6 - s * 0.24), Math.max(0.45, 1.8 - s * 0.24), 4.2, 7), s % 2 === 0 ? skinMat : bellyMat);
      mesh.position.y = 2.1; sp.add(mesh); if (s > 0) sp.position.y = 3.7;
      parent.add(sp); segs.push(sp); parent = sp;
    }
    root.add(base); tentacles.push({ segs, phase: idx * 1.1 });
  });
  scene.add(root);
  return { root, mawGroup, tentacles, eyeMats, rise: 0 };
}

export function createBoatAndGulls3D(scene) {
  const boat = new THREE.Group(); boat.position.set(25.5, 0.28, 30);
  boat.add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 6.8), new THREE.MeshStandardMaterial({ color: 0xffffff })));
  const st = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.34, 6.86), new THREE.MeshStandardMaterial({ color: 0xff595e })); st.position.y = 0.25; boat.add(st);
  const ws = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.72, 0.16), new THREE.MeshStandardMaterial({ color: 0x4cc9f0, transparent: true, opacity: 0.7 })); ws.position.set(0, 0.88, 1.1); boat.add(ws);
  scene.add(boat);
  const gulls = []; const wMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group();
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.34), wMat); wl.position.x = -0.48; g.add(wl);
    const wr = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.34), wMat); wr.position.x = 0.48; g.add(wr);
    g.position.set(12, 3.8, -2.5); scene.add(g);
    gulls.push({ g, wl, wr, angle: (i / 8) * Math.PI * 2, radius: 2.5 + (i % 3) * 1.1, h: 3.2 + (i % 3) * 0.9, scared: 0 });
  }
  return { boat, gulls };
}
