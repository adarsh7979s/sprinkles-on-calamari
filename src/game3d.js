import * as THREE from 'three';
import { ACHIEVEMENTS, AchievementManager } from './achievements.js';
import { SoundEngine } from './audio.js';
import { animateHuman, createHuman, HAIR_COLORS, SKIN_TONES } from './human.js';
import { JumpscareAnimator } from './jumpscare.js';
import { animateGLBRig, loadAllGLBAssets } from './glbLoader.js';
import { createPickupBeacon, createWeaponMesh, PICKUP_SPECS, WEAPON_ORDER, WEAPONS } from './weapons.js';
import {
  buildWorld3D,
  createBoatAndGulls3D,
  createNPCs3D,
  createSeaMonster3D,
  getGroundHeight,
  populateImportedNature,
  WORLD_BOUNDS,
} from './world3d.js';

// --- PREFERENCES ---
const isTouchDefault = window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window || window.innerWidth <= 900;
const _urlDevice = new URLSearchParams(window.location.search).get('device');
let deviceMode = _urlDevice === 'phone' || _urlDevice === 'pc' ? _urlDevice : (localStorage.getItem('soc_device') || (isTouchDefault ? 'phone' : 'pc'));
let viewMode = localStorage.getItem('soc_view') || '3p';
const VALID_CHARS = new Set(['robot', 'soldier', 'xbot', 'alicia', 'astronaut', 'gojo', 'toon']);
let charChoice = localStorage.getItem('soc_char') || 'robot'; // 'robot' | 'soldier' | 'xbot' | 'alicia' | 'astronaut' | 'gojo' | 'toon'
if (!VALID_CHARS.has(charChoice)) { charChoice = 'robot'; localStorage.setItem('soc_char', 'robot'); }

// --- DOM REFS ---
const canvas = document.getElementById('game-canvas');
const scareCanvas = document.getElementById('scare-canvas');
const hurtFlash = document.getElementById('hurt-flash');
const uniFlash = document.getElementById('uni-flash');
const hpText = document.getElementById('hp-text');
const hpFill = document.getElementById('hp-fill');
const pcPunchBtn = document.getElementById('pc-punch-btn');
const pcKickBtn = document.getElementById('pc-kick-btn');
const btnPunch = document.getElementById('btn-punch');
const btnKick = document.getElementById('btn-kick');
const weaponBar = document.getElementById('weapon-bar');
const pcFireBtn = document.getElementById('pc-fire-btn');
const btnFire = document.getElementById('btn-fire');
const pcMixBtn = document.getElementById('pc-mix-btn');
const btnMix = document.getElementById('btn-mix');
const btnWpNext = document.getElementById('btn-wp-next');
const destPct = document.getElementById('dest-pct');
const questPill = document.getElementById('quest-pill');
const titleScreen = document.getElementById('title-screen');
const modelStatus = document.getElementById('model-status');
const hud = document.getElementById('hud');
const crosshair = document.getElementById('crosshair');
const compassEl = document.getElementById('compass');
const trackPill = document.getElementById('track-pill');
const captionEl = document.getElementById('caption');
const pcDock = document.getElementById('pc-dock');
const pcInteractBtn = document.getElementById('pc-interact-btn');
const touchControls = document.getElementById('touch-controls');
const joyZone = document.getElementById('joy-zone');
const joyBase = document.getElementById('joy-base');
const joyKnob = document.getElementById('joy-knob');
const btnJump = document.getElementById('btn-jump');
const btnUse = document.getElementById('btn-use');
const btnSprint = document.getElementById('btn-sprint');
const btnToggleView = document.getElementById('btn-toggle-view');
const btnToggleMask = document.getElementById('btn-toggle-mask');
const btnToggleDevice = document.getElementById('btn-toggle-device');
let gojoUnmasked = localStorage.getItem('soc_gojo_mask') === 'off';
const settingsModal = document.getElementById('settings-modal');
const gfxStatusEl = document.getElementById('gfx-status');
const fpsPill = document.getElementById('fps-pill');
const optShowFps = document.getElementById('opt-show-fps');
const optParticles = document.getElementById('opt-particles');
const optMute = document.getElementById('opt-mute');
const phasePill = document.getElementById('phase-pill');
const phaseText = document.getElementById('phase-text');
const progFill = document.getElementById('hud-prog-fill');
const toastsEl = document.getElementById('toasts');
const trophyModal = document.getElementById('trophy-modal');
const trophyGrid = document.getElementById('trophy-grid');
const trophySub = document.getElementById('trophy-sub');
const toggleHints = document.getElementById('toggle-hints');
const endingModal = document.getElementById('ending-modal');
const minimap = document.getElementById('minimap');
const mmCtx = minimap ? minimap.getContext('2d') : null;

// --- GRAPHICS PRESETS & ADAPTIVE PHONE OPTIMIZER ---
const isAndroid = /Android/i.test(navigator.userAgent || '');
const _devMem = navigator.deviceMemory || 4;
const _cores = navigator.hardwareConcurrency || 4;
const isLowSpec = (isTouchDefault && (_devMem <= 4 || _cores <= 4)) || isAndroid && _devMem <= 3;

const GFX_TIERS = ['potato', 'low', 'medium', 'high', 'ultra'];
const GFX_PRESETS = {
  // Crisp-first presets: NEVER blur the screen below sharp resolution on Auto/Low/Med!
  // FPS comes from fast Lambert shaders, behind-camera NPC culling, and throttled CPU work.
  potato: { label: 'Potato', pixelRatio: 0.85, far: 560, npcCullSq: 3600,  npcAnimSq: 625,  npcCap: 20, animSkip: 4, waterRate: 4, ambCount: 25,  maxParticles: 28, blur: false },
  low:    { label: 'Low',    pixelRatio: 1.0,  far: 560, npcCullSq: 6400,  npcAnimSq: 1225, npcCap: 28, animSkip: 3, waterRate: 3, ambCount: 45,  maxParticles: 40, blur: false },
  medium: { label: 'Med',    pixelRatio: 1.15, far: 580, npcCullSq: 10000, npcAnimSq: 2500, npcCap: 38, animSkip: 2, waterRate: 2, ambCount: 80,  maxParticles: 56, blur: false },
  high:   { label: 'High',   pixelRatio: 1.35, far: 620, npcCullSq: 16900, npcAnimSq: 4900, npcCap: 48, animSkip: 2, waterRate: 1, ambCount: 115, maxParticles: 68, blur: true  },
  ultra:  { label: 'Ultra',  pixelRatio: 1.75, far: 680, npcCullSq: 9e8,   npcAnimSq: 8000, npcCap: 48, animSkip: 1, waterRate: 1, ambCount: 150, maxParticles: 80, blur: true  },
};

// Convert matte MeshStandardMaterial -> fast MeshLambertMaterial on mobile/low-spec!
// Preserves ALL textures, colors, crisp lighting, shiny metals, transparency, and emissives
// while cutting mobile GPU fragment shader cost dramatically with zero blurry downscaling!
const _lambertCache = new WeakMap();
function optimizeMaterialsForMobile(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const convertOne = (m) => {
      if (!m || !m.isMeshStandardMaterial) return m;
      if (m.metalness > 0.35 || m.transparent || m.emissiveIntensity > 0.25) return m;
      if (_lambertCache.has(m)) return _lambertCache.get(m);
      // Glossy low-roughness surfaces (water, oasis, ice, glass) get cheap specular sheen via MeshPhongMaterial!
      const lm = m.roughness < 0.28
        ? new THREE.MeshPhongMaterial({
            color: m.color ? m.color.clone() : 0xffffff,
            map: m.map || null,
            specular: new THREE.Color(0xdff9ff),
            shininess: 68,
            emissive: m.emissive ? m.emissive.clone() : 0x000000,
            emissiveMap: m.emissiveMap || null,
            emissiveIntensity: m.emissiveIntensity || 0,
            side: m.side,
            flatShading: Boolean(m.flatShading),
          })
        : new THREE.MeshLambertMaterial({
            color: m.color ? m.color.clone() : 0xffffff,
            map: m.map || null,
            emissive: m.emissive ? m.emissive.clone() : 0x000000,
            emissiveMap: m.emissiveMap || null,
            emissiveIntensity: m.emissiveIntensity || 0,
            side: m.side,
            flatShading: Boolean(m.flatShading),
            vertexColors: Boolean(m.vertexColors),
            alphaTest: m.alphaTest || 0,
          });
      _lambertCache.set(m, lm);
      return lm;
    };
    obj.material = Array.isArray(obj.material) ? obj.material.map(convertOne) : convertOne(obj.material);
  });
}

function pickAutoStartTier() {
  if (isLowSpec) return 'low';
  if (deviceMode === 'phone' || isTouchDefault) return 'medium';
  return 'high';
}
let _ambReady = false;
let _soundReady = false;
let gfxChoice = localStorage.getItem('soc_gfx') || 'auto'; // 'auto' | 'potato' | 'low' | 'medium' | 'high' | 'ultra'
let activeTier = gfxChoice === 'auto' ? pickAutoStartTier() : (GFX_PRESETS[gfxChoice] ? gfxChoice : 'medium');
let showFps = localStorage.getItem('soc_fps') === '1';
let particlesEnabled = localStorage.getItem('soc_particles') !== '0';
let fpsFrames = 0, fpsAccum = 0, curFps = 60, highFpsStreak = 0, adaptiveCooldown = 0;

// --- THREE.JS SETUP ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: deviceMode === 'pc' && !isLowSpec, powerPreference: 'default' });
let camera = null;
let _rimReady = false;
function applyRendererQuality() {
  const preset = GFX_PRESETS[activeTier] || GFX_PRESETS.medium;
  const dpr = Math.min(window.devicePixelRatio || 1, preset.pixelRatio);
  renderer.setPixelRatio(Math.max(0.8, dpr));
  renderer.setSize(window.innerWidth, window.innerHeight);
  // Crisp bright LinearToneMapping on Low/Med/Potato saves heavy ACES shader math per pixel!
  renderer.toneMapping = activeTier === 'high' || activeTier === 'ultra' ? THREE.ACESFilmicToneMapping : THREE.LinearToneMapping;
  renderer.toneMappingExposure = activeTier === 'high' || activeTier === 'ultra' ? 1.08 : 1.04;
  if (_rimReady) rimLight.visible = activeTier === 'high' || activeTier === 'ultra';
  if (camera) {
    camera.far = preset.far;
    camera.updateProjectionMatrix();
  }
  document.body.classList.toggle('perf-low', !preset.blur);
  if (_ambReady) {
    ambGeo.setDrawRange(0, particlesEnabled ? preset.ambCount : 0);
    ambPoints.visible = particlesEnabled && preset.ambCount > 0;
  }
  if (fpsPill) fpsPill.classList.toggle('hidden', !showFps);
  syncSettingsUI();
}
function syncSettingsUI() {
  document.querySelectorAll('#set-gfx-seg button').forEach((b) => {
    b.classList.toggle('active', b.dataset.gfx === gfxChoice);
  });
  document.getElementById('set-dev-phone')?.classList.toggle('active', deviceMode === 'phone');
  document.getElementById('set-dev-pc')?.classList.toggle('active', deviceMode === 'pc');
  document.getElementById('set-view-1p')?.classList.toggle('active', viewMode === '1p');
  document.getElementById('set-view-3p')?.classList.toggle('active', viewMode === '3p');
  if (optShowFps) optShowFps.checked = showFps;
  if (optParticles) optParticles.checked = particlesEnabled;
  if (optMute && _soundReady) optMute.checked = sound.muted;
  if (gfxStatusEl) {
    const lbl = GFX_PRESETS[activeTier]?.label || activeTier;
    gfxStatusEl.textContent = `${gfxChoice === 'auto' ? 'Auto → ' : ''}${lbl} · ${Math.round(curFps)} FPS`;
  }
}
function setGfxChoice(c) {
  gfxChoice = c;
  localStorage.setItem('soc_gfx', c);
  activeTier = c === 'auto' ? pickAutoStartTier() : (GFX_PRESETS[c] ? c : 'medium');
  highFpsStreak = 0; adaptiveCooldown = 3.0;
  if (activeTier === 'potato' || activeTier === 'low') optimizeMaterialsForMobile(scene);
  applyRendererQuality();
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xc4edff, 0.0028);

camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.12, GFX_PRESETS[activeTier].far);
applyRendererQuality();

const hemi = new THREE.HemisphereLight(0xdcf5ff, 0xf2cb88, 1.08);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff5da, 1.5);
sun.position.set(-40, 62, 34);
scene.add(sun);
// Cool Roblox-Future rim light (active on High/Ultra, hidden on Low/Potato for zero GPU overhead!)
const rimLight = new THREE.DirectionalLight(0x8be9fd, 0.45);
rimLight.position.set(42, 24, -48);
rimLight.visible = activeTier === 'high' || activeTier === 'ultra';
scene.add(rimLight);
_rimReady = true;

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
let pendingTimers = [];
let webglLost = false;
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); webglLost = true; });
canvas.addEventListener('webglcontextrestored', () => { webglLost = false; applyRendererQuality(); });
function schedule(fn, ms) {
  const id = setTimeout(() => {
    pendingTimers = pendingTimers.filter((t) => t !== id);
    try { fn(); } catch {}
  }, ms);
  pendingTimers.push(id);
  return id;
}
function clearPendingTimers() { for (const id of pendingTimers) clearTimeout(id); pendingTimers = []; }

// --- BUILD WORLD & ENTITIES ---
const world = buildWorld3D(scene);
let npcs = createNPCs3D(scene, null);
if (deviceMode === 'phone' || isLowSpec || isAndroid) optimizeMaterialsForMobile(scene);
const monster = createSeaMonster3D(scene);
const { boat, gulls } = createBoatAndGulls3D(scene);
let colSnapshot = world.colliders.snapshot();

// Spawn Hidden Weapon Pickups (Axe, Pistol, Rocket Launcher, Secret Universe Blaster!)
const pickups = PICKUP_SPECS.map((s) => {
  const pk = createPickupBeacon(s);
  scene.add(pk.root);
  return pk;
});

// Grounded contact shadow disc (zero GPU shadow-map cost, massive 3D depth clarity!)
const shadowGeo = new THREE.CircleGeometry(0.46, 14);
shadowGeo.rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x160f24, transparent: true, opacity: 0.3, depthWrite: false });
function makeContactShadow(scale = 1) {
  const m = new THREE.Mesh(shadowGeo, shadowMat);
  m.scale.setScalar(scale);
  scene.add(m);
  return m;
}
const playerShadow = makeContactShadow(1.0);
let npcShadows = npcs.map((n) => makeContactShadow(n.role === 'baby' ? 0.55 : 0.92));

function rebuildNpcShadows() {
  for (const s of npcShadows) scene.remove(s);
  npcShadows = npcs.map((n) => makeContactShadow(n.role === 'baby' ? 0.55 : n.role === 'fox' ? 0.78 : 0.92));
}

// Single-pool biome-adaptive ambient particles (snow, sakura petals, lava embers, neon sparkles, ghost wisps, fireflies!)
const AMB_COUNT = 150;
const ambPos = new Float32Array(AMB_COUNT * 3);
const ambSeed = new Float32Array(AMB_COUNT);
for (let i = 0; i < AMB_COUNT; i++) {
  ambPos[i * 3] = (Math.random() - 0.5) * 52;
  ambPos[i * 3 + 1] = Math.random() * 16;
  ambPos[i * 3 + 2] = (Math.random() - 0.5) * 52;
  ambSeed[i] = Math.random() * Math.PI * 2;
}
const ambGeo = new THREE.BufferGeometry();
ambGeo.setAttribute('position', new THREE.BufferAttribute(ambPos, 3));
const _dotCv = document.createElement('canvas'); _dotCv.width = 64; _dotCv.height = 64;
const _dotCtx = _dotCv.getContext('2d');
const _dotGrad = _dotCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
_dotGrad.addColorStop(0, 'rgba(255,255,255,1)');
_dotGrad.addColorStop(0.55, 'rgba(255,255,255,0.65)');
_dotGrad.addColorStop(1, 'rgba(255,255,255,0)');
_dotCtx.fillStyle = _dotGrad; _dotCtx.fillRect(0, 0, 64, 64);
const ambMat = new THREE.PointsMaterial({ color: 0xffe9a8, map: new THREE.CanvasTexture(_dotCv), size: 0.65, transparent: true, opacity: 0.85, depthWrite: false });
const ambPoints = new THREE.Points(ambGeo, ambMat);
ambPoints.frustumCulled = false;
scene.add(ambPoints);
_ambReady = true;
const _skyCurTop = new THREE.Color(0x1477d4);
const _skyCurMid = new THREE.Color(0x52c4ff);
const _skyCurHor = new THREE.Color(0xffe9c7);
const _skyTgtTop = new THREE.Color();
const _skyTgtMid = new THREE.Color();
const _skyTgtHor = new THREE.Color();
const _ambColor = new THREE.Color(0xffe9a8);

// Player Avatar Holder (swaps cleanly between Explorer FBX, Knight FBX, and Classic Toon!)
const playerRoot = new THREE.Group();
playerRoot.position.set(0, 1.15, -18);
scene.add(playerRoot);
const stuckCandy = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 7), new THREE.MeshStandardMaterial({ color: 0xff70a6, roughness: 0.9 }));
stuckCandy.position.set(0.18, 1.9, 0.05); stuckCandy.visible = false;
playerRoot.add(stuckCandy);

let loadedModels = null;
let skyBirds = [];
let playerAvatar = createHuman({ shirt: 0xff595e, pants: 0x1d3557, skin: SKIN_TONES[1], hair: HAIR_COLORS[1], hat: 'sun', scale: 1.0 });
let playerIsImported = false;
playerRoot.add(playerAvatar.root);

function applyGojoMask() {
  if (playerAvatar && playerAvatar.eyeMaskMesh) {
    playerAvatar.eyeMaskMesh.visible = !gojoUnmasked;
  }
  for (const n of npcs) {
    if (n && n.key === 'gojo' && n.eyeMaskMesh) {
      n.eyeMaskMesh.visible = !gojoUnmasked;
    }
  }
  if (btnToggleMask) {
    btnToggleMask.textContent = gojoUnmasked ? '👁️ Six-Eyes' : '😎 Mask';
  }
}
function toggleGojoMask(force = null) {
  gojoUnmasked = force !== null ? Boolean(force) : !gojoUnmasked;
  localStorage.setItem('soc_gojo_mask', gojoUnmasked ? 'off' : 'on');
  applyGojoMask();
  if (mode === 'playing') {
    sound.playMystic();
    spawnBurst(_vA.copy(playerRoot.position).add(_vB.set(0, 1.66, 0)), gojoUnmasked ? [0x00d2ff, 0xffffff, 0x90e0ef] : [0x1b1a2a, 0x4cc9f0], 12, 4, 4, 0.55);
    showCaption(gojoUnmasked ? '👁️ Gojo removed his blindfold — Six-Eyes revealed!' : '😎 Gojo put his blindfold back on.', 2200);
  }
}

function rebuildPlayerAvatar() {
  if (playerAvatar && playerAvatar.root.parent === playerRoot) {
    playerRoot.remove(playerAvatar.root);
  }
  if (loadedModels && charChoice !== 'toon' && loadedModels.has(charChoice)) {
    const imp = loadedModels.spawn(charChoice);
    if (imp) {
      playerAvatar = imp;
      playerIsImported = true;
      playerRoot.add(playerAvatar.root);
      applyGojoMask();
      syncModeUI();
      return;
    }
  }
  playerAvatar = createHuman({ shirt: 0xff595e, pants: 0x1d3557, skin: SKIN_TONES[1], hair: HAIR_COLORS[1], hat: 'sun', scale: 1.0 });
  playerIsImported = false;
  playerRoot.add(playerAvatar.root);
  syncModeUI();
}

// Spawn real animated flapping Flamingo & Parrot GLBs soaring above the beach!
function spawnSkyBirds(models) {
  for (const b of skyBirds) scene.remove(b.rig.root);
  skyBirds = [];
  const list = [
    { k: 'flamingo', cx: -10, cz: 18, r: 24, h: 14, spd: 0.42 },
    { k: 'flamingo', cx: 22, cz: -6, r: 28, h: 17, spd: -0.35 },
    { k: 'flamingo', cx: -36, cz: -96, r: 22, h: 15, spd: 0.32 },
    { k: 'parrot',   cx: 0, cz: 6, r: 18, h: 11, spd: 0.58 },
    { k: 'parrot',   cx: -26, cz: -14, r: 20, h: 13, spd: 0.5 },
    { k: 'parrot',   cx: 66, cz: -48, r: 24, h: 16, spd: -0.46 },
  ];
  list.forEach((s, i) => {
    const rig = models.spawn(s.k);
    if (!rig) return;
    rig.root.scale.setScalar(s.k === 'parrot' ? 2.4 : 2.2);
    scene.add(rig.root);
    skyBirds.push({ rig, ...s, ang: i * 1.5 });
  });
}

// Async load ALL 11 distinct GitHub GLB character/creature models + SimpleNaturePack foliage!
const _debug = {
  modelsLoaded: false,
  glbKeys: [],
  clipsLoaded: [],
  natureCount: 0,
  playerBoneCount: 0,
  playerActiveClip: '',
  playerMixerTime: 0,
  npcImportedCount: 0,
  colliderCount: world.colliders.count,
  errors: [],
  mode: () => mode,
  setMode: (m) => { if (m === 'play') resetRun(); },
  setChar: (c) => setCharChoice(c),
  playerPos: () => playerRoot.position.toArray(),
  npcCount: () => npcs.length,
  zone: () => getZoneInfo(playerRoot.position.x, playerRoot.position.z).label,
  teleport: (x, z, yaw = 0) => {
    const g = getGroundHeight(x, z);
    playerRoot.position.set(x, g.surface === 'water' ? 1.5 : g.y + 0.05, z);
    camState.yaw = yaw; pState.yaw = yaw;
    pState.vx = 0; pState.vz = 0; pState.vy = 0; pState.onGround = true;
  },
  openTrophies: () => openTrophies(),
  giveWeapon: (id) => unlockWeapon(id, true),
  giveAllWeapons: () => WEAPON_ORDER.forEach((id) => unlockWeapon(id, id === 'rocket')),
  fireWeapon: () => fireWeapon(),
  destructiblesCount: () => world.destructibles.length,
  destroyedCount: () => destroyedCount,
  triggerScare: (k = 0) => triggerJumpscare(true, k),
  setGojoMask: (masked) => toggleGojoMask(!masked),
  activeGojoClip: () => playerAvatar ? playerAvatar.activeClipName : '',
};
window.__GAME_DEBUG__ = _debug;
window.addEventListener('error', (e) => _debug.errors.push(String(e.message || e.error)));
window.addEventListener('unhandledrejection', (e) => _debug.errors.push(String(e.reason)));

loadAllGLBAssets((done, total) => {
  modelStatus.textContent = `Loading GitHub 3D models… (${done}/${total})`;
}).then((models) => {
  loadedModels = models;
  _debug.glbKeys = models.loadedKeys;
  _debug.modelsLoaded = models.loadedKeys.length > 0;
  _debug.natureCount = populateImportedNature(world, models);
  colSnapshot = world.colliders.snapshot();
  for (const n of npcs) scene.remove(n.root);
  npcs = createNPCs3D(scene, models);
  if (deviceMode === 'phone' || isLowSpec || isAndroid) optimizeMaterialsForMobile(scene);
  _debug.npcImportedCount = npcs.filter((n) => n.isImported).length;
  applyGojoMask();
  rebuildNpcShadows();
  spawnSkyBirds(models);
  rebuildPlayerAvatar();
  _debug.colliderCount = world.colliders.count;
  _debug.playerBoneCount = playerAvatar.boneCount || 0;
  _debug.clipsLoaded = playerAvatar.actions ? Object.keys(playerAvatar.actions) : [];
  modelStatus.textContent = `✓ ${models.loadedKeys.length} GitHub 3D models + ${_debug.natureCount} nature props ready!`;
}).catch((err) => {
  _debug.errors.push(String(err));
  modelStatus.textContent = '✓ Stylized 3D mode ready';
});

// First-person held props attached to camera
const fpHeld = new THREE.Group();
const fpCandy = new THREE.Group();
fpCandy.add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.01, 0.34, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })));
const cPuff = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 7), new THREE.MeshStandardMaterial({ color: 0xff70a6 }));
cPuff.position.y = 0.22; fpCandy.add(cPuff);
fpCandy.position.set(0.42, -0.34, -0.68); fpCandy.rotation.z = -0.22; fpCandy.visible = false; fpHeld.add(fpCandy);

const fpDog = new THREE.Group();
fpDog.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), new THREE.MeshBasicMaterial({ color: 0xe6ccb2 })));
const dBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.16, 4, 8), new THREE.MeshStandardMaterial({ color: 0xf4a261 }));
dBody.position.y = 0.16; fpDog.add(dBody);
fpDog.position.set(-0.42, -0.34, -0.68); fpDog.rotation.z = 0.22; fpDog.visible = false; fpHeld.add(fpDog);
const fpWeaponMount = new THREE.Group();
fpWeaponMount.position.set(0.38, -0.28, -0.62);
fpHeld.add(fpWeaponMount);
camera.add(fpHeld); scene.add(camera);

const tpWeaponMount = new THREE.Group();
tpWeaponMount.position.set(-0.55, 1.05, 0.42);
playerRoot.add(tpWeaponMount);

// Shared burst material cache (zero per-explosion GPU material allocations!)
const _burstMats = new Map();
function getBurstMat(hex) {
  let m = _burstMats.get(hex);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: hex }); _burstMats.set(hex, m); }
  return m;
}
const _waterCalmCol = new THREE.Color(0xffffff);
const _waterDarkCol = new THREE.Color(0x2a5278);
const _corruptFogCol = new THREE.Color(0x1e0530);

// Sleek flat confetti ribbons
const particles = [];
const pGeo = new THREE.BoxGeometry(0.14, 0.14, 0.04);
function spawnBurst(origin, colors, count, speed = 7, up = 7, life = 1.1) {
  if (!particlesEnabled) return;
  const maxParticles = (GFX_PRESETS[activeTier] || GFX_PRESETS.medium).maxParticles;
  for (let i = 0; i < count; i++) {
    if (particles.length >= maxParticles) break;
    const m = new THREE.Mesh(pGeo, getBurstMat(colors[i % colors.length]));
    m.position.copy(origin); scene.add(m);
    const a = Math.random() * Math.PI * 2, sp = speed * (0.4 + Math.random() * 0.7);
    particles.push({ m, vx: Math.cos(a) * sp, vy: up * (0.5 + Math.random() * 0.7), vz: Math.sin(a) * sp, life, max: life });
  }
}

// --- ANIMATED JUMPSCARE ENGINE ---
const scareAnim = new JumpscareAnimator(scareCanvas);
let lastScareAt = 0;
let scareCount = 0;
function triggerJumpscare(force = false, kind = null) {
  if (mode !== 'playing' && mode !== 'awakening') return;
  const now = performance.now();
  if (!force && now - lastScareAt < 6000) return;
  lastScareAt = now;
  const k = kind !== null ? kind : scareCount % 4;
  scareCount++;
  shake = Math.max(shake, 1.4);
  lightning = Math.max(lightning, 2.2);
  sound.playJumpscare(k);
  scareAnim.play(k, () => {
    achievements.unlock('jumpscare');
  });
}

// --- AUDIO & ACHIEVEMENTS ---
const sound = new SoundEngine();
_soundReady = true;
const achievements = new AchievementManager((ach) => {
  sound.playAchievement();
  updateCounts();
  showToast(ach);
  spawnBurst(_vA.copy(playerRoot.position).add(_vB.set(0, 2.2, 0)), [0xffd166, 0xff595e, 0x06d6a0, 0x4cc9f0], 14, 5, 7, 1.0);
});

function updateCounts() {
  const t = `${achievements.count} / ${achievements.total}`;
  document.getElementById('title-count').textContent = t;
  document.getElementById('hud-count').textContent = t;
  progFill.style.width = `${Math.round((achievements.count / achievements.total) * 100)}%`;
}

// --- UI MODE SYNC ---
function syncModeUI() {
  document.getElementById('title-dev-phone').classList.toggle('active', deviceMode === 'phone');
  document.getElementById('title-dev-pc').classList.toggle('active', deviceMode === 'pc');
  document.getElementById('title-view-1p').classList.toggle('active', viewMode === '1p');
  document.getElementById('title-view-3p').classList.toggle('active', viewMode === '3p');
  ['robot', 'soldier', 'xbot', 'alicia', 'astronaut', 'gojo', 'toon'].forEach((k) => {
    const el = document.getElementById(`title-char-${k}`);
    if (el) el.classList.toggle('active', charChoice === k);
  });
  btnToggleDevice.textContent = deviceMode === 'phone' ? '📱' : '💻';
  btnToggleView.textContent = viewMode === '1p' ? '👁️ 1P' : '🧍 3P';
  if (btnToggleMask) {
    btnToggleMask.classList.toggle('hidden', charChoice !== 'gojo' || mode === 'title');
    btnToggleMask.textContent = gojoUnmasked ? '👁️ Six-Eyes' : '😎 Mask';
  }

  const playing = mode === 'playing' || mode === 'awakening';
  touchControls.classList.toggle('hidden', !playing || deviceMode !== 'phone');
  pcDock.classList.toggle('hidden', !playing || deviceMode !== 'pc');
  crosshair.classList.toggle('hidden', !playing || viewMode !== '1p');
  playerRoot.visible = viewMode === '3p' && playerVisible;
  fpHeld.visible = viewMode === '1p' && playing;
  tpWeaponMount.visible = viewMode === '3p' && playing && Boolean(equippedWeapon);
  const hasWp = playing && ownedWeapons.size > 0;
  const canMix = playing && ownedWeapons.has('blue') && ownedWeapons.has('red');
  weaponBar.classList.toggle('hidden', !hasWp);
  weaponBar.classList.toggle('phone', deviceMode === 'phone');
  pcFireBtn.classList.toggle('hidden', !hasWp || deviceMode !== 'pc');
  btnFire.classList.toggle('hidden', !hasWp || deviceMode !== 'phone');
  if (pcMixBtn) pcMixBtn.classList.toggle('hidden', !canMix || deviceMode !== 'pc');
  if (btnMix) btnMix.classList.toggle('hidden', !canMix || deviceMode !== 'phone');
  btnWpNext.classList.toggle('hidden', ownedWeapons.size < 2 || deviceMode !== 'phone');
  crosshair.classList.toggle('aim', Boolean(playing && equippedWeapon && viewMode === '1p'));
}

function setDeviceMode(n) { deviceMode = n; localStorage.setItem('soc_device', n); applyRendererQuality(); syncModeUI(); }
function setViewMode(n) { viewMode = n; localStorage.setItem('soc_view', n); syncModeUI(); }
function setCharChoice(n) { charChoice = n; localStorage.setItem('soc_char', n); rebuildPlayerAvatar(); }

// --- GAME STATE ---
let mode = 'title';
let time = 0;
let runTime = 0;
let chaos = false;
let chaosLevel = 0;
let hauntLevel = 0;
let awakeningTimer = 0;
let lightning = 0;
let thunderTimer = 6;
let shake = 0;
let boatEscaping = false;
let playerVisible = true;
let phoneSprint = false;
let playerCastTimer = 0;
let captionTimer = null;
let activeInteract = null;
const ritualsDone = new Set();
const ritualBeamTimer = { tide: 0, candle: 0, tent: 0 };

// --- WEAPONS, DESTRUCTION & QUEST STATE ---
const ownedWeapons = new Set();
let equippedWeapon = null;
let weaponCooldown = 0;
let weaponSwing = 0;
let destroyedCount = 0;
let universeActive = false;
let universeTimer = 0;
const projectiles = [];
const shockwaves = [];
const questState = {
  sword: 'none',   // 'none' | 'active' | 'done'  (Ruins Guard -> touch Sun Crystal)
  saber: 'none',   // 'none' | 'active' | 'done'  (DJ SynthStem -> jump 3x on Disco Floor)
  discoJumps: 0,
  missile: 'none', // 'none' | 'active' | 'done'  (Lava Geologist -> 3 Magma Cores)
  cores: 0,
};

function clearWeaponMounts() {
  while (fpWeaponMount.children.length) fpWeaponMount.remove(fpWeaponMount.children[0]);
  while (tpWeaponMount.children.length) tpWeaponMount.remove(tpWeaponMount.children[0]);
}

function renderWeaponBar() {
  if (!ownedWeapons.size) { weaponBar.innerHTML = ''; return; }
  const html = WEAPON_ORDER.filter((id) => ownedWeapons.has(id)).map((id, i) => {
    const w = WEAPONS[id];
    const active = equippedWeapon === id ? ' active' : '';
    const cls = id === 'universe' ? ' universe' : '';
    return `<button type="button" class="wp-slot${cls}${active}" data-wp="${id}">${i + 1}:${w.icon} ${w.short}</button>`;
  }).join('');
  weaponBar.innerHTML = html;
  weaponBar.querySelectorAll('.wp-slot').forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); selectWeapon(btn.dataset.wp); });
  });
}

function selectWeapon(id) {
  if (!ownedWeapons.has(id)) return;
  equippedWeapon = id;
  clearWeaponMounts();
  const fpM = createWeaponMesh(id);
  fpM.scale.setScalar(id === 'rocket' ? 0.72 : id === 'missile' ? 0.8 : 0.95);
  fpWeaponMount.add(fpM);
  const tpM = createWeaponMesh(id);
  const isLim = id === 'blue' || id === 'red' || id === 'purple';
  tpM.scale.setScalar(isLim ? 0.58 : id === 'rocket' ? 0.95 : 1.15);
  tpM.rotation.y = Math.PI; // Aim forward (+Z) matching playerRoot facing!
  tpWeaponMount.position.set(isLim ? -0.68 : -0.55, isLim ? 1.24 : 1.05, isLim ? 0.52 : 0.42);
  tpWeaponMount.add(tpM);
  const w = WEAPONS[id];
  pcFireBtn.textContent = `[F] ${w.icon} Fire`;
  btnFire.textContent = `${w.icon}`;
  renderWeaponBar();
  syncModeUI();
}

function cycleWeapon() {
  const list = WEAPON_ORDER.filter((id) => ownedWeapons.has(id));
  if (list.length < 2) return;
  const idx = list.indexOf(equippedWeapon);
  selectWeapon(list[(idx + 1) % list.length]);
}

function unlockWeapon(id, equip = true) {
  if (!WEAPONS[id]) return;
  const isNew = !ownedWeapons.has(id);
  ownedWeapons.add(id);
  if (isNew) {
    sound.playPickup();
    achievements.unlock('armed');
    if (id === 'universe') achievements.unlock('cosmic_doom');
    if (id === 'blue') achievements.unlock('limitless_blue');
    if (id === 'red') achievements.unlock('limitless_red');
    if (id === 'purple') achievements.unlock('hollow_purple');
    const w = WEAPONS[id];
    spawnBurst(_vA.copy(playerRoot.position).add(_vB.set(0, 2.0, 0)), [w.color, 0xffffff], 10, 5, 7, 0.75);
    const mixHint = (id === 'blue' && ownedWeapons.has('red')) || (id === 'red' && ownedWeapons.has('blue'))
      ? ' BOTH ORBS READY — PRESS MIX [X] FOR HOLLOW PURPLE!'
      : '';
    showCaption(`${w.icon} UNLOCKED: ${w.name}! ${w.desc}${mixHint}`, mixHint ? 5600 : 4200);
  }
  if (equip || !equippedWeapon) selectWeapon(id);
  else { renderWeaponBar(); syncModeUI(); }
}

function updateDestructionHUD() {
  const total = Math.max(1, world.destructibles.length);
  destPct.textContent = `${Math.min(100, Math.round((destroyedCount / total) * 100))}%`;
}

function updateQuestHUD() {
  const lines = [];
  if (questState.sword === 'active') lines.push('⚔️ Touch Sun Crystal (Ruins)');
  if (questState.saber === 'active') lines.push(`🗡️ Disco Jump ${questState.discoJumps}/3`);
  if (questState.missile === 'active') lines.push(`🚀 Magma Cores ${questState.cores}/3`);
  if (lines.length) {
    questPill.textContent = lines.join(' · ');
    questPill.classList.remove('hidden');
  } else {
    questPill.classList.add('hidden');
  }
}

const swGeo = new THREE.SphereGeometry(1, 24, 18);
const clodGeo = new THREE.DodecahedronGeometry(0.28, 0);
const leafGeo = new THREE.PlaneGeometry(0.42, 0.24);
const logGeo = new THREE.CylinderGeometry(0.18, 0.22, 1.35, 6);
const boulderGeo = new THREE.DodecahedronGeometry(1.45, 0);
const dustRingGeo = new THREE.RingGeometry(0.6, 1.2, 18);
dustRingGeo.rotateX(-Math.PI / 2);
const warnRingGeo = new THREE.RingGeometry(2.05, 2.42, 28);
warnRingGeo.rotateX(-Math.PI / 2);
const warnFillGeo = new THREE.CircleGeometry(2.05, 24);
warnFillGeo.rotateX(-Math.PI / 2);
const crackGeo = new THREE.BoxGeometry(0.92, 0.14, 0.92);
const crackInnerGeo = new THREE.BoxGeometry(0.84, 0.08, 0.84);
const crackInnerMat = new THREE.MeshBasicMaterial({ color: 0xe6be8a });

const debrisChunks = []; // bouncing dirt clods & falling wood logs!
const leafParticles = []; // gently fluttering green/pink leaves!
const crackMarks = [];   // visible bark cracks on chopped trunks!
const dustRings = [];    // expanding ground splash dust rings!
const fallingRocks = []; // dodgeable incoming mountain boulders that can kill the player!
const blueVortices = []; // active Lapse: Blue vacuum singularities!
const purpleBeams = [];  // active Hollow Purple imaginary-mass erasure orbs!
let mixState = null;     // active Blue + Red -> Hollow Purple fusion animation!
let corruptLevel = 0;
let bhPhase = 'none';    // 'none' | 'bullet' | 'grow' | 'collapse'
let bhTimer = 0;
let bhRadius = 0.4;
let bhBullet = null;

// Black Hole Singularity Group (hidden until World Destroyer fires!)
const bhGroup = new THREE.Group();
bhGroup.visible = false;
const bhCore = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), new THREE.MeshBasicMaterial({ color: 0x05010a }));
bhGroup.add(bhCore);
const bhGlow = new THREE.Mesh(
  new THREE.SphereGeometry(1.18, 22, 16),
  new THREE.MeshBasicMaterial({ color: 0x7b2cbf, transparent: true, opacity: 0.42, side: THREE.BackSide, depthWrite: false })
);
bhGroup.add(bhGlow);
const bhDisk1 = new THREE.Mesh(
  new THREE.TorusGeometry(1.95, 0.19, 8, 36),
  new THREE.MeshBasicMaterial({ color: 0xf15bb5 })
);
bhDisk1.rotation.x = Math.PI * 0.42;
bhGroup.add(bhDisk1);
const bhDisk2 = new THREE.Mesh(
  new THREE.TorusGeometry(2.55, 0.1, 8, 36),
  new THREE.MeshBasicMaterial({ color: 0x00f5d4 })
);
bhDisk2.rotation.x = Math.PI * 0.52;
bhDisk2.rotation.y = 0.35;
bhGroup.add(bhDisk2);
const bhDisk3 = new THREE.Mesh(
  new THREE.TorusGeometry(3.2, 0.06, 6, 32),
  new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.85 })
);
bhDisk3.rotation.x = Math.PI * 0.36;
bhDisk3.rotation.y = -0.4;
bhGroup.add(bhDisk3);
scene.add(bhGroup);

function clearFxList(arr) {
  while (arr.length) {
    const it = arr.pop();
    const obj = it.mesh || it.m || it;
    if (obj && obj.parent) obj.parent.remove(obj);
    if (it.ring && it.ring.parent) it.ring.parent.remove(it.ring);
    if (it.mat) it.mat.dispose?.();
    if (obj && obj.material && obj.material !== crackMat && obj.material !== crackInnerMat) obj.material.dispose?.();
    if (it.ring && it.ring.material) it.ring.material.dispose?.();
  }
}
const crackMat = new THREE.MeshBasicMaterial({ color: 0x241409 });

function spawnDirtSplash(pos, count = 14, scale = 1.0) {
  const g = getGroundHeight(pos.x, pos.z);
  const fy = g.surface === 'water' ? 0.15 : g.y;
  const isSnow = pos.x >= 48 && pos.z < -76;
  const isVolc = pos.x < -56 && pos.z < -78;
  const cols = isSnow ? [0xf1f8ff, 0x90e0ef, 0xdbeafe]
    : isVolc ? [0x2b2430, 0x4a3f55, 0xff5400]
    : g.surface === 'sand' ? [0xe6c174, 0xd4a34d, 0x8b5a2b]
    : g.surface === 'wood' ? [0x9c6644, 0x7f4f24, 0xd4a373]
    : g.surface === 'water' ? [0xffffff, 0x48bfe3, 0x90e0ef]
    : [0x6f4e37, 0x5c3d2e, 0x3f7d20, 0x8d6e63];
  sound.playDirtSplash();
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(clodGeo, new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.92 }));
    const sc = (0.55 + Math.random() * 0.9) * scale;
    m.scale.set(sc, sc * (0.65 + Math.random() * 0.55), sc);
    m.position.set(pos.x + (Math.random() - 0.5) * 1.6 * scale, fy + 0.35, pos.z + (Math.random() - 0.5) * 1.6 * scale);
    scene.add(m);
    const a = Math.random() * Math.PI * 2;
    const sp = (3.5 + Math.random() * 6.5) * Math.min(1.8, scale);
    debrisChunks.push({
      mesh: m, vx: Math.cos(a) * sp, vy: (6.0 + Math.random() * 8.5) * Math.min(1.6, scale), vz: Math.sin(a) * sp,
      rx: (Math.random() - 0.5) * 12, rz: (Math.random() - 0.5) * 12, life: 1.4 + Math.random() * 0.6, floorY: fy + 0.16,
    });
  }
  const rMesh = new THREE.Mesh(dustRingGeo, new THREE.MeshBasicMaterial({ color: cols[0], transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }));
  rMesh.position.set(pos.x, fy + 0.12, pos.z);
  rMesh.scale.setScalar(0.5);
  scene.add(rMesh);
  dustRings.push({ m: rMesh, maxR: 4.2 * scale, life: 0.6, max: 0.6 });
}

function spawnTreeEffects(d, hitPos) {
  sound.playTreeCrack();
  const isSakura = d.name === 'Sakura Tree';
  const leafCols = isSakura ? [0xffb3c6, 0xff8fab, 0xffd6e0] : [0x2d6a4f, 0x40916c, 0x52b788, 0x74c69d];
  // 1) Visible dark bark crack notch with bright exposed inner-wood core!
  const crack = new THREE.Mesh(crackGeo, crackMat);
  const inner = new THREE.Mesh(crackInnerGeo, crackInnerMat);
  crack.add(inner);
  crack.position.set(d.x, d.y + 1.35, d.z);
  crack.rotation.set(0.08, Math.atan2(hitPos ? hitPos.x - d.x : 1, hitPos ? hitPos.z - d.z : 0), 0.14);
  scene.add(crack);
  crackMarks.push({ mesh: crack, life: 1.5 });
  // 2) Green/pink leaves gently fluttering downward from canopy!
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(leafGeo, new THREE.MeshBasicMaterial({ color: leafCols[i % leafCols.length], side: THREE.DoubleSide }));
    m.position.set(d.x + (Math.random() - 0.5) * 3.4, d.y + 3.6 + Math.random() * 2.8, d.z + (Math.random() - 0.5) * 3.4);
    m.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    scene.add(m);
    leafParticles.push({
      mesh: m, vx: (Math.random() - 0.5) * 3.8, vy: -1.1 - Math.random() * 1.4, vz: (Math.random() - 0.5) * 3.8,
      ph: Math.random() * Math.PI * 2, life: 2.6 + Math.random() * 1.3, max: 3.9, floorY: d.y + 0.08,
    });
  }
  // 3) Falling wooden log segments & bark chunks!
  for (let i = 0; i < 6; i++) {
    const col = i % 2 === 0 ? 0x8c5a2b : 0x5c3d2e;
    const m = new THREE.Mesh(logGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }));
    m.scale.set(0.75 + Math.random() * 0.4, 0.55 + Math.random() * 0.65, 0.75 + Math.random() * 0.4);
    m.position.set(d.x + (Math.random() - 0.5) * 1.1, d.y + 1.5 + i * 0.35, d.z + (Math.random() - 0.5) * 1.1);
    scene.add(m);
    const a = Math.random() * Math.PI * 2;
    debrisChunks.push({
      mesh: m, vx: Math.cos(a) * (3 + Math.random() * 4.5), vy: 4 + Math.random() * 4.5, vz: Math.sin(a) * (3 + Math.random() * 4.5),
      rx: (Math.random() - 0.5) * 9, rz: (Math.random() - 0.5) * 9, life: 2.8, floorY: d.y + 0.22,
    });
  }
}

function spawnMountainBoulders(mtnPos) {
  if (bhPhase !== 'none' || mode !== 'playing') return;
  sound.playBoulderWarn();
  showCaption('⚠️ INCOMING MOUNTAIN ROCKS! DODGE THE RED CIRCLES!', 2800);
  const count = 4;
  for (let i = 0; i < count; i++) {
    const spreadX = (i === 0 ? 0 : (Math.random() - 0.5) * 14);
    const spreadZ = (i === 0 ? 0 : (Math.random() - 0.5) * 14);
    const tx = THREE.MathUtils.clamp(playerRoot.position.x + spreadX, WORLD_BOUNDS.minX + 6, WORLD_BOUNDS.maxX - 6);
    const tz = THREE.MathUtils.clamp(playerRoot.position.z + spreadZ, WORLD_BOUNDS.minZ + 6, WORLD_BOUNDS.maxZ - 6);
    const gr = getGroundHeight(tx, tz);
    const fy = gr.surface === 'water' ? 0.2 : gr.y;
    const startX = mtnPos.x + (Math.random() - 0.5) * 8;
    const startY = Math.max(18, mtnPos.y + 12);
    const startZ = mtnPos.z + (Math.random() - 0.5) * 8;
    const dur = 1.65 + i * 0.36;

    const rock = new THREE.Mesh(
      boulderGeo,
      new THREE.MeshStandardMaterial({ color: 0x4a4e5a, roughness: 0.9, emissive: 0xff4500, emissiveIntensity: 0.25, flatShading: true })
    );
    rock.position.set(startX, startY, startZ);
    rock.scale.setScalar(0.85 + Math.random() * 0.45);
    scene.add(rock);

    const ring = new THREE.Mesh(
      warnRingGeo,
      new THREE.MeshBasicMaterial({ color: 0xff2244, side: THREE.DoubleSide, transparent: true, opacity: 0.94 })
    );
    const fill = new THREE.Mesh(
      warnFillGeo,
      new THREE.MeshBasicMaterial({ color: 0xff2244, side: THREE.DoubleSide, transparent: true, opacity: 0.22, depthWrite: false })
    );
    ring.add(fill);
    ring.position.set(tx, fy + 0.14, tz);
    scene.add(ring);

    fallingRocks.push({ mesh: rock, ring, sx: startX, sy: startY, sz: startZ, tx, ty: fy + 1.0, tz, t: 0, dur });
  }
}

function spawnShockwave(pos, radius, colorHex, life = 0.55) {
  const m = new THREE.Mesh(swGeo, new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.58, depthWrite: false }));
  m.position.copy(pos);
  m.scale.setScalar(0.5);
  scene.add(m);
  shockwaves.push({ m, maxR: radius, life, max: life });
}

function destroyTarget(d, hitPos = null, force = 12) {
  if (!d || d.destroyed) return false;
  d.destroyed = true;
  destroyedCount++;
  updateDestructionHUD();
  // Remove solid collider inside prop footprint so you can walk through craters!
  if (d.kind === 'mountain') {
    world.colliders.removeNear(d.x, d.z, d.r * 0.85);
    achievements.unlock('mountain_mover');
  } else {
    world.colliders.removeNear(d.x, d.z, Math.max(1.2, d.r * 0.65));
  }
  if (d.kind === 'tree' || d.kind === 'prop') achievements.unlock('lumberjack');
  if (d.kind === 'rock' || d.kind === 'building') achievements.unlock('rock_breaker');

  const bx = hitPos ? hitPos.x : d.x;
  const bz = hitPos ? hitPos.z : d.z;
  const dirX = d.x - bx, dirZ = d.z - bz;
  const dl = Math.hypot(dirX, dirZ) || 1;
  const toppleSpeed = d.kind === 'mountain' ? 0.55 : d.kind === 'tree' ? 2.4 : 1.7;
  if (d.kind === 'tree') {
    spawnTreeEffects(d, hitPos);
    d.topple = {
      t: 0, delay: 0.22, dur: 1.35, landed: false,
      ax: -dirZ / dl, az: dirX / dl,
      vx: (dirX / dl) * force * 0.12, vz: (dirZ / dl) * force * 0.12, vy: 0,
      spd: 2.1,
    };
  } else {
    d.topple = {
      t: 0, delay: 0, dur: d.kind === 'mountain' ? 1.65 : 1.05, landed: false,
      ax: -dirZ / dl, az: dirX / dl,
      vx: (dirX / dl) * force * (d.kind === 'mountain' ? 0.25 : 0.65),
      vz: (dirZ / dl) * force * (d.kind === 'mountain' ? 0.25 : 0.65),
      vy: d.kind === 'mountain' ? -2.2 : 5.2 + Math.random() * 3.5,
      spd: toppleSpeed,
    };
  }
  if (d.kind === 'mountain') {
    spawnMountainBoulders(_vA.set(d.x, Math.max(8, d.y + 8), d.z));
    spawnDirtSplash(_vA.set(d.x, d.y, d.z), 20, 1.8);
  } else if (d.kind === 'rock') {
    spawnDirtSplash(_vA.set(d.x, d.y, d.z), 12, 1.15);
  }
  const cols = d.kind === 'tree' ? [0x8c5a2b, 0x3b9d5d, 0xffb3c6]
    : d.kind === 'mountain' ? [0x5c677d, 0x3b3342, 0xff7b00, 0xdff5ff]
    : d.kind === 'rock' ? [0x7f8592, 0x4b5563, 0xffd166]
    : [0xff595e, 0xffd166, 0x4cc9f0, 0xf15bb5];
  spawnBurst(_vA.set(d.x, Math.max(2.0, d.y + 1.8), d.z), cols, d.kind === 'mountain' ? 26 : 12, d.kind === 'mountain' ? 14 : 7, d.kind === 'mountain' ? 12 : 8, d.kind === 'mountain' ? 1.4 : 0.9);
  return true;
}

const hpBgGeo = new THREE.PlaneGeometry(1.15, 0.16);
const hpFillGeo = new THREE.PlaneGeometry(1.07, 0.1);
const hpBgMat = new THREE.MeshBasicMaterial({ color: 0x160a24, side: THREE.DoubleSide });
const iceCubeGeo = new THREE.BoxGeometry(1.15, 1.85, 1.15);
const iceCubeMat = new THREE.MeshBasicMaterial({ color: 0x90e0ef, transparent: true, opacity: 0.45, depthWrite: false });

let playerHp = 100;
let playerMaxHp = 100;
let hurtFlashTimer = 0;
let meleeCooldown = 0;
let playerStrikeTimer = 0;
let playerStrikeKind = 'punch';

function updatePlayerHpUI() {
  const pct = Math.max(0, Math.min(100, Math.round((playerHp / playerMaxHp) * 100)));
  if (hpText) hpText.textContent = String(Math.max(0, Math.round(playerHp)));
  if (hpFill) hpFill.style.width = `${pct}%`;
}

function hurtPlayer(amount, fromPos, label = 'hit') {
  if (mode !== 'playing' || bhPhase !== 'none') return;
  playerHp = Math.max(0, playerHp - amount);
  updatePlayerHpUI();
  hurtFlashTimer = 0.28;
  shake = Math.max(shake, 0.55);
  sound.playPlayerHurt();
  if (fromPos) {
    const dx = playerRoot.position.x - fromPos.x, dz = playerRoot.position.z - fromPos.z;
    const dl = Math.hypot(dx, dz) || 1;
    pState.vx += (dx / dl) * 8.5;
    pState.vz += (dz / dl) * 8.5;
  }
  showCaption(`${label === 'kick' ? '🦵' : '👊'} Local ${label}ed you! (-${amount} HP)`, 1400);
  if (playerHp <= 0) {
    showEnding({
      stamp: 'KO’D!',
      emoji: '🥊',
      title: 'Beat Up by the Locals',
      desc: 'You picked a fight with the whole boardwalk and got punched and kicked straight back to spawn!',
    });
  }
}

function ensureNpcCombat(n) {
  if (n.hp !== undefined && n.hpBarGroup) return;
  n.maxHp = 100;
  n.hp = 100;
  n.aggro = false;
  n.attackCd = 0.6;
  n.attackAnim = 0;
  n.freezeTimer = 0;
  n.burnTimer = 0;

  const grp = new THREE.Group();
  grp.position.set(0, n.role === 'baby' ? 1.5 : 2.35, 0);
  const bg = new THREE.Mesh(hpBgGeo, hpBgMat);
  const fillMat = new THREE.MeshBasicMaterial({ color: 0x06d6a0, side: THREE.DoubleSide });
  const fill = new THREE.Mesh(hpFillGeo, fillMat);
  fill.position.z = 0.01;
  grp.add(bg);
  grp.add(fill);
  grp.visible = false;
  n.root.add(grp);
  n.hpBarGroup = grp;
  n.hpBarFill = fill;
  n.hpBarMat = fillMat;

  const ice = new THREE.Mesh(iceCubeGeo, iceCubeMat);
  ice.position.y = 0.95;
  ice.visible = false;
  n.root.add(ice);
  n.iceMesh = ice;
}

function updateNpcHpBar(n) {
  if (!n.hpBarGroup) return;
  const pct = Math.max(0, n.hp / n.maxHp);
  n.hpBarGroup.visible = !n.knocked && n.hp < n.maxHp && n.hp > 0;
  n.hpBarFill.scale.x = Math.max(0.02, pct);
  n.hpBarFill.position.x = -(1 - Math.max(0.02, pct)) * 0.535;
  n.hpBarMat.color.setHex(pct > 0.6 ? 0x06d6a0 : pct > 0.3 ? 0xffd166 : 0xff2a6d);
}

function damageNPC(n, dmg, origin, opts = {}) {
  if (!n || n.knocked) return;
  ensureNpcCombat(n);
  n.hp = Math.max(0, n.hp - dmg);
  n.aggro = true;
  if (opts.freeze) n.freezeTimer = 4.0;
  if (opts.burn) n.burnTimer = 3.2;
  updateNpcHpBar(n);

  if (n.hp <= 0) {
    if (n.hpBarGroup) n.hpBarGroup.visible = false;
    if (n.iceMesh) n.iceMesh.visible = false;
    blastNPC(n, origin, opts.knockback || 20, false);
    return;
  }

  // Surviving weak hit: hop back + flash sparks + get angry to punch/kick back!
  const dx = n.root.position.x - origin.x, dz = n.root.position.z - origin.z;
  const dl = Math.hypot(dx, dz) || 1;
  const push = (opts.knockback || 8) * 0.14;
  const nx = n.root.position.x + (dx / dl) * push;
  const nz = n.root.position.z + (dz / dl) * push;
  if (getGroundHeight(nx, nz).surface !== 'water') {
    const res = world.colliders.resolveXZ(nx, nz, n.root.position.y, 0.42, 0.45);
    n.root.position.x = res.x; n.root.position.z = res.z;
  }
  n.root.rotation.y = Math.atan2(-dx, -dz);
  sound.playNpcBonk();
  spawnBurst(_vA.copy(n.root.position).add(_vB.set(0, 1.4, 0)), [opts.freeze ? 0x90e0ef : opts.burn ? 0xff5400 : 0xffd166, 0xff2a6d], 7, 4, 5, 0.55);
}

function doPlayerStrike(kind = 'punch') {
  if (mode !== 'playing' || meleeCooldown > 0 || bhPhase !== 'none') return;
  if (!trophyModal.classList.contains('hidden')) return;
  sound.unlock();
  const isKick = kind === 'kick';
  meleeCooldown = isKick ? 0.42 : 0.28;
  playerStrikeTimer = isKick ? 0.3 : 0.24;
  playerStrikeKind = kind;
  if (isKick) sound.playKick(); else sound.playPunch();
  shake = Math.max(shake, isKick ? 0.28 : 0.16);

  const fx = Math.sin(camState.yaw), fz = Math.cos(camState.yaw);
  const hitX = playerRoot.position.x + fx * (isKick ? 2.6 : 2.2);
  const hitZ = playerRoot.position.z + fz * (isKick ? 2.6 : 2.2);
  spawnBurst(_vB.set(hitX, playerRoot.position.y + (isKick ? 0.85 : 1.35), hitZ), [isKick ? 0xff9f1c : 0xffd166, 0xffffff], 8, 5, 4, 0.32);

  let hitAny = false;
  for (const n of npcs) {
    if (n.knocked) continue;
    const dist = Math.hypot(n.root.position.x - hitX, n.root.position.z - hitZ);
    if (dist <= (isKick ? 3.2 : 2.7)) {
      damageNPC(n, isKick ? 34 : 24, playerRoot.position, { knockback: isKick ? 20 : 10 });
      hitAny = true;
    }
  }
  for (const d of world.destructibles) {
    if (d.destroyed || d.tier > 1) continue;
    if (Math.hypot(d.x - hitX, d.z - hitZ) <= 2.4 + d.r) {
      if (destroyTarget(d, playerRoot.position, isKick ? 12 : 8)) hitAny = true;
    }
  }
  if (!hitAny && isKick) spawnDirtSplash(_vB.set(hitX, playerRoot.position.y, hitZ), 7, 0.65);
}

function blastNPC(n, origin, force = 18, isBig = false) {
  if (!n || n.knocked) return;
  n.knocked = true;
  if (n.hpBarGroup) n.hpBarGroup.visible = false;
  if (n.iceMesh) n.iceMesh.visible = false;
  n.hp = 0; n.aggro = false;
  const dx = n.root.position.x - origin.x, dz = n.root.position.z - origin.z;
  const dl = Math.hypot(dx, dz) || 1;
  n.vx = (dx / dl) * force + (Math.random() - 0.5) * 4;
  n.vz = (dz / dl) * force + (Math.random() - 0.5) * 4;
  n.vy = (isBig ? 14 : 9) + Math.random() * 6;
  n.spinX = (Math.random() - 0.5) * 14;
  n.spinZ = (Math.random() - 0.5) * 14;
  sound.playNpcBonk();
  achievements.unlock('ragdoll_vip');
  spawnBurst(_vA.copy(n.root.position).add(_vB.set(0, 1.3, 0)), [0xffd166, 0xff595e, 0xffffff], 8, 5, 6, 0.7);
}

function triggerExplosion(pos, radius, tier, colorHex = 0xff7b00, big = false) {
  sound.playExplosion(big);
  spawnShockwave(pos, radius, colorHex, big ? 0.8 : 0.5);
  spawnDirtSplash(pos, big ? 22 : 14, big ? 1.65 : 1.05);
  spawnBurst(pos, [colorHex, 0xffd166, 0xffffff, 0x2b2430], big ? 34 : 20, big ? 17 : 10, big ? 15 : 9, big ? 1.35 : 0.95);
  shake = Math.max(shake, big ? 1.7 : 0.95);
  lightning = Math.max(lightning, big ? 2.6 : 1.1);

  let hitAny = 0;
  for (const d of world.destructibles) {
    if (d.destroyed || d.tier > tier) continue;
    const dist = Math.hypot(d.x - pos.x, d.z - pos.z);
    if (dist <= radius + d.r) {
      if (destroyTarget(d, pos, big ? 20 : 13)) hitAny++;
    }
  }
  for (const n of npcs) {
    const dist = Math.hypot(n.root.position.x - pos.x, n.root.position.z - pos.z);
    if (dist <= radius + 1.5) blastNPC(n, pos, big ? 26 : 18, big);
  }
  if (big && chaos && monster.root.position.distanceTo(pos) < radius + 24) {
    monster.root.position.y -= 10;
    showCaption('💥 Direct hit on the Kraken!', 2600);
  }
  return hitAny;
}

function triggerUniverseEnding() {
  if (universeActive || mode === 'ended') return;
  universeActive = true;
  universeTimer = 0;
  bhPhase = 'bullet';
  bhTimer = 0;
  bhRadius = 0.45;
  mode = 'awakening';
  sound.playUniverseCharge();
  showCaption('🌌 WORLD DESTROYER FIRED! THE SKY IS CORRUPTING…', 3400);
  const aim = getAimDir(_vA).clone();
  const origin = viewMode === '1p' ? camera.position.clone() : playerRoot.position.clone().add(_vB.set(0, 1.8, 0));
  const bm = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 12), new THREE.MeshBasicMaterial({ color: 0x090114 }));
  const bmRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.12, 8, 22), new THREE.MeshBasicMaterial({ color: 0xf15bb5 }));
  bm.add(bmRing);
  bm.position.copy(origin).addScaledVector(aim, 1.5);
  scene.add(bm);
  bhBullet = { mesh: bm, vel: new THREE.Vector3(Math.sin(camState.yaw) * 34, 9.5, Math.cos(camState.yaw) * 34) };
  shake = 1.1;
}

function getAimDir(out) {
  if (viewMode === '1p') {
    camera.getWorldDirection(out).normalize();
  } else {
    out.set(Math.sin(camState.yaw), THREE.MathUtils.clamp(camState.pitch * 0.45, -0.35, 0.42), Math.cos(camState.yaw)).normalize();
  }
  return out;
}

function makeLimitlessOrb(kind, rad = 1.0) {
  const g = new THREE.Group();
  const coreCol = kind === 'blue' ? 0xdff6ff : kind === 'red' ? 0xffe5ec : 0xfaf0ff;
  const midCol = kind === 'blue' ? 0x0088ff : kind === 'red' ? 0xff1e56 : 0x9b5de5;
  const rCol1 = kind === 'blue' ? 0x00f5d4 : kind === 'red' ? 0xff758f : 0x00a8ff;
  const rCol2 = kind === 'blue' ? 0x0055ff : kind === 'red' ? 0xff5400 : 0xff1e56;
  const core = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.62, 20, 16), new THREE.MeshBasicMaterial({ color: coreCol }));
  const aura = new THREE.Mesh(new THREE.SphereGeometry(rad * 1.1, 22, 16), new THREE.MeshBasicMaterial({ color: midCol, transparent: true, opacity: 0.54, depthWrite: false }));
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(rad * 1.48, rad * 0.085, 8, 32), new THREE.MeshBasicMaterial({ color: rCol1 }));
  ring1.rotation.x = Math.PI * 0.36;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(rad * 1.82, rad * 0.06, 7, 32), new THREE.MeshBasicMaterial({ color: rCol2, transparent: true, opacity: 0.85 }));
  ring2.rotation.y = Math.PI * 0.44;
  g.add(core, aura, ring1, ring2);
  g.userData = { core, aura, ring1, ring2 };
  return g;
}

function disposeGroupMeshes(g) {
  if (!g) return;
  g.traverse((o) => { if (o.isMesh && o.material) o.material.dispose?.(); });
  if (g.parent) g.parent.remove(g);
}

function triggerLimitlessMix() {
  if (mode !== 'playing' || !ownedWeapons.has('blue') || !ownedWeapons.has('red') || mixState || universeActive) return;
  if (!trophyModal.classList.contains('hidden')) return;
  sound.unlock();
  sound.playLimitlessMix();
  playerCastTimer = 1.95;
  const bOrb = makeLimitlessOrb('blue', 0.65);
  const rOrb = makeLimitlessOrb('red', 0.65);
  const pOrb = makeLimitlessOrb('purple', 0.15);
  pOrb.visible = false;
  scene.add(bOrb, rOrb, pOrb);
  mixState = { t: 0, dur: 1.85, collided: false, bOrb, rOrb, pOrb };
  showCaption('♾️ Nine Ropes · Polarized Light · Mixing BLUE + RED…', 2400);
}

function launchHollowBlue(origin, aim) {
  sound.playBlueVortex();
  shake = Math.max(shake, 0.32);
  const orb = makeLimitlessOrb('blue', 0.95);
  orb.position.copy(origin).addScaledVector(aim, 2.2);
  scene.add(orb);
  blueVortices.push({ mesh: orb, vel: aim.clone().multiplyScalar(22), life: 3.1, max: 3.1, radius: 18 });
  showCaption('🔵 Cursed Technique Lapse: BLUE!', 1500);
}

function launchHollowRed(origin, aim) {
  sound.playRedReversal();
  shake = Math.max(shake, 0.42);
  const orb = makeLimitlessOrb('red', 0.85);
  orb.position.copy(origin).addScaledVector(aim, 1.8);
  scene.add(orb);
  projectiles.push({
    mesh: orb, isGroup: true, vel: aim.clone().multiplyScalar(54), life: 1.8,
    kind: 'red', subKind: 'red', damage: 180, tier: 3, radius: 20, color: 0xff1e56,
  });
  showCaption('🔴 Cursed Technique Reversal: RED!', 1500);
}

function launchHollowPurple(origin, aim) {
  sound.playHollowPurple();
  shake = Math.max(shake, 1.15);
  lightning = Math.max(lightning, 1.9);
  const orb = makeLimitlessOrb('purple', 1.85);
  orb.position.copy(origin).addScaledVector(aim, 2.8);
  scene.add(orb);
  purpleBeams.push({ mesh: orb, vel: aim.clone().multiplyScalar(42), life: 2.75, max: 2.75, radius: 9.2 });
  spawnShockwave(orb.position, 8, 0x9b5de5, 0.45);
  showCaption('🟣 Hollow Technique: PURPLE!', 2000);
}

function fireWeapon() {
  if (mode !== 'playing' || !equippedWeapon || weaponCooldown > 0 || universeActive) return;
  if (!trophyModal.classList.contains('hidden')) return;
  sound.unlock();
  const w = WEAPONS[equippedWeapon];
  weaponCooldown = w.cooldown;
  weaponSwing = 1.0;

  if (w.kind === 'universe') {
    triggerUniverseEnding();
    return;
  }

  const aim = getAimDir(_vA).clone();
  const origin = viewMode === '1p'
    ? camera.position.clone()
    : playerRoot.position.clone().add(_vB.set(0, 1.5, 0));

  if (w.kind === 'blue') { playerCastTimer = 0.7; launchHollowBlue(origin, aim); return; }
  if (w.kind === 'red') { playerCastTimer = 0.6; launchHollowRed(origin, aim); return; }
  if (w.kind === 'purple') { playerCastTimer = 1.1; launchHollowPurple(origin, aim); return; }

  if (w.kind === 'melee') {
    if (w.id === 'axe') sound.playAxeChop();
    else if (w.id === 'saber') sound.playSaberSwing();
    else sound.playSwordSlash();
    shake = Math.max(shake, 0.28);
    const fx = Math.sin(camState.yaw), fz = Math.cos(camState.yaw);
    const hitX = playerRoot.position.x + fx * 3.0;
    const hitZ = playerRoot.position.z + fz * 3.0;
    spawnBurst(_vB.set(hitX, playerRoot.position.y + 1.3, hitZ), [w.color, 0xffffff], 8, 5, 4, 0.35);

    let cut = 0;
    for (const d of world.destructibles) {
      if (d.destroyed || d.tier > w.tier) continue;
      const dist = Math.hypot(d.x - hitX, d.z - hitZ);
      if (dist <= w.range * 0.72 + d.r) {
        if (destroyTarget(d, playerRoot.position, 10)) cut++;
      }
    }
    for (const n of npcs) {
      if (n.knocked) continue;
      const dist = Math.hypot(n.root.position.x - hitX, n.root.position.z - hitZ);
      if (dist <= w.range * 0.65) {
        damageNPC(n, w.damage || 40, playerRoot.position, { knockback: w.knockback || 14 });
        cut++;
      }
    }
    if (cut > 0) sound.playCrumble();
    else {
      // Smashing the ground directly splashes dirt & dust!
      spawnDirtSplash(_vB.set(hitX, playerRoot.position.y, hitZ), w.id === 'hammer' ? 14 : 10, w.id === 'hammer' ? 1.1 : 0.8);
      const nearMtn = world.destructibles.find((d) => !d.destroyed && d.tier > w.tier && Math.hypot(d.x - hitX, d.z - hitZ) < d.r + 5);
      if (nearMtn) showCaption(`Too tough for ${w.short}! Try the ${nearMtn.tier >= 4 ? 'Rocket Launcher' : 'Missile Launcher'}!`, 1800);
    }
    return;
  }

  // Projectile weapons: pistol, smg, shotgun (5 pellets!), freeze, flame, missile, rocket!
  const pellets = w.kind === 'shotgun' ? (w.pellets || 5) : 1;
  const speed = w.kind === 'bullet' || w.kind === 'shotgun' ? 90 : w.kind === 'freeze' ? 68 : w.kind === 'flame' ? 38 : w.kind === 'missile' ? 54 : 46;
  for (let pIdx = 0; pIdx < pellets; pIdx++) {
    const dir = aim.clone();
    if (pellets > 1) {
      dir.x += (Math.random() - 0.5) * 0.16;
      dir.y += (Math.random() - 0.5) * 0.08;
      dir.z += (Math.random() - 0.5) * 0.16;
      dir.normalize();
    }
    const isHeavy = w.kind === 'missile' || w.kind === 'rocket';
    const pMesh = isHeavy
      ? new THREE.Mesh(new THREE.CapsuleGeometry(w.kind === 'rocket' ? 0.32 : 0.22, w.kind === 'rocket' ? 1.1 : 0.7, 5, 8), new THREE.MeshBasicMaterial({ color: w.color }))
      : new THREE.Mesh(new THREE.SphereGeometry(w.kind === 'flame' ? 0.34 : w.kind === 'freeze' ? 0.26 : 0.18, 6, 6), new THREE.MeshBasicMaterial({ color: w.color }));
    if (isHeavy) pMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    pMesh.position.copy(origin).addScaledVector(dir, 1.3);
    scene.add(pMesh);
    projectiles.push({
      mesh: pMesh,
      vel: dir.multiplyScalar(speed),
      life: w.kind === 'flame' ? 0.95 : (isHeavy ? 4.2 : 1.15),
      kind: isHeavy ? w.kind : 'bullet',
      subKind: w.kind,
      damage: w.damage || 28,
      tier: w.tier,
      radius: w.blastRadius,
      color: w.color,
    });
  }

  if (w.kind === 'shotgun') { sound.playShotgun(); shake = Math.max(shake, 0.38); }
  else if (w.kind === 'freeze') { sound.playFreeze(); shake = Math.max(shake, 0.14); }
  else if (w.kind === 'flame') { sound.playFlame(); shake = Math.max(shake, 0.12); }
  else if (w.kind === 'bullet') { sound.playPistolShot(); shake = Math.max(shake, 0.14); }
  else if (w.kind === 'missile') { sound.playMissileLaunch(); shake = Math.max(shake, 0.35); }
  else { sound.playRocketLaunch(); shake = Math.max(shake, 0.5); }
}

const pState = { vx: 0, vy: 0, vz: 0, yaw: 0, onGround: true, coyote: 0, jumpBuffer: 0, stepAccum: 0 };
const camState = { yaw: 0, pitch: -0.18, dist: 7.4 };

function updateRitualPips() {
  document.getElementById('pip-tide').classList.toggle('done', ritualsDone.has('tide'));
  document.getElementById('pip-candle').classList.toggle('done', ritualsDone.has('candle'));
  document.getElementById('pip-tent').classList.toggle('done', ritualsDone.has('tent'));
}

function resetRun() {
  clearPendingTimers();
  scareAnim.stop();
  achievements.resetRun();
  ritualsDone.clear();
  ritualBeamTimer.tide = ritualBeamTimer.candle = ritualBeamTimer.tent = 0;
  Object.values(world.ritualBeams).forEach((b) => { if (b) b.material.opacity = 0; });
  updateRitualPips();

  mode = 'playing'; runTime = 0; chaos = false; chaosLevel = 0; hauntLevel = 0;
  awakeningTimer = 0; lightning = 0; shake = 0; boatEscaping = false; playerVisible = true; phoneSprint = false;
  btnSprint.classList.remove('active');
  activeInteract = null;

  // Reset weapons, destruction, quests, projectiles, shockwaves & pickups
  ownedWeapons.clear(); equippedWeapon = null; weaponCooldown = 0; weaponSwing = 0;
  clearWeaponMounts(); renderWeaponBar();
  destroyedCount = 0; universeActive = false; universeTimer = 0;
  corruptLevel = 0; bhPhase = 'none'; bhTimer = 0; bhRadius = 0.45;
  bhGroup.visible = false;
  if (bhBullet) { scene.remove(bhBullet.mesh); bhBullet = null; }
  world.skyUniforms.uCorrupt.value = 0;
  uniFlash.style.opacity = '0';
  clearFxList(debrisChunks); clearFxList(leafParticles); clearFxList(crackMarks);
  clearFxList(dustRings); clearFxList(fallingRocks);
  while (blueVortices.length) disposeGroupMeshes(blueVortices.pop().mesh);
  while (purpleBeams.length) disposeGroupMeshes(purpleBeams.pop().mesh);
  if (mixState) { disposeGroupMeshes(mixState.bOrb); disposeGroupMeshes(mixState.rOrb); disposeGroupMeshes(mixState.pOrb); mixState = null; }
  for (const c of world.clouds) { c.visible = true; c.scale.setScalar(1); c.position.y = 48 + (world.clouds.indexOf(c) % 4) * 12; }
  questState.sword = 'none'; questState.saber = 'none'; questState.discoJumps = 0;
  questState.missile = 'none'; questState.cores = 0; updateQuestHUD();
  while (projectiles.length) { const pr = projectiles.pop(); if (pr.isGroup) disposeGroupMeshes(pr.mesh); else { scene.remove(pr.mesh); pr.mesh.material?.dispose(); } }
  while (shockwaves.length) { const sw = shockwaves.pop(); scene.remove(sw.m); sw.m.material?.dispose(); }
  world.colliders.restore(colSnapshot);
  for (const d of world.destructibles) {
    d.destroyed = false; d.topple = null; d.hp = d.maxHp;
    d.obj.visible = true;
    d.obj.position.copy(d.origPos);
    d.obj.rotation.copy(d.origRot);
    d.obj.scale.copy(d.origScale);
  }
  for (const pk of pickups) { pk.collected = false; pk.root.visible = true; }
  for (const mc of world.magmaCores) { mc.collected = false; mc.mesh.visible = false; }
  updateDestructionHUD();

  playerRoot.position.set(0, 1.15, -18);
  playerRoot.rotation.set(0, 0, 0);
  stuckCandy.visible = false; fpCandy.visible = false; fpDog.visible = false;
  pState.vx = pState.vy = pState.vz = 0; pState.yaw = 0; pState.onGround = true;
  camState.yaw = 0; camState.pitch = viewMode === '1p' ? 0.04 : -0.2;

  world.candyCloud.visible = true; world.sandcastle.visible = true; world.sandcastleRuins.visible = false;
  world.colliders.removeById('sandcastle');
  world.colliders.addBox(-22, -1.5, 1.9, 1.9, 3.4, 'sandcastle');
  world.limboPole.rotation.set(0, 0, Math.PI / 2); world.limboPole.position.set(0, 1.42, 0);
  world.dunkPlank.rotation.x = 0; world.ferrisTargetSpeed = 0.28; world.bellSwing = world.bellVel = 0;
  world.lobsterSpin = 0; world.cornDogJump = 0; world.campfireBoost = 0;
  world.lighthouseBeamMat.color.setHex(0xffe066);
  world.candleFlames.forEach((f) => (f.visible = false));
  monster.eyeMats.forEach((m) => m.color.setHex(0xffe066));

  for (const n of npcs) {
    n.root.position.copy(n.home); n.root.rotation.set(0, 0, 0); n.root.visible = true;
    n.dunked = false; n.dunkFall = 0; n.knocked = false; n.vx = n.vy = n.vz = 0;
    n.hp = n.maxHp || 100; n.aggro = false; n.attackCd = 0.6; n.attackAnim = 0;
    n.freezeTimer = 0; n.burnTimer = 0;
    if (n.hpBarGroup) n.hpBarGroup.visible = false;
    if (n.iceMesh) n.iceMesh.visible = false;
  }
  playerHp = playerMaxHp; updatePlayerHpUI();
  hurtFlashTimer = 0; hurtFlash.style.opacity = '0';
  meleeCooldown = 0; playerStrikeTimer = 0;
  boat.position.set(25.5, 0.28, 30); boat.rotation.set(0, 0, 0);
  monster.root.position.set(0, -28, 84); monster.rise = 0;

  sound.setChaos(false); sound.setHaunt(0); sound.setMood('chill');
  phasePill.classList.remove('chaos'); phaseText.textContent = '☀️ Chill';
  titleScreen.classList.add('hidden'); endingModal.classList.add('hidden'); trophyModal.classList.add('hidden');
  hud.classList.remove('hidden');
  syncModeUI();
  updateCompass();
  drawMinimap();
  achievements.unlock('play');
  showCaption('Walk up to anything & tap INTERACT [E] — explore the island, 3 haunted rituals, and the Fog Bell!');
}

function showCaption(text, ms = 3800) {
  if (captionTimer) clearTimeout(captionTimer);
  captionEl.textContent = text; captionEl.classList.remove('hidden');
  captionTimer = schedule(() => captionEl.classList.add('hidden'), ms);
}

function showToast(ach) {
  // Keep ONLY 1 compact slim pill toast visible at a time so pop-ups never cover the screen!
  toastsEl.innerHTML = '';
  const el = document.createElement('div');
  el.className = `toast${ach.secret ? ' secret' : ''}`;
  el.innerHTML = `<div class="toast-icon">${ach.icon}</div><div class="toast-body"><div class="toast-t">${ach.title}</div></div>`;
  toastsEl.appendChild(el);
  schedule(() => el.remove(), 2400);
}

function openTrophies() {
  const hints = toggleHints.checked;
  trophySub.textContent = `${achievements.count} of ${achievements.total} unlocked${achievements.count === achievements.total ? ' — 100%!' : ''}`;
  trophyGrid.innerHTML = ACHIEVEMENTS.map((a) => {
    const ok = achievements.has(a.id);
    return `<div class="item${ok ? ' unlocked' : ''}${a.secret ? ' secret' : ''}"><div class="item-top"><div class="item-ico">${ok ? a.icon : '🔒'}</div><div>${ok || hints ? a.title : a.secret ? 'Secret' : 'Locked'}</div></div><div>${ok ? a.desc : hints ? a.hint : a.secret ? '???' : 'Keep exploring!'}</div></div>`;
  }).join('');
  trophyModal.classList.remove('hidden');
}

function showEnding({ stamp, emoji, title, desc }) {
  mode = 'ended'; playerVisible = false; syncModeUI();
  if (document.pointerLockElement === canvas) document.exitPointerLock?.();
  document.getElementById('ending-stamp').textContent = stamp;
  document.getElementById('ending-emoji').textContent = emoji;
  document.getElementById('ending-title').textContent = title;
  document.getElementById('ending-desc').textContent = desc;
  document.getElementById('end-new').textContent = `+${achievements.runCount}`;
  document.getElementById('end-total').textContent = `${achievements.count} / ${achievements.total}`;
  const m = Math.floor(runTime / 60), s = String(Math.floor(runTime % 60)).padStart(2, '0');
  document.getElementById('end-time').textContent = `${m}:${s}`;
  endingModal.classList.remove('hidden');
}

// --- UNIFIED GENEROUS INTERACTION ENGINE ---
function performInteract() {
  sound.unlock();
  if (mode !== 'playing') return;
  if (activeInteract && activeInteract.action) {
    sound.playInteract();
    activeInteract.action();
    return;
  }
  showCaption('Move closer to a glowing ring, booth, ritual, bell, boat, or person to interact!', 2200);
}

function completeRitual(id, achId, x, z, colorHex, msg, scareKind) {
  if (ritualsDone.has(id)) return;
  ritualsDone.add(id);
  updateRitualPips();
  ritualBeamTimer[id] = 3.2;
  playerCastTimer = 1.6;
  sound.playRitual();
  spawnBurst(_vA.set(x, 2.2, z), [colorHex, 0xffffff, 0xff2a6d], 28, 8, 12, 1.35);
  shake = Math.max(shake, 0.9);
  achievements.unlock(achId);
  showCaption(msg, 4200);

  if (id === 'tide') world.lighthouseBeamMat.color.setHex(0xff2a6d);
  if (id === 'candle') world.candleFlames.forEach((f) => (f.visible = true));

  if (ritualsDone.size === 1 || Math.random() < 0.78) {
    schedule(() => { if (mode === 'playing') triggerJumpscare(true, scareKind); }, 820);
  }
  if (ritualsDone.size === 3) {
    monster.eyeMats.forEach((m) => m.color.setHex(0xff2a6d));
    schedule(() => {
      achievements.unlock('all_rituals');
      showCaption('💀 ALL 3 RITUALS COMPLETE! The Kraken’s eyes burn crimson!', 4400);
    }, 1850);
  }
}

function triggerMonster() {
  if (chaos) return;
  chaos = true; mode = 'awakening'; awakeningTimer = 2.6;
  shake = 1.35; lightning = 3.0; world.bellVel = 8.5;
  sound.playBellAndRoar(); sound.setChaos(true);
  phasePill.classList.add('chaos'); phaseText.textContent = '🦑 CALAMARI ALERT!';
  spawnBurst(_vA.set(0, 1.5, 76), [0xffffff, 0xc7f9ff, 0x48bfe3], 28, 9, 12, 1.1);
  achievements.unlock('pier_edge');
  showCaption('UH OH. That bell definitely wasn’t decorative.', 3800);
  schedule(() => triggerJumpscare(true, 0), 950);
}

function updateInteractables() {
  const p = playerRoot.position;
  const dist = (tx, tz) => Math.hypot(p.x - tx, p.z - tz);

  // Automatic fun triggers when stepping straight onto trampolines, castle, limbo, lighthouse zone
  if (world.sandcastle.visible && dist(-22, -1.5) < 4.1) {
    world.sandcastle.visible = false; world.sandcastleRuins.visible = true;
    world.colliders.removeById('sandcastle');
    sound.playCrumble(); shake = 0.5;
    spawnBurst(_vA.set(-22, 1.8, -1.5), [0xeac06c, 0xdca54d, 0xff595e], 20, 6, 7, 0.95);
    achievements.unlock('sandcastle'); showCaption('Four hours of bucket engineering, crushed.');
  }
  if (dist(34, -6) < 2.7 && p.y <= 2.4 && pState.vy <= 1.2) {
    pState.vy = 15.2; pState.onGround = false; world.trampBounce = 1.0; sound.playBoing();
    if (!achievements.has('trampoline')) { achievements.unlock('trampoline'); showCaption('WEEEEE! Safety posters are just suggestions!'); }
  }
  if (p.x < -128 && !achievements.has('lighthouse')) {
    achievements.unlock('lighthouse'); sound.playThunder();
    showCaption('🗼 Fog thickens… the lighthouse whispers your name.');
  }

  // Unified generous interactables list (all reachable via INTERACT button or E!)
  const items = [];
  const push = (x, z, radius, label, action, ringY = 1.26) => {
    const d = dist(x, z);
    if (d <= radius) items.push({ x, z, d, label, action, ringY });
  };

  push(-9.5, -13, 7.5, world.candyCloud.visible ? '🍭 Steal Cotton Candy' : '🍭 Candy Vendor', () => {
    if (world.candyCloud.visible) {
      world.candyCloud.visible = false; stuckCandy.visible = true; fpCandy.visible = true;
      sound.playPop(); spawnBurst(_vA.set(-9.5, 3.0, -13), [0xff70a6, 0x70d6ff, 0xffffff], 18, 5, 7, 0.9);
      achievements.unlock('cotton_candy'); showCaption('Grabbed the entire cotton candy cloud!');
    } else showCaption('Vendor: "That was my only display cloud…"');
  });
  push(10, -12.5, 7.5, '🌭 Order Calamari Dog', () => {
    fpDog.visible = true; world.cornDogJump = 1.0; sound.playPop();
    spawnBurst(_vA.set(10, 5.2, -12.5), [0xffd166, 0xff595e, 0x06d6a0], 16, 5, 7, 0.9);
    achievements.unlock('corndog'); showCaption('Chef: "One sprinkled calamari dog! Don’t stare at the ocean!"');
    if (Math.random() < 0.35) schedule(() => triggerJumpscare(false, 1), 850);
  });
  push(-18, -9, 7.5, '🦞 Salute Golden Lobster', () => {
    world.lobsterSpin = 1.8; sound.playMystic();
    spawnBurst(_vA.set(-18, 4.8, -9), [0xffd166, 0xffffff, 0xff595e], 22, 6, 8, 1.0);
    achievements.unlock('lobster'); showCaption('The Golden Lobster levitates approvingly!');
    if (Math.random() < 0.4) schedule(() => triggerJumpscare(false, 3), 850);
  });
  push(22, -14, 8.0, '🔮 Read Fortune', () => {
    sound.playMystic(); spawnBurst(_vA.set(22, 3.0, -11), [0x80ffdb, 0x9b5de5, 0xffffff], 18, 5, 6, 1.0);
    achievements.unlock('fortune'); showCaption('🔮 "I see rituals… haunted coves… and giant wet noodles!"');
    if (Math.random() < 0.45) schedule(() => triggerJumpscare(false, 0), 850);
  });
  world.dunkButton.getWorldPosition(_vA);
  push(_vA.x, _vA.z, 7.0, '🤡 Press Dunk Button', () => {
    const clown = npcs.find((n) => n.role === 'clown');
    if (clown && !clown.dunked) {
      clown.dunked = true; world.dunkPlank.rotation.x = 1.35; sound.playSplash();
      spawnBurst(_vB.set(20, 3.2, -5.5), [0xffffff, 0x4cc9f0], 24, 6, 8, 1.0);
      achievements.unlock('dunk_tank'); showCaption('Clown: "MY ONE GOOD PAIR OF COMICALLY LARGE SHOES!"');
      if (Math.random() < 0.45) schedule(() => triggerJumpscare(false, 1), 800);
    } else showCaption('Clown is already thoroughly soggy.');
  });
  push(-10.5, -3.5, 6.5, '🕺 Break Limbo Pole', () => {
    world.limboPole.rotation.set(0.35, 0.25, Math.PI * 0.41); world.limboPole.position.set(0.4, 0.65, 0.5);
    sound.playCrumble(); achievements.unlock('limbo'); showCaption('You didn’t duck — you asserted dominance.');
  });
  push(12, -2.5, 7.5, '🕊️ Startle Seagulls', () => {
    sound.playSquawk(); gulls.forEach((g) => (g.scared = 1.7));
    achievements.unlock('birds'); showCaption('MINE! MINE! (You ruined seagull brunch.)');
  });
  push(-4.5, 6.2, 6.0, '👶 Inspect Baby', () => {
    sound.playPop(); achievements.unlock('baby');
    showCaption('Why is a toddler hiding behind crates with a giant lollipop?');
    if (Math.random() < 0.4) schedule(() => triggerJumpscare(false, 2), 750);
  }, 1.92);
  world.ferrisDeck.getWorldPosition(_vA);
  push(_vA.x, _vA.z, 8.0, '🎡 Crank Ferris Wheel', () => {
    world.ferrisTargetSpeed = world.ferrisTargetSpeed > 1.0 ? 0.28 : 1.75; sound.playPop();
    achievements.unlock('ferris'); showCaption('Ferris Wheel dialed straight to "SPICY"!');
  });
  push(-38, -46, 9.0, '🍹 Relax at Tiki Bar', () => {
    world.campfireBoost = 1.6; sound.playMystic();
    spawnBurst(_vA.set(-33.2, 2.2, -43.5), [0xff9f1c, 0xffd166, 0xff595e], 18, 4, 8, 1.0);
    achievements.unlock('tiki'); showCaption('🍹 Pure island chill. Crackling fire, zero stress.');
  });
  push(56, -18, 8.5, '🏐 Spike Volleyball', () => {
    world.volleyballVel = 8.4; sound.playPop();
    achievements.unlock('volleyball'); showCaption('🏐 SPIKE! Nobody saw you hit it into the ocean.');
  });
  // Rituals (big generous radius!)
  if (!ritualsDone.has('tide')) push(-148, -4, 8.5, '🌀 Tide Ritual', () => completeRitual('tide', 'ritual_tide', -148, -4, 0x00f5d4, 'The lighthouse beam bleeds crimson across the cove…', 2), 1.62);
  if (!ritualsDone.has('candle')) push(148, -2, 8.5, '🕯️ Candle Ritual', () => completeRitual('candle', 'ritual_candle', 148, -2, 0xff595e, 'Five cursed candles flare alive! Something answered…', 3), 1.48);
  if (!ritualsDone.has('tent')) push(-82, -10, 8.5, '👁️ Offering Ritual', () => completeRitual('tent', 'ritual_tent', -82, -10, 0x39ff14, 'You offered rainbow sprinkles to the eyes in the dark.', 1), 1.28);
  // Grand Pier Bell & Speedboat Escape
  push(0, 68.5, 9.0, chaos ? '🦑 DIVE INTO MAW!' : '🔔 RING FOG BELL', () => {
    if (!chaos) triggerMonster(); else p.set(0, 3.6, 75.5);
  }, 1.92);
  push(20, 30, 8.0, chaos ? '🚤 ESCAPE ON BOAT!' : '🚤 Inspect Speedboat', () => {
    if (!chaos) showCaption('Emergency escape boat! Try the rituals or ring the Fog Bell first.');
    else {
      boatEscaping = true; playerVisible = false; syncModeUI();
      sound.playBoatEscape(); achievements.unlock('escape');
      schedule(() => showEnding({ stamp: 'ESCAPED!', emoji: '🚤', title: 'Not My Problem', desc: 'While everyone screamed at a giant sea monster, you casually drove away in a speedboat.' }), 700);
    }
  }, 1.32);

  // Collect quest Magma Cores by walking close!
  if (questState.missile === 'active') {
    for (const mc of world.magmaCores) {
      if (!mc.collected && dist(mc.x, mc.z) < 4.2) {
        mc.collected = true; mc.mesh.visible = false; questState.cores++;
        sound.playPop(); spawnBurst(_vA.set(mc.x, 2.2, mc.z), [0xffd166, 0xff5400], 14, 5, 7, 0.8);
        if (questState.cores >= 3) {
          questState.missile = 'done';
          unlockWeapon('missile', true);
        } else {
          showCaption(`🔥 Magma Core ${questState.cores}/3 collected!`, 2000);
        }
        updateQuestHUD();
      }
    }
  }

  // Hidden Weapon Pickups (walk near & press E / auto-hint!)
  for (const pk of pickups) {
    if (pk.collected) continue;
    const s = pk.spec;
    const w = WEAPONS[s.id];
    if (dist(s.x, s.z) < 2.35) {
      pk.collected = true; pk.root.visible = false;
      unlockWeapon(s.id, true);
    } else {
      push(s.x, s.z, 6.2, `${w.icon} Take ${w.name}`, () => {
        if (!pk.collected) { pk.collected = true; pk.root.visible = false; unlockWeapon(s.id, true); }
      }, s.y + 0.08);
    }
  }

  // Ancient Sun Crystal quest trigger (awards Golden Sword!)
  if (questState.sword === 'active') {
    push(0, -92, 6.5, '✨ Claim Sun Crystal', () => {
      questState.sword = 'done';
      updateQuestHUD();
      unlockWeapon('sword', true);
    }, 1.3);
  }

  // Also allow talking to ANY NPC (they turn to face you, plus 3 Weapon Quests!)
  for (const n of npcs) {
    if (n.role === 'baby' || n.role === 'clown' || n.knocked) continue;
    let label = `🗣️ ${n.name}`;
    if (n.name === 'Ruins Guard' && questState.sword === 'none') label = '⚔️ Quest: Ruins Guard';
    else if (n.name === 'DJ SynthStem' && questState.saber === 'none') label = '🗡️ Quest: DJ SynthStem';
    else if (n.name === 'Lava Geologist' && questState.missile === 'none') label = '🚀 Quest: Lava Geologist';

    push(n.root.position.x, n.root.position.z, 5.2, label, () => {
      n.root.rotation.y = Math.atan2(p.x - n.root.position.x, p.z - n.root.position.z);
      n.talkTimer = 2.0;
      if (n.name === 'Ruins Guard' && questState.sword === 'none') {
        questState.sword = 'active'; updateQuestHUD();
        showCaption('Ruins Guard: "Touch the glowing Sun Crystal in the ruins center & my Golden Sword is yours!"', 4400);
      } else if (n.name === 'DJ SynthStem' && questState.saber === 'none') {
        questState.saber = 'active'; questState.discoJumps = 0; updateQuestHUD();
        showCaption('DJ SynthStem: "Jump 3 times right on the Neon Disco floor & win a glowing Plasma Saber!"', 4400);
      } else if (n.name === 'Lava Geologist' && questState.missile === 'none') {
        questState.missile = 'active'; questState.cores = 0;
        world.magmaCores.forEach((mc) => { mc.collected = false; mc.mesh.visible = true; });
        updateQuestHUD();
        showCaption('Lava Geologist: "Grab the 3 glowing golden Magma Cores around the crater for my Missile Launcher!"', 4400);
      } else {
        showCaption(`${n.name}: "${n.line}"`);
      }
    }, n.root.position.y + 0.08);
  }

  items.sort((a, b) => a.d - b.d);
  activeInteract = items[0] || null;

  if (activeInteract) {
    world.targetRing.visible = true;
    world.targetRing.position.set(activeInteract.x, activeInteract.ringY, activeInteract.z);
    btnUse.textContent = activeInteract.label;
    btnUse.classList.add('active');
    pcInteractBtn.textContent = `[E] ${activeInteract.label}`;
    pcInteractBtn.classList.add('active');
    crosshair.classList.add('ready');
  } else {
    world.targetRing.visible = false;
    btnUse.textContent = '✋ USE';
    btnUse.classList.remove('active');
    pcInteractBtn.textContent = '[E] Interact';
    pcInteractBtn.classList.remove('active');
    crosshair.classList.remove('ready');
  }

  // Secret Kraken Maw & Ocean Cannonball
  if (chaos && monster.rise > 0.5 && p.z > 72.5 && Math.abs(p.x) < 6.8 && p.y > 0.1) {
    sound.playSlurp(); lightning = 3.2; achievements.unlock('calamari_maw');
    showEnding({ stamp: 'DELICIOUS!', emoji: '🦑', title: 'Sprinkles on Calamari', desc: 'You dove straight into the Kraken’s glowing maw. Five stars. Peak boardwalk garnish.' });
    return;
  }
  if (p.z > 5.2 && p.y < 0.25 && !boatEscaping) {
    sound.playSplash(); spawnBurst(_vA.set(p.x, 0.3, p.z), [0xffffff, 0x4cc9f0], 22, 6, 8, 0.9);
    achievements.unlock('jump_sea');
    showEnding({ stamp: 'SOAKED!', emoji: '🌊', title: 'Cannonball!', desc: 'Elegantly flung yourself straight into the ocean. The lifeguards didn’t even blink.' });
  }
}

// --- MULTI-TOUCH & KEYBOARD CONTROLS ---
const joy = { active: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
const look = { active: false, id: null, lx: 0, ly: 0, sx: 0, sy: 0, moved: 0 };
const MAX_R = 46;

joyZone.addEventListener('pointerdown', (e) => {
  if (mode !== 'playing' || deviceMode !== 'phone') return;
  sound.unlock(); e.preventDefault(); e.stopPropagation();
  joy.active = true; joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.dx = joy.dy = 0;
  joyBase.style.left = `${e.clientX}px`; joyBase.style.top = `${e.clientY}px`; joyBase.style.bottom = 'auto';
  joyZone.setPointerCapture?.(e.pointerId);
});
joyZone.addEventListener('pointermove', (e) => {
  if (!joy.active || e.pointerId !== joy.id) return;
  e.preventDefault(); e.stopPropagation();
  const rx = e.clientX - joy.ox, ry = e.clientY - joy.oy, len = Math.hypot(rx, ry), c = Math.min(len, MAX_R), a = Math.atan2(ry, rx);
  const kx = Math.cos(a) * c, ky = Math.sin(a) * c;
  joyKnob.style.transform = `translate(${kx}px, ${ky}px)`;
  joy.dx = len > 8 ? kx / MAX_R : 0; joy.dy = len > 8 ? ky / MAX_R : 0;
});
function endJoy(e) {
  if (!joy.active || (e && e.pointerId !== joy.id)) return;
  joy.active = false; joy.id = null; joy.dx = joy.dy = 0;
  joyBase.style.left = ''; joyBase.style.top = ''; joyBase.style.bottom = '';
  joyKnob.style.transform = 'translate(0px, 0px)';
}
joyZone.addEventListener('pointerup', endJoy);
joyZone.addEventListener('pointercancel', endJoy);

canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'playing') return;
  sound.unlock(); e.preventDefault();
  look.active = true; look.id = e.pointerId; look.lx = look.sx = e.clientX; look.ly = look.sy = e.clientY; look.moved = 0;
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (mode !== 'playing' || !trophyModal.classList.contains('hidden')) return;
  if (document.pointerLockElement === canvas) {
    camState.yaw -= e.movementX * 0.0042;
    camState.pitch = THREE.MathUtils.clamp(camState.pitch - e.movementY * 0.0032, -0.78, 0.72);
    return;
  }
  if (!look.active || e.pointerId !== look.id) return;
  e.preventDefault();
  const dx = e.clientX - look.lx, dy = e.clientY - look.ly;
  look.moved += Math.hypot(dx, dy);
  look.lx = e.clientX; look.ly = e.clientY;
  const sens = deviceMode === 'phone' ? 0.0072 : 0.0058;
  camState.yaw -= dx * sens;
  camState.pitch = THREE.MathUtils.clamp(camState.pitch - dy * sens * 0.75, -0.78, 0.72);
});
function endLook(e) {
  if (!look.active || (e && e.pointerId !== look.id)) return;
  const wasTap = look.moved < 8 && deviceMode === 'pc' && (!e || e.button === 0);
  look.active = false; look.id = null;
  if (wasTap && mode === 'playing' && equippedWeapon) fireWeapon();
}
canvas.addEventListener('pointerup', endLook);
canvas.addEventListener('pointercancel', endLook);
canvas.addEventListener('wheel', (e) => { if (mode === 'playing' && viewMode === '3p') camState.dist = THREE.MathUtils.clamp(camState.dist + e.deltaY * 0.005, 4.0, 15.0); }, { passive: true });

function doJump() {
  if (mode !== 'playing') return;
  sound.unlock();
  // Jump buffer: remember tap for 140ms so landings feel ultra-responsive!
  pState.jumpBuffer = 0.14;
}

btnJump.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); doJump(); });
btnUse.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); performInteract(); });
btnPunch.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); doPlayerStrike('punch'); });
btnKick.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); doPlayerStrike('kick'); });
btnFire.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fireWeapon(); });
if (btnMix) btnMix.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); triggerLimitlessMix(); });
btnWpNext.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cycleWeapon(); });
btnSprint.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); phoneSprint = !phoneSprint; btnSprint.classList.toggle('active', phoneSprint); });
pcInteractBtn.addEventListener('click', performInteract);
pcPunchBtn.addEventListener('click', () => doPlayerStrike('punch'));
pcKickBtn.addEventListener('click', () => doPlayerStrike('kick'));
pcFireBtn.addEventListener('click', fireWeapon);
if (pcMixBtn) pcMixBtn.addEventListener('click', triggerLimitlessMix);

const keys = new Set();
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.code === 'Space') doJump();
  if ((e.code === 'KeyE' || e.code === 'Enter') && mode === 'playing') performInteract();
  if (e.code === 'KeyJ' && mode === 'playing') doPlayerStrike('punch');
  if (e.code === 'KeyK' && mode === 'playing') doPlayerStrike('kick');
  if (e.code === 'KeyF' && mode === 'playing') fireWeapon();
  if (e.code === 'KeyX' && mode === 'playing') triggerLimitlessMix();
  if (e.code === 'KeyB' && mode === 'playing' && charChoice === 'gojo') toggleGojoMask();
  if (e.code === 'BracketRight' && mode === 'playing') cycleWeapon();
  if (e.code === 'BracketLeft' && mode === 'playing') {
    const list = WEAPON_ORDER.filter((id) => ownedWeapons.has(id));
    if (list.length > 1) selectWeapon(list[(list.indexOf(equippedWeapon) - 1 + list.length) % list.length]);
  }
  if (e.code.startsWith('Digit') && mode === 'playing') {
    const idx = Number(e.code.replace('Digit', '')) - 1;
    const owned = WEAPON_ORDER.filter((id) => ownedWeapons.has(id));
    if (owned[idx]) selectWeapon(owned[idx]);
  }
  if (e.code === 'KeyV') setViewMode(viewMode === '1p' ? '3p' : '1p');
  if (e.code === 'KeyR' && mode !== 'title') resetRun();
  if (e.code === 'KeyM') { sound.unlock(); document.getElementById('btn-mute').textContent = sound.toggleMute() ? '🔇' : '🔊'; }
  if (e.code === 'KeyL' && mode === 'playing') {
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    else canvas.requestPointerLock?.();
  }
  if (e.code === 'Tab') { if (trophyModal.classList.contains('hidden')) openTrophies(); else trophyModal.classList.add('hidden'); }
  if (e.code === 'Escape') trophyModal.classList.add('hidden');
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  // Variable jump height: short-hop if releasing Space early!
  if (e.code === 'Space' && pState.vy > 4.2) pState.vy *= 0.58;
});

document.getElementById('title-dev-phone').addEventListener('click', () => setDeviceMode('phone'));
document.getElementById('title-dev-pc').addEventListener('click', () => setDeviceMode('pc'));
document.getElementById('title-view-1p').addEventListener('click', () => setViewMode('1p'));
document.getElementById('title-view-3p').addEventListener('click', () => setViewMode('3p'));
['robot', 'soldier', 'xbot', 'alicia', 'astronaut', 'gojo', 'toon'].forEach((k) => {
  const el = document.getElementById(`title-char-${k}`);
  if (el) el.addEventListener('click', () => setCharChoice(k));
});
btnToggleDevice.addEventListener('click', () => setDeviceMode(deviceMode === 'phone' ? 'pc' : 'phone'));
btnToggleView.addEventListener('click', () => setViewMode(viewMode === '1p' ? '3p' : '1p'));
if (btnToggleMask) btnToggleMask.addEventListener('click', () => toggleGojoMask());
function lockLandscape() {
  try {
    if (screen.orientation && typeof screen.orientation.lock === 'function') {
      const p = screen.orientation.lock('landscape');
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  } catch {}
}
const btnFullscreen = document.getElementById('btn-fullscreen');
function getFullscreenEl() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}
function enterFullscreen(wantLandscape = false) {
  const afterFs = () => { if (wantLandscape) lockLandscape(); };
  if (getFullscreenEl()) { afterFs(); return; }
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) { afterFs(); return; }
  try {
    const res = req.call(el, { navigationUI: 'hide' });
    if (res && typeof res.then === 'function') res.then(afterFs).catch(() => {});
    else afterFs();
  } catch { afterFs(); }
}
function toggleFullscreen() {
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  if (getFullscreenEl() && exit) {
    try {
      const res = exit.call(document);
      if (res && typeof res.catch === 'function') res.catch(() => {});
    } catch {}
  } else {
    enterFullscreen(isAndroid || deviceMode === 'phone');
  }
}
function syncFullscreenUI() {
  const fs = Boolean(getFullscreenEl());
  if (btnFullscreen) btnFullscreen.textContent = fs ? '⤡' : '⛶';
  if (fs && (isAndroid || deviceMode === 'phone')) lockLandscape();
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  applyRendererQuality();
  if (scareAnim.active) scareAnim.resize();
}
document.addEventListener('fullscreenchange', syncFullscreenUI);
document.addEventListener('webkitfullscreenchange', syncFullscreenUI);

// Enter fullscreen + landscape lock immediately on Android title/loading touch or PLAY!
const onTitleTouchFs = () => {
  if (isAndroid && !titleScreen.classList.contains('hidden')) enterFullscreen(true);
};
titleScreen.addEventListener('pointerdown', onTitleTouchFs, { passive: true });
titleScreen.addEventListener('touchstart', onTitleTouchFs, { passive: true });
if (btnFullscreen) btnFullscreen.addEventListener('click', toggleFullscreen);

// Settings Modal wiring
function openSettings() { syncSettingsUI(); settingsModal?.classList.remove('hidden'); }
document.getElementById('btn-settings')?.addEventListener('click', openSettings);
document.getElementById('btn-title-settings')?.addEventListener('click', openSettings);
document.getElementById('btn-close-settings')?.addEventListener('click', () => settingsModal?.classList.add('hidden'));
document.querySelectorAll('#set-gfx-seg button').forEach((b) => {
  b.addEventListener('click', () => setGfxChoice(b.dataset.gfx));
});
document.getElementById('set-dev-phone')?.addEventListener('click', () => { setDeviceMode('phone'); syncSettingsUI(); });
document.getElementById('set-dev-pc')?.addEventListener('click', () => { setDeviceMode('pc'); syncSettingsUI(); });
document.getElementById('set-view-1p')?.addEventListener('click', () => { setViewMode('1p'); syncSettingsUI(); });
document.getElementById('set-view-3p')?.addEventListener('click', () => { setViewMode('3p'); syncSettingsUI(); });
optShowFps?.addEventListener('change', () => { showFps = optShowFps.checked; localStorage.setItem('soc_fps', showFps ? '1' : '0'); applyRendererQuality(); });
optParticles?.addEventListener('change', () => { particlesEnabled = optParticles.checked; localStorage.setItem('soc_particles', particlesEnabled ? '1' : '0'); applyRendererQuality(); });
optMute?.addEventListener('change', () => { sound.unlock(); sound.setMuted(optMute.checked); document.getElementById('btn-mute').textContent = optMute.checked ? '🔇' : '🔊'; });

document.getElementById('btn-play').addEventListener('click', () => {
  if (isAndroid || deviceMode === 'phone') {
    enterFullscreen(true);
    setTimeout(() => {
      if (isAndroid && window.innerHeight > window.innerWidth) {
        showCaption('Rotate your phone sideways for the best landscape view!', 2800);
      }
    }, 650);
  }
  sound.unlock();
  sound.startMusic();
  resetRun();
});
document.getElementById('btn-again').addEventListener('click', resetRun);
document.getElementById('btn-restart').addEventListener('click', resetRun);
document.getElementById('btn-mute').addEventListener('click', () => { sound.unlock(); document.getElementById('btn-mute').textContent = sound.toggleMute() ? '🔇' : '🔊'; });
document.getElementById('btn-title-trophies').addEventListener('click', openTrophies);
document.getElementById('btn-trophies').addEventListener('click', openTrophies);
document.getElementById('btn-end-trophies').addEventListener('click', () => { endingModal.classList.add('hidden'); openTrophies(); });
document.getElementById('btn-close-trophies').addEventListener('click', () => trophyModal.classList.add('hidden'));
toggleHints.addEventListener('change', openTrophies);
document.getElementById('btn-reset').addEventListener('click', () => {
  if (confirm('Reset all unlocked trophies?')) { achievements.resetAll(); updateCounts(); openTrophies(); }
});

function getZoneInfo(x, z) {
  if (chaos) return { label: '🦑 CALAMARI ALERT!', haunt: 1, mood: 'chaos', sky: [0x150a2c, 0x3d1246, 0x88244e], fog: 0.0068, pCol: 0xff2a6d, pVy: 2.2, pSize: 0.42 };
  if (x < -126) return { label: '🗼 Haunted Cove', haunt: 0.9, mood: 'haunted', sky: [0x182136, 0x264452, 0x4d787d], fog: 0.0074, pCol: 0x80ffdb, pVy: 1.0, pSize: 0.4 };
  if (x > 126) return { label: '🕯️ Cursed Dock', haunt: 0.9, mood: 'haunted', sky: [0x1e1336, 0x3a2554, 0x583c6b], fog: 0.0072, pCol: 0xff6b8b, pVy: 1.3, pSize: 0.38 };
  if (Math.hypot(x + 82, z + 14) < 15) return { label: '👁️ Haunted Tent', haunt: 0.82, mood: 'haunted', sky: [0x1e1336, 0x3c1e54, 0x5c2f6b], fog: 0.0064, pCol: 0x39ff14, pVy: 1.1, pSize: 0.36 };
  if (x < -56 && z < -72) return { label: '🌋 Volcano Ridge', haunt: 0.25, mood: 'haunted', sky: [0x4a1525, 0x9e2f26, 0xff9f43], fog: 0.0044, pCol: 0xff7b00, pVy: 3.1, pSize: 0.72 };
  if (x >= -56 && x <= -18 && z < -68) return { label: '🌸 Sakura Garden', haunt: 0, mood: 'chill', sky: [0x5390d9, 0xf7b2c4, 0xffe8ef], fog: 0.0028, pCol: 0xffb3c6, pVy: -1.4, pSize: 0.78 };
  if (x >= 48 && z < -68) return { label: '❄️ Frosty Peak', haunt: 0, mood: 'chill', sky: [0x2c6fb8, 0xa2d2ff, 0xeef6ff], fog: 0.0034, pCol: 0xffffff, pVy: -2.2, pSize: 0.76 };
  if (x >= 46 && x <= 84 && z >= -58 && z <= -34) return { label: '🪩 Neon Disco', haunt: 0, mood: 'carnival', sky: [0x1d1148, 0x6a1b9a, 0xff5e9c], fog: 0.0032, pCol: 0x00f5d4, pVy: 1.8, pSize: 0.74 };
  if (z < -72 && Math.abs(x) < 22) return { label: '🏛️ Ancient Ruins', haunt: 0.42, mood: 'haunted', sky: [0x2d4a77, 0x856d9b, 0xffd699], fog: 0.0038, pCol: 0xffd166, pVy: 0.8, pSize: 0.36 };
  if (x < -30 && z < -36) return { label: '🍹 Chill Oasis', haunt: 0, mood: 'chill', sky: [0x158f99, 0x56cfe1, 0xffe5b4], fog: 0.0025, pCol: 0xffe97f, pVy: 0.7, pSize: 0.38 };
  if (x > 36 && z < -36) return { label: '🌳 Resort Park', haunt: 0, mood: 'chill', sky: [0x1b8ad4, 0x64d2ff, 0xfff0cc], fog: 0.0025, pCol: 0xd9ff9b, pVy: 0.6, pSize: 0.3 };
  if (z > -20 && Math.abs(x) < 34) return { label: '🎡 Carnival Pier', haunt: 0, mood: 'carnival', sky: [0x1477d4, 0x52c4ff, 0xffe9c7], fog: 0.0025, pCol: 0xffe9b8, pVy: 0.5, pSize: 0.28 };
  return { label: '☀️ Sunny Beach', haunt: 0, mood: 'chill', sky: [0x1477d4, 0x52c4ff, 0xffe9c7], fog: 0.0025, pCol: 0xfff5d6, pVy: 0.5, pSize: 0.48 };
}

function updateCompass() {
  const t = chaos
    ? { x: 22, z: 30, label: '🚤 BOAT' }
    : !ritualsDone.has('tide') ? { x: -148, z: -4, label: '🌀 TIDE' }
    : !ritualsDone.has('candle') ? { x: 148, z: -2, label: '🕯️ CANDLE' }
    : !ritualsDone.has('tent') ? { x: -82, z: -10, label: '👁️ TENT' }
    : { x: 0, z: 68.5, label: '🔔 BELL' };
  const p = playerRoot.position;
  const dx = t.x - p.x, dz = t.z - p.z, dM = Math.max(1, Math.round(Math.hypot(dx, dz)));
  let diff = Math.atan2(dx, dz) - camState.yaw;
  while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
  const arrow = Math.abs(diff) < 0.25 ? '▲' : diff > 0 ? '◀' : '▶';
  const txt = `${arrow} ${t.label} · ${dM}m`;
  if (txt !== _lastCompassTxt) { _lastCompassTxt = txt; compassEl.textContent = txt; }
}

function drawMinimap() {
  if (!mmCtx || mode === 'title') return;
  const w = minimap.width, h = minimap.height;
  mmCtx.fillStyle = chaos ? '#192242' : '#0f86bd'; mmCtx.fillRect(0, 0, w, h);
  const mx = (x) => ((x + 185) / 370) * w;
  const mz = (z) => ((z + 135) / 225) * h;
  const rect = (x1, z1, x2, z2, col) => { mmCtx.fillStyle = col; mmCtx.fillRect(mx(x1), mz(z1), mx(x2) - mx(x1), mz(z2) - mz(z1)); };
  rect(-120, -128, 120, -34, '#4cb86e');
  rect(-116, -120, -56, -80, '#362d3d'); // Volcano Ridge
  rect(-54, -120, -18, -76, '#9ad18b');  // Sakura Garden
  rect(48, -120, 116, -76, '#eef6ff');   // Frosty Peak
  rect(49, -55, 79, -37, '#2d145c');     // Neon Disco
  rect(-120, -34, 120, 4, '#f5d78c');
  rect(-130, -18, -118, -6, '#5d505c'); rect(-176, -34, -128, 28, '#626875');
  rect(118, -17, 130, -5, '#5d505c'); rect(128, -30, 176, 28, '#554957');
  rect(-7.2, -7, 7.2, 62, '#c88e5c'); rect(-16.5, 62, 16.5, 73.5, '#c88e5c'); rect(6.8, 26, 23.5, 34, '#c88e5c');
  const dot = (x, z, col, r = 2.6) => { mmCtx.fillStyle = col; mmCtx.beginPath(); mmCtx.arc(mx(x), mz(z), r, 0, Math.PI * 2); mmCtx.fill(); };
  dot(-72, -68, '#2ec4b6', 4.0);
  dot(-86, -100, '#ff5400', 2.6);
  dot(-36, -98, '#ffb3c6', 2.4);
  dot(82, -98, '#90e0ef', 2.6);
  dot(64, -46, '#00f5d4', 2.2);
  // Show living crowd dots on minimap!
  mmCtx.fillStyle = 'rgba(255,255,255,0.62)';
  for (let i = 0; i < npcs.length; i++) {
    mmCtx.fillRect(mx(npcs[i].root.position.x) - 0.8, mz(npcs[i].root.position.z) - 0.8, 1.6, 1.6);
  }
  if (!ritualsDone.has('tide')) dot(-148, -4, '#00f5d4', 3.0);
  if (!ritualsDone.has('candle')) dot(148, -2, '#ff595e', 3.0);
  if (!ritualsDone.has('tent')) dot(-82, -10, '#39ff14', 3.0);
  // Show uncollected Limitless power-up orbs clearly on the minimap!
  for (const pk of pickups) {
    if (pk.collected || !pk.spec.limitless) continue;
    const c = pk.spec.id === 'blue' ? '#00a8ff' : pk.spec.id === 'red' ? '#ff1e56' : '#c77dff';
    dot(pk.spec.x, pk.spec.z, c, 2.8);
  }
  dot(0, 68.5, '#ffd166', 3.0); dot(25, 30, '#ffffff', 2.4);
  dot(playerRoot.position.x, playerRoot.position.z, '#ff2a6d', 3.2);
}

// --- MAIN LOOP ---
const clock = new THREE.Clock();
let _interactAccum = 0, _compassAccum = 0, _minimapAccum = 0, _frameCount = 0;
let _lastPhaseTxt = '', _lastTrackTxt = '', _lastCompassTxt = '';
updateCounts(); syncModeUI(); applyRendererQuality();

function animate() {
  requestAnimationFrame(animate);
  if (webglLost) return;
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);
  time += dt;
  _frameCount++;

  // Rolling FPS monitor & adaptive phone graphics optimizer!
  if (rawDt > 0.001 && rawDt < 0.2) {
    fpsFrames++; fpsAccum += rawDt;
    if (adaptiveCooldown > 0) adaptiveCooldown -= rawDt;
    if (fpsAccum >= 1.5) {
      curFps = fpsFrames / fpsAccum;
      fpsFrames = 0; fpsAccum = 0;
      if (showFps && fpsPill) fpsPill.textContent = `${Math.round(curFps)} FPS`;
      if (gfxStatusEl && !settingsModal?.classList.contains('hidden')) {
        const lbl = GFX_PRESETS[activeTier]?.label || activeTier;
        gfxStatusEl.textContent = `${gfxChoice === 'auto' ? 'Auto → ' : ''}${lbl} · ${Math.round(curFps)} FPS`;
      }
      if (gfxChoice === 'auto' && mode === 'playing' && adaptiveCooldown <= 0) {
        const idx = GFX_TIERS.indexOf(activeTier);
        // Auto stops at 'low' (1.0x crisp native resolution!) — never blurs into Potato automatically!
        if (curFps < 27 && idx > 1) {
          activeTier = GFX_TIERS[idx - 1];
          highFpsStreak = 0; adaptiveCooldown = 3.5;
          applyRendererQuality();
          showToast({ icon: '⚡', title: `Graphics → ${GFX_PRESETS[activeTier].label}`, secret: false });
        } else if (curFps > 55) {
          highFpsStreak++;
          const maxAuto = deviceMode === 'phone' ? GFX_TIERS.indexOf('high') : GFX_TIERS.length - 1;
          if (highFpsStreak >= 4 && idx < maxAuto) {
            activeTier = GFX_TIERS[idx + 1];
            highFpsStreak = 0; adaptiveCooldown = 4.0;
            applyRendererQuality();
          }
        } else {
          highFpsStreak = 0;
        }
      }
    }
  }
  const preset = GFX_PRESETS[activeTier] || GFX_PRESETS.medium;

  if (mode === 'playing' || mode === 'awakening') runTime += dt;
  if (mode === 'awakening') { awakeningTimer -= dt; if (awakeningTimer <= 0) mode = 'playing'; }

  const p = playerRoot.position;
  const zInfo = mode === 'title' ? { label: '☀️ Chill', haunt: 0, mood: 'chill', sky: [0x1477d4, 0x52c4ff, 0xffe9c7], fog: 0.0025, pCol: 0xffe9b8, pVy: 0.5, pSize: 0.28 } : getZoneInfo(p.x, p.z);
  if (mode === 'playing') {
    if (zInfo.label !== _lastPhaseTxt) { _lastPhaseTxt = zInfo.label; phaseText.textContent = zInfo.label; }
    sound.setMood(zInfo.mood);
    const tName = `♪ ${sound.getTrackName()}`;
    if (tName !== _lastTrackTxt) { _lastTrackTxt = tName; trackPill.textContent = tName; }
  }

  chaosLevel = THREE.MathUtils.lerp(chaosLevel, chaos ? 1 : 0, dt * 0.9);
  hauntLevel = THREE.MathUtils.lerp(hauntLevel, chaos ? 1 : zInfo.haunt, dt * 1.6);
  sound.setHaunt(hauntLevel);
  lightning = Math.max(0, lightning - dt * 4.5);
  shake = Math.max(0, shake - dt * 1.4);

  // Smooth biome-aware sky / fog / sun / ambient particle blending + LIVE SKY CORRUPTION!
  const destFrac = Math.min(1, destroyedCount / Math.max(1, world.destructibles.length));
  const tgtCorrupt = bhPhase === 'grow' || bhPhase === 'collapse' ? 1.0
    : bhPhase === 'bullet' ? Math.min(0.85, bhTimer * 1.1)
    : destFrac > 0.12 ? Math.min(0.62, (destFrac - 0.12) * 1.2) : 0;
  corruptLevel = THREE.MathUtils.lerp(corruptLevel, tgtCorrupt, Math.min(1, dt * (bhPhase !== 'none' ? 2.8 : 1.0)));
  world.skyUniforms.uCorrupt.value = corruptLevel;
  world.skyUniforms.uTime.value = time;

  _skyTgtTop.setHex(zInfo.sky[0]); _skyTgtMid.setHex(zInfo.sky[1]); _skyTgtHor.setHex(zInfo.sky[2]);
  const skyLerp = Math.min(1, dt * 1.5);
  _skyCurTop.lerp(_skyTgtTop, skyLerp); _skyCurMid.lerp(_skyTgtMid, skyLerp); _skyCurHor.lerp(_skyTgtHor, skyLerp);
  world.skyUniforms.uTop.value.copy(_skyCurTop);
  world.skyUniforms.uMid.value.copy(_skyCurMid);
  world.skyUniforms.uHor.value.copy(_skyCurHor);
  scene.fog.color.copy(_skyCurHor).lerp(_corruptFogCol, corruptLevel * 0.72);
  scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, zInfo.fog + corruptLevel * 0.0022, skyLerp);
  hemi.intensity = THREE.MathUtils.lerp(1.1, 0.58, Math.max(hauntLevel, chaosLevel, corruptLevel * 0.85)) + lightning * 0.45;
  sun.intensity = THREE.MathUtils.lerp(1.52, 0.62, Math.max(hauntLevel, chaosLevel, corruptLevel * 0.9)) + lightning * 0.8;
  world.sunDisc.position.y = THREE.MathUtils.lerp(86, 12, Math.max(hauntLevel * 0.6, chaosLevel));
  world.sunHalo.position.copy(world.sunDisc.position);

  // Update biome-adaptive floating ambient particles (sparse update on Low/Med = 2x cheaper, still smooth!)
  const activeAmb = particlesEnabled ? preset.ambCount : 0;
  if (activeAmb > 0 && (activeTier === 'high' || activeTier === 'ultra' || _frameCount % 2 === 0)) {
    const pDt = activeTier === 'high' || activeTier === 'ultra' ? dt : dt * 2;
    ambPoints.position.set(p.x, p.y, p.z);
    ambMat.color.lerp(_ambColor.setHex(zInfo.pCol), Math.min(1, pDt * 2.5));
    ambMat.size = THREE.MathUtils.lerp(ambMat.size, zInfo.pSize, Math.min(1, pDt * 2.5));
    const aArr = ambGeo.attributes.position.array;
    const pVy = zInfo.pVy;
    for (let i = 0; i < activeAmb; i++) {
      const ix = i * 3;
      aArr[ix] += Math.sin(time * 0.9 + ambSeed[i]) * pDt * (pVy < 0 ? 1.5 : 0.7);
      aArr[ix + 1] += pVy * pDt;
      aArr[ix + 2] += Math.cos(time * 0.8 + ambSeed[i]) * pDt * (pVy < 0 ? 1.1 : 0.7);
      if (aArr[ix + 1] > 16) aArr[ix + 1] = 0.3;
      if (aArr[ix + 1] < 0.2) aArr[ix + 1] = 15.8;
    }
    ambGeo.attributes.position.needsUpdate = true;
  }

  if (chaos && mode === 'playing') {
    thunderTimer -= dt;
    if (thunderTimer <= 0) { thunderTimer = 5 + Math.random() * 5; lightning = 2.6; shake = Math.max(shake, 0.35); sound.playThunder(); }
  }

  // Animated Ocean (throttled/skipped on Low/Potato presets!), Distant Sailboats, Clouds & Buoys
  if (preset.waterRate > 0 && _frameCount % preset.waterRate === 0) {
    const wPos = world.waterMesh.geometry.attributes.position, wb = world.waterBase;
    const amp = 0.24 + chaosLevel * 0.72;
    for (let i = 0; i < wPos.count; i++) wPos.setY(i, Math.sin(wb[i * 3] * 0.09 + time * (1.5 + chaosLevel * 2)) * Math.cos(wb[i * 3 + 2] * 0.09 + time * 1.2) * amp);
    wPos.needsUpdate = true;
  }
  if (world.waterTex) {
    world.waterTex.offset.x = (time * 0.045) % 1;
    world.waterTex.offset.y = (time * 0.025) % 1;
  }
  world.waterMesh.material.color.lerpColors(_waterCalmCol, _waterDarkCol, Math.max(hauntLevel * 0.6, chaosLevel));
  // Animate clouds & boats only when NOT being swallowed by the black hole!
  if (bhPhase !== 'grow' && bhPhase !== 'collapse') {
    for (const c of world.clouds) c.position.x = c.userData.bx + Math.sin(time * 0.04 * c.userData.spd) * 28;
  }
  for (const sb of world.distantBoats) {
    sb.position.x += sb.userData.dir * sb.userData.speed * dt;
    if (sb.position.x > 220) sb.position.x = -220;
    if (sb.position.x < -220) sb.position.x = 220;
    sb.rotation.z = Math.sin(time * 1.8) * 0.06;
  }
  for (let i = 0; i < world.buoys.length; i++) world.buoys[i].position.y = 0.22 + Math.sin(time * 2.2 + i) * 0.16;

  // Animated Props & Activities
  world.ferrisSpeed = THREE.MathUtils.lerp(world.ferrisSpeed, world.ferrisTargetSpeed + chaosLevel * 0.55, dt * 1.4);
  world.ferrisWheel.rotation.z += world.ferrisSpeed * dt;
  for (const g of world.ferrisGondolas) g.rotation.z = -world.ferrisWheel.rotation.z;
  world.carouselPivot.rotation.y += dt * (0.75 + chaosLevel * 1.2);
  world.lighthouseBeam.rotation.y += dt * (ritualsDone.has('tide') ? 1.85 : 0.75);
  world.campfireBoost = Math.max(0, world.campfireBoost - dt * 0.8);
  world.campfireFlame.scale.set(1 + world.campfireBoost * 0.4, 0.85 + Math.sin(time * 14) * 0.22 + world.campfireBoost, 1 + world.campfireBoost * 0.4);
  if (world.lobsterSpin > 0) {
    world.lobsterSpin = Math.max(0, world.lobsterSpin - dt);
    world.lobsterGroup.rotation.y += dt * 7;
    world.lobsterGroup.position.y = 2.55 + Math.sin(world.lobsterSpin * Math.PI * 2) * 0.8;
  } else { world.lobsterGroup.position.y = 2.55; }
  if (world.cornDogJump > 0) {
    world.cornDogJump = Math.max(0, world.cornDogJump - dt * 1.5);
    world.cornDogSign.position.y = 5.65 + Math.sin(world.cornDogJump * Math.PI) * 2.0;
    world.cornDogSign.rotation.y += dt * 9;
  } else { world.cornDogSign.position.y = 5.65; world.cornDogSign.rotation.y += dt * 1.4; }
  if (world.volleyballVel > 0 || world.volleyballY > 3.1) {
    world.volleyballVel -= 14 * dt; world.volleyballY += world.volleyballVel * dt;
    if (world.volleyballY <= 3.1) { world.volleyballY = 3.1; world.volleyballVel = 0; }
    world.volleyball.position.y = world.volleyballY;
  } else world.volleyball.position.y = 3.1 + Math.sin(time * 2.8) * 0.15;
  world.bellVel += -world.bellSwing * 14 * dt; world.bellVel *= Math.pow(0.18, dt); world.bellSwing += world.bellVel * dt; world.bellPivot.rotation.x = world.bellSwing;
  if (world.candyCloud.visible) world.candyCloud.rotation.y += dt * 0.9;
  world.crystalBall.position.y = 1.9 + Math.sin(time * 3) * 0.14;
  if (world.trampBounce > 0) { world.trampBounce = Math.max(0, world.trampBounce - dt * 2.5); world.trampPad.position.y = 0.72 - Math.sin(world.trampBounce * Math.PI * 3) * world.trampBounce * 0.3; }
  for (let i = 0; i < world.stringBulbs.length; i++) world.stringBulbs[i].emissiveIntensity = chaosLevel > 0.25 && Math.sin(time * 18 + i * 3) < -0.6 ? 0.2 : 1.1;
  for (const e of world.tentEyes) e.visible = Math.sin(time * 0.8) > -0.82;
  for (const fl of world.candleFlames) fl.scale.y = 1.3 + Math.sin(time * 16 + fl.position.x) * 0.3;
  for (const f of world.fireflies) { const u = f.userData; f.position.set(u.bx + Math.sin(time * 0.8 + u.ph) * 2.6, u.by + Math.sin(time * 1.5 + u.ph) * 0.7, u.bz + Math.cos(time * 0.7 + u.ph) * 2.6); }
  // Animate new biome landmarks (pulsing lava, spinning sun crystal, disco floor tiles, swimming koi fish!)
  if (world.lavaMat) world.lavaMat.emissiveIntensity = 1.15 + Math.sin(time * 2.6) * 0.35;
  if (world.sunCrystal) { world.sunCrystal.rotation.y += dt * 1.1; world.sunCrystal.position.y = 4.2 + Math.sin(time * 2.0) * 0.45; }
  if (world.discoTiles.length) {
    const pal = [0x00f5d4, 0xff2a6d, 0x9b5de5, 0xffd166, 0x4cc9f0];
    const step = Math.floor(time * 2.5);
    for (let i = 0; i < world.discoTiles.length; i++) {
      const tile = world.discoTiles[i];
      tile.mat.color.setHex(pal[(tile.idx + step) % pal.length]);
    }
  }
  for (let i = 0; i < world.koiFish.length; i++) {
    const kf = world.koiFish[i];
    kf.ang += kf.spd * dt;
    const kx = kf.cx + Math.cos(kf.ang) * kf.r;
    const kz = kf.cz + Math.sin(kf.ang) * kf.r;
    kf.mesh.rotation.z = -Math.atan2(kx - kf.mesh.position.x, kz - kf.mesh.position.z);
    kf.mesh.position.set(kx, 1.29 + Math.sin(time * 4 + i) * 0.04, kz);
  }
  Object.values(world.rituals).forEach((r) => { if (r) r.rotation.z += dt * 0.38; });
  for (const k of ['tide', 'candle', 'tent']) {
    if (ritualBeamTimer[k] > 0) {
      ritualBeamTimer[k] = Math.max(0, ritualBeamTimer[k] - dt);
      world.ritualBeams[k].material.opacity = Math.min(0.65, ritualBeamTimer[k] * 0.35);
      world.ritualBeams[k].rotation.y += dt * 3;
    } else world.ritualBeams[k].material.opacity = 0;
  }
  if (world.targetRing.visible) {
    const s = 1 + Math.sin(time * 6.5) * 0.12;
    world.targetRing.scale.set(s, s, 1);
  }

  // Spin & bob weapon pickups + Magma Cores
  for (let i = 0; i < pickups.length; i++) {
    const pk = pickups[i];
    if (pk.collected) continue;
    pk.mesh.rotation.y += dt * 1.9;
    pk.mesh.position.y = 1.28 + Math.sin(time * 2.8 + i) * 0.22;
    pk.ring.scale.setScalar(1 + Math.sin(time * 3.5 + i) * 0.1);
  }
  for (const mc of world.magmaCores) {
    if (!mc.mesh.visible) continue;
    mc.mesh.rotation.y += dt * 2.8;
    mc.mesh.position.y = 2.4 + Math.sin(time * 3.2 + mc.idx) * 0.28;
  }

  // Weapon cooldown, player punch/kick & hurt vignette decay
  if (weaponCooldown > 0) weaponCooldown = Math.max(0, weaponCooldown - dt);
  if (weaponSwing > 0) weaponSwing = Math.max(0, weaponSwing - dt * 4.5);
  if (meleeCooldown > 0) meleeCooldown = Math.max(0, meleeCooldown - dt);
  if (playerStrikeTimer > 0) playerStrikeTimer = Math.max(0, playerStrikeTimer - dt);
  if (hurtFlashTimer > 0) {
    hurtFlashTimer = Math.max(0, hurtFlashTimer - dt);
    hurtFlash.style.opacity = String(Math.min(1, hurtFlashTimer / 0.28) * 0.85);
  } else if (hurtFlash.style.opacity !== '0') {
    hurtFlash.style.opacity = '0';
  }
  if (equippedWeapon) {
    const wKind = WEAPONS[equippedWeapon].kind;
    if (wKind === 'melee') {
      const ang = Math.sin(weaponSwing * Math.PI) * 1.35;
      fpWeaponMount.rotation.set(-ang, ang * 0.45, -ang * 0.55);
      tpWeaponMount.rotation.set(-ang * 1.1, 0, -ang * 0.45);
    } else {
      const kick = Math.sin(weaponSwing * Math.PI) * 0.22;
      fpWeaponMount.rotation.set(kick * 0.9, 0, 0);
      fpWeaponMount.position.z = -0.62 + kick * 0.4;
      tpWeaponMount.rotation.set(kick * 0.6, 0, 0);
    }
  }

  // Update flying bullets, missiles, and mountain-busting rockets!
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    pr.life -= dt;
    if (pr.kind !== 'bullet') {
      // Smoke/ember trail behind missiles & rockets!
      if (Math.random() < 0.75) spawnBurst(pr.mesh.position, [pr.color, 0xffe066, 0x4b5563], 1, 1.4, 0.8, 0.35);
    }
    pr.mesh.position.addScaledVector(pr.vel, dt);
    const px = pr.mesh.position.x, py = pr.mesh.position.y, pz = pr.mesh.position.z;
    let exploded = pr.life <= 0;

    // Ground/ocean impact
    const gr = getGroundHeight(px, pz);
    const floorY = gr.surface === 'water' ? 0.1 : gr.y;
    if (py <= floorY + 0.15) exploded = true;

    // Hit NPC? Weak projectiles deal HP damage & aggro; rockets/missiles trigger instant multi-enemy blast!
    if (!exploded) {
      for (const n of npcs) {
        if (n.knocked) continue;
        if (Math.hypot(n.root.position.x - px, n.root.position.z - pz) < 1.3 && Math.abs(py - (n.root.position.y + 1.0)) < 1.6) {
          if (pr.kind === 'bullet') {
            damageNPC(n, pr.damage || 28, pr.mesh.position, {
              freeze: pr.subKind === 'freeze',
              burn: pr.subKind === 'flame',
              knockback: pr.subKind === 'shotgun' ? 14 : 8,
            });
          }
          exploded = true;
          break;
        }
      }
    }
    // Hit destructible prop / rock / building / mountain?
    if (!exploded) {
      for (const d of world.destructibles) {
        if (d.destroyed) continue;
        const hLim = d.kind === 'mountain' ? 42 : d.kind === 'building' ? 16 : 9;
        if (Math.hypot(d.x - px, d.z - pz) < d.r + 0.8 && py <= Math.max(4, d.y + hLim)) {
          if (pr.kind === 'bullet') {
            if (d.tier <= pr.tier) destroyTarget(d, pr.mesh.position, 10);
            else showCaption(`Armor too thick! Use ${d.tier >= 4 ? 'Rocket Launcher' : 'Missile Launcher'}!`, 1800);
          }
          exploded = true;
          break;
        }
      }
    }
    if (exploded) {
      if (pr.kind === 'red') {
        // Reversal: Red -> HUGE 2x outward repulsive shockwave!
        spawnShockwave(pr.mesh.position, pr.radius, 0xff1e56, 0.72);
        spawnShockwave(pr.mesh.position, pr.radius * 0.65, 0xffffff, 0.35);
        spawnDirtSplash(pr.mesh.position, 18, 1.5);
        spawnBurst(pr.mesh.position, [0xff1e56, 0xff758f, 0xffffff, 0xff5400], 30, 18, 13, 1.0);
        shake = Math.max(shake, 1.25);
        lightning = Math.max(lightning, 1.2);
        for (const d of world.destructibles) {
          if (d.destroyed || d.tier > pr.tier) continue;
          if (Math.hypot(d.x - pr.mesh.position.x, d.z - pr.mesh.position.z) <= pr.radius + d.r) destroyTarget(d, pr.mesh.position, 26);
        }
        for (const n of npcs) {
          if (Math.hypot(n.root.position.x - pr.mesh.position.x, n.root.position.z - pr.mesh.position.z) <= pr.radius + 2.0) blastNPC(n, pr.mesh.position, 42, true);
        }
      } else if (pr.kind === 'missile') triggerExplosion(pr.mesh.position, pr.radius, pr.tier, pr.color, false);
      else if (pr.kind === 'rocket') triggerExplosion(pr.mesh.position, pr.radius, pr.tier, pr.color, true);
      else {
        spawnDirtSplash(pr.mesh.position, 6, 0.52);
        spawnBurst(pr.mesh.position, [pr.color, 0xffffff], 7, 4, 4, 0.4);
      }
      if (pr.isGroup) disposeGroupMeshes(pr.mesh);
      else { scene.remove(pr.mesh); pr.mesh.material?.dispose(); }
      projectiles.splice(i, 1);
    }
  }

  // Update Active Lapse: Blue vacuum singularities (pulls NPCs, debris & props inward, then implodes!)
  for (let i = blueVortices.length - 1; i >= 0; i--) {
    const bv = blueVortices[i];
    bv.life -= dt;
    const damp = Math.max(0.15, bv.life / bv.max);
    bv.mesh.position.addScaledVector(bv.vel, dt * damp * 0.65);
    const { ring1, ring2, aura } = bv.mesh.userData;
    ring1.rotation.z += dt * 7.5; ring1.rotation.x += dt * 3.0;
    ring2.rotation.x -= dt * 8.2; ring2.rotation.y += dt * 4.5;
    aura.scale.setScalar(0.95 + Math.sin(time * 18) * 0.14);
    const bp = bv.mesh.position;
    if (Math.random() < 0.7) spawnBurst(_vA.set(bp.x + (Math.random() - 0.5) * 6, bp.y + (Math.random() - 0.5) * 3, bp.z + (Math.random() - 0.5) * 6), [0x00a8ff, 0x00f5d4, 0xffffff], 1, 2.5, 1.5, 0.35);
    // Gravitational inward pull on NPCs!
    for (const n of npcs) {
      if (n.knocked) continue;
      const dx = bp.x - n.root.position.x, dz = bp.z - n.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < bv.radius && dist > 0.8) {
        const pull = (1 - dist / bv.radius) * 18 * dt;
        n.root.position.x += (dx / dist) * pull;
        n.root.position.z += (dz / dist) * pull;
        n.root.rotation.y += dt * 6;
      } else if (dist <= 1.8) {
        damageNPC(n, 45 * dt, bp, { knockback: 2 });
      }
    }
    // Pull loose debris clods inward toward the negative-space core!
    for (const ch of debrisChunks) {
      const dx = bp.x - ch.mesh.position.x, dy = bp.y - ch.mesh.position.y, dz = bp.z - ch.mesh.position.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < bv.radius && dist > 0.5) {
        ch.vx += (dx / dist) * 38 * dt; ch.vy += (dy / dist) * 38 * dt; ch.vz += (dz / dist) * 38 * dt;
      }
    }
    if (bv.life <= 0) {
      triggerExplosion(bp, 14, 3, 0x00a8ff, false);
      disposeGroupMeshes(bv.mesh);
      blueVortices.splice(i, 1);
    }
  }

  // Update Active Hollow Purple piercing erasure orbs (vaporizes EVERYTHING in its path!)
  for (let i = purpleBeams.length - 1; i >= 0; i--) {
    const pb = purpleBeams[i];
    pb.life -= dt;
    pb.mesh.position.addScaledVector(pb.vel, dt);
    const { ring1, ring2, aura } = pb.mesh.userData;
    ring1.rotation.z += dt * 11; ring2.rotation.x -= dt * 12;
    aura.scale.setScalar(1.0 + Math.sin(time * 24) * 0.16);
    const pp = pb.mesh.position;
    if (_frameCount % 2 === 0) {
      spawnBurst(pp, [0x9b5de5, 0xf15bb5, 0x00a8ff, 0xff1e56, 0xffffff], 2, 7, 5, 0.55);
      spawnShockwave(pp, 4.8, 0x9b5de5, 0.25);
    }
    for (const d of world.destructibles) {
      if (d.destroyed || d.tier > 5) continue;
      if (Math.hypot(d.x - pp.x, d.z - pp.z) <= pb.radius + d.r) destroyTarget(d, pp, 32);
    }
    for (const n of npcs) {
      if (n.knocked) continue;
      if (Math.hypot(n.root.position.x - pp.x, n.root.position.z - pp.z) <= pb.radius + 2.2) blastNPC(n, pp, 38, true);
    }
    if (pb.life <= 0) {
      spawnShockwave(pp, 18, 0xf15bb5, 0.65);
      disposeGroupMeshes(pb.mesh);
      purpleBeams.splice(i, 1);
    }
  }

  // Cinematic Blue + Red -> Hollow Purple Fusion Sequence right in front of ANY character!
  if (mixState) {
    mixState.t += dt;
    const u = Math.min(1, mixState.t / mixState.dur);
    const fx = Math.sin(camState.yaw), fz = Math.cos(camState.yaw);
    const rx = -Math.cos(camState.yaw), rz = Math.sin(camState.yaw);
    const cx = playerRoot.position.x + fx * 3.4, cy = playerRoot.position.y + 1.85, cz = playerRoot.position.z + fz * 3.4;
    if (u < 0.72) {
      const k = u / 0.72;
      const sep = (1 - k * k) * 2.5;
      const spin = k * Math.PI * 3.5;
      const ox = Math.cos(spin) * sep, oz = Math.sin(spin) * sep * 0.45;
      mixState.bOrb.position.set(cx + rx * ox, cy + Math.sin(spin) * sep * 0.25, cz + rz * ox + oz);
      mixState.rOrb.position.set(cx - rx * ox, cy - Math.sin(spin) * sep * 0.25, cz - rz * ox - oz);
      mixState.bOrb.userData.ring1.rotation.z += dt * 10;
      mixState.rOrb.userData.ring1.rotation.z -= dt * 10;
      if (_frameCount % 2 === 0) {
        spawnBurst(_vA.set(cx, cy, cz), [0x00a8ff, 0xff1e56, 0x9b5de5, 0xffffff], 2, 6, 4, 0.35);
      }
    } else {
      if (!mixState.collided) {
        mixState.collided = true;
        mixState.bOrb.visible = false; mixState.rOrb.visible = false;
        mixState.pOrb.visible = true;
        mixState.pOrb.position.set(cx, cy, cz);
        shake = Math.max(shake, 1.1);
        lightning = Math.max(lightning, 2.0);
        spawnShockwave(_vA.set(cx, cy, cz), 14, 0x9b5de5, 0.65);
        spawnBurst(_vA.set(cx, cy, cz), [0x9b5de5, 0xf15bb5, 0x00a8ff, 0xff1e56, 0xffffff], 24, 12, 10, 0.9);
        achievements.unlock('mixed_purple');
        unlockWeapon('purple', true);
        showCaption('🟣 IMAGINARY TECHNIQUE: HOLLOW PURPLE UNLOCKED!', 3800);
      }
      const pGrow = (u - 0.72) / 0.28;
      mixState.pOrb.position.set(cx, cy, cz);
      mixState.pOrb.scale.setScalar(1 + pGrow * 9.5);
      mixState.pOrb.userData.ring1.rotation.z += dt * 14;
      mixState.pOrb.userData.ring2.rotation.x -= dt * 14;
    }
    if (u >= 1) {
      disposeGroupMeshes(mixState.bOrb);
      disposeGroupMeshes(mixState.rOrb);
      disposeGroupMeshes(mixState.pOrb);
      mixState = null;
    }
  }

  // Expanding blast shockwave domes
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.life -= dt;
    if (sw.life <= 0) { scene.remove(sw.m); sw.m.material?.dispose(); shockwaves.splice(i, 1); continue; }
    const prog = 1 - sw.life / sw.max;
    sw.m.scale.setScalar(Math.max(0.5, sw.maxR * Math.pow(prog, 0.55)));
    sw.m.material.opacity = (1 - prog) * 0.58;
  }

  // Dramatic toppling/crumbling animation for destroyed trees (with crack shudder!), booths, rocks, buildings & mountains!
  for (let i = 0; i < world.destructibles.length; i++) {
    const d = world.destructibles[i];
    if (!d.topple) continue;
    d.topple.t += dt;
    const tp = d.topple;
    if (tp.delay && tp.t < tp.delay) {
      // Tree shudders violently as the bark cracks open!
      d.obj.position.x = d.origPos.x + Math.sin(time * 75) * 0.16;
      d.obj.position.z = d.origPos.z + Math.cos(time * 68) * 0.16;
      continue;
    }
    const activeT = tp.t - (tp.delay || 0);
    if (activeT >= tp.dur) {
      d.obj.visible = false;
      d.topple = null;
      continue;
    }
    const pRatio = activeT / tp.dur;
    if (d.kind === 'tree') {
      d.obj.rotation.x += tp.ax * tp.spd * dt * 1.45;
      d.obj.rotation.z += tp.az * tp.spd * dt * 1.45;
      if (pRatio > 0.62 && !tp.landed) {
        tp.landed = true;
        spawnDirtSplash(_vA.set(d.x, d.y, d.z), 10, 0.9);
      }
      if (pRatio > 0.72) d.obj.scale.setScalar(Math.max(0.05, d.origScale.x * (1 - (pRatio - 0.72) / 0.28)));
    } else if (d.kind === 'mountain') {
      tp.vy -= 18 * dt;
      d.obj.position.x += tp.vx * dt;
      d.obj.position.z += tp.vz * dt;
      d.obj.position.y += tp.vy * dt;
      d.obj.scale.set(
        d.origScale.x * (1 + pRatio * 0.2),
        Math.max(0.05, d.origScale.y * (1 - pRatio * 0.92)),
        d.origScale.z * (1 + pRatio * 0.2)
      );
    } else {
      tp.vy -= 18 * dt;
      d.obj.position.x += tp.vx * dt;
      d.obj.position.z += tp.vz * dt;
      d.obj.position.y += tp.vy * dt;
      d.obj.rotation.x += tp.ax * tp.spd * dt * 1.4;
      d.obj.rotation.z += tp.az * tp.spd * dt * 1.4;
      if (pRatio > 0.65) d.obj.scale.setScalar(Math.max(0.05, d.origScale.x * (1 - (pRatio - 0.65) / 0.35)));
    }
  }

  // Bouncing dirt clods & falling wood log chunks
  for (let i = debrisChunks.length - 1; i >= 0; i--) {
    const ch = debrisChunks[i];
    ch.life -= dt;
    if (ch.life <= 0) { scene.remove(ch.mesh); ch.mesh.material?.dispose(); debrisChunks.splice(i, 1); continue; }
    ch.vy -= 22 * dt;
    ch.mesh.position.x += ch.vx * dt;
    ch.mesh.position.y += ch.vy * dt;
    ch.mesh.position.z += ch.vz * dt;
    ch.mesh.rotation.x += ch.rx * dt;
    ch.mesh.rotation.z += ch.rz * dt;
    if (ch.mesh.position.y < ch.floorY) {
      ch.mesh.position.y = ch.floorY;
      ch.vy *= -0.38;
      ch.vx *= 0.68; ch.vz *= 0.68;
      ch.rx *= 0.6; ch.rz *= 0.6;
    }
    if (ch.life < 0.45) ch.mesh.scale.multiplyScalar(0.92);
  }

  // Gently fluttering green/pink leaves falling from chopped trees
  for (let i = leafParticles.length - 1; i >= 0; i--) {
    const lf = leafParticles[i];
    lf.life -= dt;
    if (lf.life <= 0) { scene.remove(lf.mesh); lf.mesh.material?.dispose(); leafParticles.splice(i, 1); continue; }
    if (lf.mesh.position.y > lf.floorY) {
      lf.mesh.position.x += (lf.vx * 0.35 + Math.sin(time * 4.5 + lf.ph) * 2.2) * dt;
      lf.mesh.position.y += lf.vy * dt;
      lf.mesh.position.z += (lf.vz * 0.35 + Math.cos(time * 3.8 + lf.ph) * 1.8) * dt;
      lf.mesh.rotation.x += dt * 2.5;
      lf.mesh.rotation.z += dt * 3.1;
    }
    if (lf.life < 0.6) lf.mesh.scale.setScalar(Math.max(0.05, lf.life / 0.6));
  }

  // Expanding ground dust splash rings & bark crack cleanup
  for (let i = dustRings.length - 1; i >= 0; i--) {
    const dr = dustRings[i];
    dr.life -= dt;
    if (dr.life <= 0) { scene.remove(dr.m); dr.m.material?.dispose(); dustRings.splice(i, 1); continue; }
    const pr = 1 - dr.life / dr.max;
    dr.m.scale.setScalar(0.5 + dr.maxR * Math.pow(pr, 0.55));
    dr.m.material.opacity = (1 - pr) * 0.72;
  }
  for (let i = crackMarks.length - 1; i >= 0; i--) {
    crackMarks[i].life -= dt;
    if (crackMarks[i].life <= 0) { scene.remove(crackMarks[i].mesh); crackMarks.splice(i, 1); }
  }

  // Incoming dodgeable mountain boulders (can CRUSH the player!)
  for (let i = fallingRocks.length - 1; i >= 0; i--) {
    const rk = fallingRocks[i];
    rk.t += dt;
    const u = Math.min(1, rk.t / rk.dur);
    const arcY = Math.sin(u * Math.PI) * 18;
    rk.mesh.position.set(
      THREE.MathUtils.lerp(rk.sx, rk.tx, u),
      THREE.MathUtils.lerp(rk.sy, rk.ty, u) + arcY,
      THREE.MathUtils.lerp(rk.sz, rk.tz, u)
    );
    rk.mesh.rotation.x += dt * 5.2;
    rk.mesh.rotation.z += dt * 4.1;
    const pulse = 0.8 + Math.sin(time * (12 + u * 18)) * 0.25;
    rk.ring.scale.setScalar(pulse * (1.25 - u * 0.35));
    if (Math.random() < 0.45) spawnBurst(rk.mesh.position, [0xff7b00, 0x4b5563], 1, 1.5, 1.0, 0.3);
    if (u >= 1) {
      const impactPos = _vA.set(rk.tx, rk.ty, rk.tz);
      spawnDirtSplash(impactPos, 16, 1.35);
      spawnShockwave(impactPos, 5.5, 0xff5400, 0.45);
      sound.playExplosion(false);
      shake = Math.max(shake, 0.9);
      const hitDist = Math.hypot(playerRoot.position.x - rk.tx, playerRoot.position.z - rk.tz);
      scene.remove(rk.mesh); rk.mesh.material?.dispose();
      scene.remove(rk.ring); rk.ring.material?.dispose();
      fallingRocks.splice(i, 1);
      if (mode === 'playing' && hitDist < 2.65 && bhPhase === 'none') {
        showEnding({
          stamp: 'CRUSHED!',
          emoji: '🪨',
          title: 'Flattened by a Mountain',
          desc: 'You blew up a whole peak and stood straight inside the glowing red landing circle. Next time… dodge!',
        });
      } else if (hitDist < 6.5 && mode === 'playing') {
        showCaption('😮‍💨 WHOA! Close dodge!', 1600);
      }
    }
  }

  // --- WORLD DESTROYER BLACK-HOLE SINGULARITY SEQUENCE ---
  if (bhPhase !== 'none') {
    bhTimer += dt;
    bhDisk1.rotation.z += dt * 6.5;
    bhDisk2.rotation.z -= dt * 8.2;
    bhDisk3.rotation.y += dt * 4.5;
    if (bhPhase === 'bullet' && bhBullet) {
      bhBullet.mesh.position.addScaledVector(bhBullet.vel, dt);
      bhBullet.mesh.rotation.y += dt * 9;
      bhBullet.mesh.rotation.x += dt * 6;
      if (Math.random() < 0.8) spawnBurst(bhBullet.mesh.position, [0xf15bb5, 0x00f5d4, 0x160a24], 2, 2.5, 1.5, 0.4);
      if (bhTimer >= 0.88) {
        bhGroup.position.copy(bhBullet.mesh.position);
        bhGroup.visible = true;
        scene.remove(bhBullet.mesh); bhBullet = null;
        bhPhase = 'grow'; bhTimer = 0; bhRadius = 0.55;
        sound.playBlackHoleVortex();
        showCaption('🕳️ A BLACK HOLE OPENED! EVERYTHING IS GETTING SWALLOWED!', 3500);
        for (const d of world.destructibles) d.topple = null; // Pull directly into vortex!
      }
    } else if (bhPhase === 'grow') {
      bhRadius = Math.min(24, 0.55 + bhTimer * bhTimer * 2.15 + bhTimer * 1.4);
      bhGroup.scale.setScalar(bhRadius);
      shake = Math.max(shake, Math.min(1.8, 0.4 + bhTimer * 0.45));
      const bx = bhGroup.position.x, by = bhGroup.position.y, bz = bhGroup.position.z;
      const pullR = 14 + bhRadius * 14;
      const suckObj = (obj, speedMult = 1.0) => {
        if (!obj || !obj.visible) return false;
        const dx = bx - obj.position.x, dy = by - obj.position.y, dz = bz - obj.position.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > pullR) return false;
        if (dist < Math.max(2.2, bhRadius * 1.05)) { obj.visible = false; return true; }
        const pull = (10 + bhRadius * 2.6) * speedMult * dt / Math.max(1.5, dist * 0.14);
        // Spiral sideways tangentially + pull straight inward!
        obj.position.x += (dx / dist) * pull + (-dz / dist) * pull * 0.55;
        obj.position.y += (dy / dist) * pull + 0.8 * dt;
        obj.position.z += (dz / dist) * pull + (dx / dist) * pull * 0.55;
        obj.rotation.y += dt * 4.5;
        obj.rotation.x += dt * 2.6;
        if (dist < bhRadius * 3.5) {
          const shrink = Math.max(0.08, dist / (bhRadius * 3.5));
          obj.scale.multiplyScalar(Math.pow(shrink, dt * 3.2));
        }
        return false;
      };
      for (const d of world.destructibles) {
        if (!d.destroyed && d.obj.visible && suckObj(d.obj, d.kind === 'mountain' ? 0.8 : 1.15)) {
          d.destroyed = true; destroyedCount++; updateDestructionHUD();
        }
      }
      for (const n of npcs) suckObj(n.root, 1.2);
      for (const c of world.clouds) suckObj(c, 1.1);
      suckObj(boat, 1.25);
      if (bhTimer >= 3.25) {
        bhPhase = 'collapse'; bhTimer = 0;
        sound.playUniverseBlast();
        uniFlash.style.opacity = '1';
        for (const d of world.destructibles) { d.destroyed = true; d.obj.visible = false; }
        destroyedCount = world.destructibles.length; updateDestructionHUD();
        achievements.unlock('ending_universe');
      }
    } else if (bhPhase === 'collapse') {
      bhGroup.scale.setScalar(Math.max(0.01, bhRadius * (1 - bhTimer / 0.55)));
      if (bhTimer >= 0.65) {
        bhGroup.visible = false;
        bhPhase = 'none';
        uniFlash.style.opacity = '0.28';
        showEnding({
          stamp: 'UNIVERSE SWALLOWED!',
          emoji: '🕳️',
          title: 'Clean Slate',
          desc: 'You fired the World Destroyer bullet, corrupted the sky, and watched a growing black hole swallow every booth, tree, mountain, cloud, and NPC!',
        });
      }
    }
  }

  // Player Movement
  let moving = false, hSpeed = 0;
  if (mode === 'playing' && trophyModal.classList.contains('hidden')) {
    if (keys.has('ArrowLeft') || keys.has('KeyQ')) camState.yaw += dt * 2.1;
    if (keys.has('ArrowRight') || keys.has('KeyC')) camState.yaw -= dt * 2.1;
    let fwd = -joy.dy, strafe = joy.dx;
    if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
    if (keys.has('KeyD')) strafe += 1;
    if (keys.has('KeyA')) strafe -= 1;
    const len = Math.hypot(fwd, strafe);
    if (len > 1) { fwd /= len; strafe /= len; }
    const fx = Math.sin(camState.yaw), fz = Math.cos(camState.yaw), rx = -Math.cos(camState.yaw), rz = Math.sin(camState.yaw);
    const sprinting = phoneSprint || keys.has('ShiftLeft') || keys.has('ShiftRight');
    const spd = sprinting ? 18.0 : 11.2;
    pState.vx = THREE.MathUtils.lerp(pState.vx, (fx * fwd + rx * strafe) * spd, dt * 12);
    pState.vz = THREE.MathUtils.lerp(pState.vz, (fz * fwd + rz * strafe) * spd, dt * 12);
    hSpeed = Math.hypot(pState.vx, pState.vz); moving = hSpeed > 0.5;
    if (pState.onGround) pState.coyote = 0.15; else pState.coyote = Math.max(0, pState.coyote - dt);
    if (pState.jumpBuffer > 0) pState.jumpBuffer = Math.max(0, pState.jumpBuffer - dt);
    if (pState.jumpBuffer > 0 && pState.coyote > 0) {
      pState.vy = 9.0;
      pState.onGround = false;
      pState.coyote = 0;
      pState.jumpBuffer = 0;
      sound.playJump();
      if (questState.saber === 'active' && p.x >= 49 && p.x <= 79 && p.z >= -55 && p.z <= -37) {
        questState.discoJumps++;
        spawnBurst(_vA.set(p.x, p.y + 0.5, p.z), [0x00f5d4, 0xff2a6d, 0xffd166], 16, 6, 8, 0.85);
        if (questState.discoJumps >= 3) {
          questState.saber = 'done';
          unlockWeapon('saber', true);
        } else {
          showCaption(`🪩 Disco Jump ${questState.discoJumps}/3! Keep boogieing!`, 1800);
        }
        updateQuestHUD();
      }
    }
    pState.vy -= 22 * dt;
    const prevGround = pState.onGround;
    const prevVy = pState.vy;
    let nx = THREE.MathUtils.clamp(p.x + pState.vx * dt, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
    let nz = THREE.MathUtils.clamp(p.z + pState.vz * dt, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
    // Solid world collision (smooth multi-pass sliding!) + soft NPC push-out!
    const resW = world.colliders.resolveXZ(nx, nz, p.y, 0.52, 0.45);
    const resN = world.colliders.resolveSoftEntities(resW.x, resW.z, p.y, npcs, 0.48, 0.42);
    p.x = THREE.MathUtils.clamp(resN.x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
    p.z = THREE.MathUtils.clamp(resN.z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
    p.y += pState.vy * dt;

    const g = getGroundHeight(p.x, p.z);
    // Height-aware support: land on top of crates, pedestals, or normal ground!
    const supportY = g.surface === 'water' ? -1.6 : world.colliders.getSupportHeight(p.x, p.z, p.y, g.y, 0.48, 0.58);
    if (supportY > -1.0 && p.y <= supportY) {
      p.y = supportY;
      if (pState.vy < 0) pState.vy = 0;
      pState.onGround = true;
      // Landing dust puff after jumping/bouncing!
      if (!prevGround && prevVy < -6.5) {
        spawnBurst(_vA.set(p.x, supportY + 0.12, p.z), [0xfff5d6, 0xe8d5b5], 6, 2.8, 1.8, 0.45);
      }
    } else if (supportY <= -1.0 || p.y > supportY + 0.08) {
      pState.onGround = false;
    }

    // Update player grounded contact shadow
    playerShadow.visible = viewMode === '3p' && playerVisible && supportY > -1.0;
    if (playerShadow.visible) {
      const hAbove = Math.max(0, p.y - supportY);
      playerShadow.position.set(p.x, supportY + 0.05, p.z);
      playerShadow.scale.setScalar(Math.max(0.35, 1.0 - hAbove * 0.08));
    }
    if (moving) {
      let d = Math.atan2(pState.vx, pState.vz) - pState.yaw;
      while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      pState.yaw += d * Math.min(1, dt * 14);
      if (pState.onGround) { pState.stepAccum += hSpeed * dt; if (pState.stepAccum > 2.8) { pState.stepAccum = 0; sound.playFootstep(g.surface === 'wood'); } }
    }
    playerRoot.rotation.y = pState.yaw;
    // Throttled HUD & proximity scans (massive CPU savings on low-spec phones!)
    _interactAccum += dt; _compassAccum += dt; _minimapAccum += dt;
    if (_interactAccum >= 0.08) { _interactAccum = 0; updateInteractables(); }
    if (_compassAccum >= 0.10) { _compassAccum = 0; updateCompass(); }
    if (_minimapAccum >= 0.12) { _minimapAccum = 0; drawMinimap(); }
  }

  // Animate Player Avatar (GitHub GLB AnimationMixer / VRM anime bones / procedural Classic!)
  if (playerCastTimer > 0) playerCastTimer = Math.max(0, playerCastTimer - dt);
  const pMode = playerStrikeTimer > 0 ? 'punch' : playerCastTimer > 0 ? 'cast' : !pState.onGround ? 'jump' : moving ? 'walk' : 'idle';
  playerAvatar.root.rotation.x = playerStrikeTimer > 0
    ? (playerStrikeKind === 'kick' ? -Math.sin((playerStrikeTimer / 0.3) * Math.PI) * 0.42 : Math.sin((playerStrikeTimer / 0.24) * Math.PI) * 0.32)
    : 0;
  if (playerIsImported) {
    animateGLBRig(playerAvatar, dt, time, { mode: pMode, speed: hSpeed, phase: 0 });
    _debug.playerActiveClip = playerAvatar.activeClipName || pMode;
    _debug.playerMixerTime = playerAvatar.mixer ? Number(playerAvatar.mixer.time.toFixed(3)) : 0;
  } else {
    animateHuman(playerAvatar, dt, time, { mode: pMode === 'cast' || pMode === 'punch' ? 'wave' : pMode, speed: hSpeed, phase: 0 });
    _debug.playerActiveClip = 'procedural:' + pMode;
  }

  // Animate NPCs with behind-camera culling, adaptive crowd cap & skeletal animation throttling!
  const camX = camera.position.x, camZ = camera.position.z;
  const camFx = Math.sin(camState.yaw), camFz = Math.cos(camState.yaw);
  const npcTick = Math.floor(time * 60);
  const npcCap = preset.npcCap || 48;
  let npcAnimCount = 0;
  for (let ni = 0; ni < npcs.length; ni++) {
    const n = npcs[ni];
    const sh = npcShadows[ni];
    const npx = n.root.position.x, npz = n.root.position.z;
    const dxC = npx - camX, dzC = npz - camZ;
    const distSq = dxC * dxC + dzC * dzC;
    const behindCam = mode === 'playing' && distSq > 64 && (dxC * camFx + dzC * camFz) < -3.5;
    const keepAlways = n.aggro || n.knocked || bhPhase !== 'none' || n.name === 'Ruins Guard' || n.name === 'DJ SynthStem' || n.name === 'Lava Geologist';
    if (!keepAlways && (behindCam || distSq > preset.npcCullSq || (distSq > 900 && npcAnimCount >= npcCap))) {
      n.root.visible = false;
      if (sh) sh.visible = false;
      continue;
    }
    if (!n.knocked && !n.root.visible && bhPhase === 'none') n.root.visible = true;
    npcAnimCount++;
    const far = distSq > preset.npcAnimSq;
    const skip = far ? preset.animSkip : (activeTier === 'potato' ? 2 : 1);
    const animFn = n.isGLB ? animateGLBRig : animateHuman;
    const runAnim = (opts, adt) => { if (skip <= 1 || (npcTick + ni) % skip === 0) animFn(n, adt * skip, time, opts); };
    if (sh) {
      sh.visible = !n.knocked && activeTier !== 'potato' && distSq < 6400;
      if (sh.visible) sh.position.set(npx, n.root.position.y + 0.04, npz);
    }

    // Ragdoll-yeeted NPC flying & tumbling across the island!
    if (n.knocked) {
      if (!n.root.visible) continue;
      n.vy = (n.vy || 0) - 24 * dt;
      n.root.position.x += (n.vx || 0) * dt;
      n.root.position.y += n.vy * dt;
      n.root.position.z += (n.vz || 0) * dt;
      n.root.rotation.x += (n.spinX || 8) * dt;
      n.root.rotation.z += (n.spinZ || 8) * dt;
      runAnim({ panic: true, phase: n.phase }, dt);
      if (n.root.position.y < -12) n.root.visible = false;
      continue;
    }

    // Keep damaged enemy 3D health bar always facing the player camera!
    if (n.hpBarGroup && n.hpBarGroup.visible) n.hpBarGroup.lookAt(camera.position);

    // Status effects: Frost Ray freeze + Volcano Torch burn DoT!
    if (n.burnTimer > 0 && !n.knocked) {
      n.burnTimer = Math.max(0, n.burnTimer - dt);
      n.hp = Math.max(0, n.hp - 12 * dt);
      updateNpcHpBar(n);
      if (Math.random() < 0.35) spawnBurst(_vA.set(npx, n.root.position.y + 1.3, npz), [0xff5400, 0xffd166], 1, 2.2, 4.2, 0.35);
      if (n.hp <= 0) { blastNPC(n, p, 18, false); continue; }
    }
    if (n.freezeTimer > 0 && !n.knocked) {
      n.freezeTimer = Math.max(0, n.freezeTimer - dt);
      if (n.iceMesh) n.iceMesh.visible = n.freezeTimer > 0;
      continue;
    } else if (n.iceMesh && n.iceMesh.visible) {
      n.iceMesh.visible = false;
    }

    // Hostile NPC retaliation: chase player & PUNCH or KICK back!
    if (n.aggro && !n.knocked && mode === 'playing' && bhPhase === 'none') {
      const dx = p.x - npx, dz = p.z - npz;
      const distP = Math.hypot(dx, dz);
      n.root.rotation.y = Math.atan2(dx, dz);
      if (n.attackCd > 0) n.attackCd = Math.max(0, n.attackCd - dt);
      if (n.attackAnim > 0) {
        n.attackAnim = Math.max(0, n.attackAnim - dt);
        n.root.rotation.x = Math.sin(n.attackAnim * Math.PI * 3.5) * 0.36;
      } else {
        n.root.rotation.x = 0;
      }
      if (distP > 2.4 && distP < 48) {
        const chaseSpd = 5.4;
        const tx = npx + (dx / distP) * chaseSpd * dt;
        const tz = npz + (dz / distP) * chaseSpd * dt;
        if (getGroundHeight(tx, tz).surface !== 'water') {
          const res = world.colliders.resolveXZ(tx, tz, n.root.position.y, 0.42, 0.45);
          n.root.position.x = res.x; n.root.position.z = res.z;
        }
        runAnim({ mode: 'walk', speed: 12, phase: n.phase }, dt);
      } else if (distP <= 2.75 && n.attackCd <= 0) {
        const useKick = Math.random() < 0.45;
        n.attackCd = useKick ? 1.25 : 0.9;
        n.attackAnim = 0.28;
        runAnim({ mode: 'punch', phase: n.phase }, dt);
        hurtPlayer(useKick ? 14 : 8, n.root.position, useKick ? 'kick' : 'punch');
      } else {
        runAnim({ mode: 'idle', phase: n.phase }, dt);
      }
      continue;
    }

    if (n.role === 'clown') {
      if (n.dunked) { n.dunkFall = Math.min(2.75, n.dunkFall + dt * 9); n.root.position.y = 3.9 - n.dunkFall; }
      runAnim({ mode: n.dunked ? 'jump' : 'wave', phase: n.phase, panic: n.dunked }, dt); continue;
    }
    if (n.talkTimer > 0) {
      n.talkTimer = Math.max(0, n.talkTimer - dt);
      const tYaw = Math.atan2(p.x - npx, p.z - npz);
      let dYaw = tYaw - n.root.rotation.y;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2; while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      n.root.rotation.y += dYaw * Math.min(1, dt * 8);
      runAnim({ mode: 'wave', phase: n.phase }, dt);
      continue;
    }
    if (chaos && n.panicable) {
      n.panicAngle += (Math.sin(time * 3 + n.phase) > 0 ? 1 : -1) * dt * 2.6;
      const nnx = npx + Math.cos(n.panicAngle) * 3.8 * dt;
      const nnz = npz + Math.sin(n.panicAngle) * 3.8 * dt;
      const nRes = world.colliders.resolveXZ(nnx, nnz, n.root.position.y, 0.42, 0.45);
      n.root.position.x = nRes.x; n.root.position.z = nRes.z;
      const dx = n.root.position.x - n.home.x, dz = n.root.position.z - n.home.z;
      if (dx * dx + dz * dz > 24) n.panicAngle = Math.atan2(-dz, -dx);
      n.root.rotation.y = Math.atan2(Math.cos(n.panicAngle), Math.sin(n.panicAngle));
      runAnim({ panic: true, phase: n.phase }, dt);
      continue;
    }

    const beh = n.behavior;
    if (n.floorOffset === undefined) {
      const hg = getGroundHeight(n.home.x, n.home.z);
      n.floorOffset = hg.surface === 'water' ? 0 : Math.max(0, n.home.y - hg.y);
    }
    const snapY = () => {
      const ng = getGroundHeight(n.root.position.x, n.root.position.z);
      if (ng.surface !== 'water') {
        n.root.position.y = THREE.MathUtils.lerp(n.root.position.y, ng.y + (n.floorOffset > 0.25 && ng.surface === 'grass' ? n.floorOffset : Math.min(0.16, n.floorOffset)), Math.min(1, dt * 10));
      }
    };
    if (beh === 'circle') {
      const angSpd = n.speed / Math.max(2, n.orbitR);
      n.panicAngle += angSpd * dt;
      const fx = n.cx + Math.cos(n.panicAngle) * n.orbitR;
      const fz = n.cz + Math.sin(n.panicAngle) * n.orbitR;
      n.root.rotation.y = Math.atan2(fx - npx, fz - npz);
      n.root.position.x = fx; n.root.position.z = fz;
      snapY();
      runAnim({ mode: 'walk', speed: n.speed * 1.45, phase: n.phase }, dt);
    } else if ((beh === 'route' || beh === 'jog') && n.route && n.route.length) {
      if (n.waitTimer > 0) {
        n.waitTimer = Math.max(0, n.waitTimer - dt);
        runAnim({ mode: beh === 'jog' ? 'idle' : (ni % 3 === 0 ? 'wave' : 'idle'), phase: n.phase }, dt);
      } else {
        const wp = n.route[n.routeIdx % n.route.length];
        const dx = wp[0] - npx, dz = wp[1] - npz;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.75) {
          n.routeIdx = (n.routeIdx + 1) % n.route.length;
          n.waitTimer = beh === 'jog' ? 0.1 : n.pauseDur * (0.6 + ((ni * 7) % 5) * 0.15);
          runAnim({ mode: 'idle', phase: n.phase }, dt);
        } else {
          const step = Math.min(dist, n.speed * dt);
          const nx = npx + (dx / dist) * step;
          const nz = npz + (dz / dist) * step;
          const res = world.colliders.resolveXZ(nx, nz, n.root.position.y, 0.42, 0.45);
          n.root.position.x = res.x; n.root.position.z = res.z;
          snapY();
          const targetYaw = Math.atan2(dx, dz);
          let dy = targetYaw - n.root.rotation.y;
          while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
          n.root.rotation.y += dy * Math.min(1, dt * 8);
          runAnim({ mode: 'walk', speed: beh === 'jog' ? 14.5 : n.speed * 2.2, phase: n.phase }, dt);
        }
      }
    } else if (beh === 'wander') {
      if (n.waitTimer > 0) {
        n.waitTimer = Math.max(0, n.waitTimer - dt);
        runAnim({ mode: ni % 2 === 0 ? 'wave' : 'idle', phase: n.phase }, dt);
      } else {
        const dx = n.targetX - npx, dz = n.targetZ - npz;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.75) {
          const a = Math.random() * Math.PI * 2;
          const rr = 1.6 + Math.random() * Math.max(2, n.roamR);
          n.targetX = n.home.x + Math.cos(a) * rr;
          n.targetZ = n.home.z + Math.sin(a) * rr;
          n.waitTimer = n.pauseDur * (0.7 + Math.random() * 1.1);
          runAnim({ mode: 'idle', phase: n.phase }, dt);
        } else {
          const step = Math.min(dist, n.speed * dt);
          const tx = npx + (dx / dist) * step, tz = npz + (dz / dist) * step;
          const ng = getGroundHeight(tx, tz);
          const res = ng.surface === 'water'
            ? { x: npx, z: npz }
            : world.colliders.resolveXZ(tx, tz, n.root.position.y, 0.42, 0.45);
          const moved = Math.hypot(res.x - npx, res.z - npz);
          if (ng.surface === 'water' || moved < step * 0.25) {
            // Avoid water/obstacles — turn back toward home zone!
            const a = Math.random() * Math.PI * 2;
            n.targetX = n.home.x + Math.cos(a) * n.roamR * 0.6;
            n.targetZ = n.home.z + Math.sin(a) * n.roamR * 0.6;
            n.waitTimer = 0.6;
          } else {
            n.root.position.x = res.x; n.root.position.z = res.z;
            snapY();
          }
          const targetYaw = Math.atan2(dx, dz);
          let dy = targetYaw - n.root.rotation.y;
          while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
          n.root.rotation.y += dy * Math.min(1, dt * 8);
          runAnim({ mode: 'walk', speed: n.speed * 2.1, phase: n.phase }, dt);
        }
      }
    } else {
      const m = n.role === 'dance' || beh === 'dance' ? 'dance' : n.role === 'wave' || beh === 'wave' ? 'wave' : 'idle';
      runAnim({ mode: m, phase: n.phase }, dt);
    }
  }

  // Real animated Flamingo & Parrot GLB birds soaring in circles overhead!
  for (const b of skyBirds) {
    b.ang += b.spd * dt;
    const nx = b.cx + Math.cos(b.ang) * b.r;
    const nz = b.cz + Math.sin(b.ang) * b.r;
    b.rig.root.rotation.y = Math.atan2(nx - b.rig.root.position.x, nz - b.rig.root.position.z);
    b.rig.root.position.set(nx, b.h + Math.sin(time * 2 + b.ang) * 1.1, nz);
    animateGLBRig(b.rig, dt, time, { mode: 'idle' });
  }

  for (const g of gulls) {
    g.angle += dt * (1.2 + (g.scared > 0 ? 3.2 : 0)); g.scared = Math.max(0, g.scared - dt * 0.55);
    const r = g.radius + g.scared * 8; g.g.position.set(12 + Math.cos(g.angle) * r, g.h + g.scared * 7, -2.5 + Math.sin(g.angle) * r);
    const fl = Math.sin(time * (g.scared > 0 ? 18 : 9) + g.angle) * 0.55; g.wl.rotation.z = fl; g.wr.rotation.z = -fl;
  }
  if (boatEscaping) { boat.position.x += dt * 18; boat.position.z += dt * 12; }
  else boat.position.y = 0.25 + Math.sin(time * 2.2) * (0.1 + chaosLevel * 0.25);

  if (chaos) {
    monster.rise = Math.min(1, monster.rise + dt * 0.72);
    monster.root.position.y = THREE.MathUtils.lerp(-28, 0.2, 1 - Math.pow(1 - monster.rise, 3));
    monster.mawGroup.scale.setScalar(1 + Math.sin(time * 7) * 0.08);
    for (const t of monster.tentacles) t.segs.forEach((seg, si) => {
      seg.rotation.z = Math.sin(time * 2.8 + t.phase + si * 0.65) * (0.24 + si * 0.06);
      seg.rotation.x = Math.cos(time * 2.1 + t.phase + si * 0.5) * (0.18 + si * 0.05);
    });
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i]; pt.life -= dt;
    if (pt.life <= 0) { scene.remove(pt.m); particles.splice(i, 1); continue; }
    pt.vy -= 16 * dt; pt.m.position.x += pt.vx * dt; pt.m.position.y += pt.vy * dt; pt.m.position.z += pt.vz * dt;
    pt.m.scale.setScalar(Math.max(0.05, pt.life / pt.max));
  }

  // Camera
  if (mode === 'title') {
    // Sweeping low-angle cover-art vista with clean sky space behind title logo!
    const t = time * 0.1;
    camera.position.set(Math.sin(t) * 16 - 14, 11.2 + Math.sin(t * 1.4) * 0.9, -33 + Math.cos(t) * 5);
    camera.lookAt(0, 6.6, 16);
  } else if (mode === 'awakening') {
    if (bhPhase !== 'none') {
      const targetLook = bhPhase === 'bullet' && bhBullet ? bhBullet.mesh.position : bhGroup.position;
      const fx = Math.sin(camState.yaw), fz = Math.cos(camState.yaw);
      camera.position.lerp(_vA.set(p.x - fx * 30, p.y + 13.5, p.z - fz * 30), dt * 2.5);
      camera.lookAt(targetLook.x, targetLook.y, targetLook.z);
      if (shake > 0.01) { camera.position.x += (Math.random() - 0.5) * shake * 0.55; camera.position.y += (Math.random() - 0.5) * shake * 0.4; }
    } else {
      camera.position.lerp(_vA.set(16, 11.2, 48), dt * 2.4);
      camera.lookAt(0, 12.0, 82);
    }
  } else {
    const fx = Math.sin(camState.yaw), fz = Math.cos(camState.yaw);
    if (viewMode === '1p') {
      const bob = moving && pState.onGround ? Math.sin(time * 12) * 0.06 : 0;
      camera.position.set(p.x, p.y + 1.62 + bob, p.z);
      const cp = Math.cos(camState.pitch), sp = Math.sin(camState.pitch);
      camera.lookAt(p.x + fx * cp * 10, p.y + 1.62 + bob + sp * 10, p.z + fz * cp * 10);
      fpHeld.position.y = moving && pState.onGround ? Math.sin(time * 12) * 0.015 : 0;
    } else {
      const horiz = Math.cos(-camState.pitch) * camState.dist;
      const vert = Math.sin(-camState.pitch) * camState.dist;
      const rawX = p.x - fx * horiz;
      const rawY = Math.max(1.4, p.y + 1.9 + vert);
      const rawZ = p.z - fz * horiz;
      // Camera occlusion pull-in so 3P camera never clips inside buildings/booths!
      const clamped = world.colliders.clampCamera(p.x, p.y + 1.55, p.z, rawX, rawY, rawZ);
      camera.position.set(clamped.x, clamped.y, clamped.z);
      camera.lookAt(p.x, p.y + 1.55, p.z);
    }
    if (shake > 0.01) { camera.position.x += (Math.random() - 0.5) * shake * 0.5; camera.position.y += (Math.random() - 0.5) * shake * 0.35; }
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  applyRendererQuality();
  if (scareAnim.active) scareAnim.resize();
});

animate();

// Optional clean test entry (?autostart=1) for automated visual/DOM verification
const _qs = new URLSearchParams(window.location.search);
if (_qs.get('autostart') === '1') {
  setTimeout(() => {
    if (mode === 'title') resetRun();
    const view = _qs.get('biome');
    if (view === 'sakura') window.__GAME_DEBUG__.teleport(-36, -70, Math.PI);
    else if (view === 'volcano') window.__GAME_DEBUG__.teleport(-86, -74, Math.PI);
    else if (view === 'snow') window.__GAME_DEBUG__.teleport(82, -72, Math.PI);
    else if (view === 'neon') window.__GAME_DEBUG__.teleport(48, -46, Math.PI / 2);
    const wp = _qs.get('weapon');
    if (wp === 'all') {
      WEAPON_ORDER.forEach((id) => unlockWeapon(id, id === 'rocket'));
      if (_qs.get('equip')) selectWeapon(_qs.get('equip'));
    } else if (wp && WEAPONS[wp]) {
      unlockWeapon(wp, true);
    }
    if (_qs.get('blast') === '1') setTimeout(() => fireWeapon(), 700);
    if (_qs.get('toast') === '1') setTimeout(() => showToast(ACHIEVEMENTS[1]), 600);
    if (_qs.get('settings') === '1') setTimeout(() => openSettings(), 350);
    if (_qs.get('gfx') && GFX_PRESETS[_qs.get('gfx')]) setGfxChoice(_qs.get('gfx'));
    const demo = _qs.get('demo');
    if (demo === 'tree') {
      unlockWeapon('axe', true);
      window.__GAME_DEBUG__.teleport(-27.2, -88, -Math.PI / 2);
      setTimeout(() => fireWeapon(), 550);
    } else if (demo === 'boulder') {
      unlockWeapon('rocket', true);
      window.__GAME_DEBUG__.teleport(-86, -74, Math.PI);
      setTimeout(() => { spawnMountainBoulders(new THREE.Vector3(-86, 14, -115)); }, 450);
    } else if (demo === 'dirt') {
      unlockWeapon('axe', true);
      window.__GAME_DEBUG__.teleport(-10, -45, 0);
      setTimeout(() => spawnDirtSplash(new THREE.Vector3(-10, 1.15, -42), 18, 1.25), 450);
    } else if (demo === 'combat') {
      WEAPON_ORDER.forEach((id) => unlockWeapon(id, id === 'hammer'));
      setTimeout(() => {
        const near = npcs.find((n) => n.name === 'Buddy Bot') || npcs[0];
        if (near) {
          window.__GAME_DEBUG__.teleport(near.root.position.x, near.root.position.z - 5.2, 0);
          damageNPC(near, 45, playerRoot.position, { knockback: 4 });
          playerHp = 78; updatePlayerHpUI();
        }
      }, 450);
    } else if (demo === 'blackhole') {
      unlockWeapon('universe', true);
      setTimeout(() => {
        fireWeapon();
        // Fast-forward slightly into growing vortex + sky corruption for crisp verification capture!
        if (bhBullet) { scene.remove(bhBullet.mesh); bhBullet = null; }
        bhGroup.position.set(0, 12, 18);
        bhGroup.visible = true;
        bhPhase = 'grow'; bhTimer = 1.65; bhRadius = 9.2; corruptLevel = 0.95;
        world.skyUniforms.uCorrupt.value = 0.95;
      }, 320);
    } else if (demo === 'gojo' || demo === 'gojo_sixeyes' || demo === 'gojo_walk') {
      setCharChoice('gojo');
      setViewMode('3p');
      gojoUnmasked = demo === 'gojo_sixeyes';
      camState.yaw = Math.PI;
      camState.pitch = demo === 'gojo_sixeyes' ? -0.02 : -0.05;
      camState.dist = demo === 'gojo_sixeyes' ? 1.55 : 3.6;
      const snapGojo = () => {
        if (loadedModels && loadedModels.has('gojo')) {
          setCharChoice('gojo');
          applyGojoMask();
          window.__GAME_DEBUG__.teleport(0, -18, 0);
          camState.yaw = Math.PI;
          camState.pitch = demo === 'gojo_sixeyes' ? -0.02 : -0.05;
          camState.dist = demo === 'gojo_sixeyes' ? 1.55 : 3.6;
          pState.yaw = 0;
          if (demo === 'gojo_walk') {
            animateGLBRig(playerAvatar, 0.36, 1.0, { mode: 'walk', speed: 10, phase: 0 });
            keys.add('KeyS'); // Move backward along cam yaw (toward camera? No, straight toward -Z camera!)
          }
          return true;
        }
        return false;
      };
      if (!snapGojo()) {
        const waitGojo = setInterval(() => { if (snapGojo()) clearInterval(waitGojo); }, 100);
      }
    } else if (demo === 'mix') {
      setViewMode('3p');
      unlockWeapon('blue', false);
      unlockWeapon('red', false);
      setTimeout(() => { triggerLimitlessMix(); if (mixState) mixState.t = 0.65; }, 500);
    } else if (demo === 'purple') {
      setViewMode('3p');
      unlockWeapon('blue', false);
      unlockWeapon('red', false);
      unlockWeapon('purple', true);
      setTimeout(() => fireWeapon(), 550);
    } else if (demo === 'water') {
      window.__GAME_DEBUG__.teleport(0, 42, 0);
      camState.yaw = 0.25; camState.pitch = -0.28; camState.dist = 10;
    }
  }, 180);
}
