import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

// Loads 11 distinct, free, open-source GitHub GLB character/creature models:
//  - RobotExpressive (mrdoob/three.js)  -> 14 animations!
//  - Soldier         (mrdoob/three.js)  -> Idle / Walk / Run
//  - Michelle        (mrdoob/three.js)  -> SambaDance
//  - Xbot            (mrdoob/three.js)  -> idle / walk / run / poses
//  - Astronaut       (google/model-viewer)
//  - CesiumMan       (KhronosGroup/glTF-Sample-Assets) -> animated walk
//  - Fox             (KhronosGroup/glTF-Sample-Assets) -> Survey / Walk / Run
//  - BrainStem       (KhronosGroup/glTF-Sample-Assets) -> animated sci-fi mech
//  - AliciaSolid     (vrm-c/UniVRM)     -> iconic anime character!
//  - Flamingo/Parrot (mrdoob/three.js)  -> real animated flapping tropical birds!
// Plus SimpleNaturePack FBX foliage/rocks/flowers/mushrooms!

const CHAR_SPECS = {
  robot:     { url: '/models/chars/RobotExpressive.glb', height: 1.95, yawOffset: 0,       clips: { idle: 'Idle', run: 'Walking', sprint: 'Running', jump: 'Jump', dance: 'Dance', wave: 'Wave', cast: 'Yes', panic: 'Running', punch: 'Punch' } },
  soldier:   { url: '/models/chars/Soldier.glb',         height: 1.85, yawOffset: Math.PI, clips: { idle: 'Idle', run: 'Walk',    sprint: 'Run',     jump: 'Run',  dance: 'Idle',  wave: 'Idle', cast: 'Idle', panic: 'Run' } },
  michelle:  { url: '/models/chars/Michelle.glb',        height: 1.78, yawOffset: 0,       clips: { idle: 'SambaDance', run: 'SambaDance', sprint: 'SambaDance', jump: 'SambaDance', dance: 'SambaDance', wave: 'SambaDance', cast: 'SambaDance', panic: 'SambaDance' } },
  xbot:      { url: '/models/chars/Xbot.glb',            height: 1.82, yawOffset: 0,       clips: { idle: 'idle', run: 'walk',    sprint: 'run',     jump: 'run',  dance: 'agree', wave: 'agree', cast: 'agree', panic: 'run' } },
  astronaut: { url: '/models/chars/Astronaut.glb',       height: 1.86, yawOffset: 0,       clips: {} },
  cesium:    { url: '/models/chars/CesiumMan.glb',       height: 1.80, yawOffset: 0,       clips: { idle: 'anim_0', run: 'anim_0', sprint: 'anim_0', jump: 'anim_0', dance: 'anim_0', wave: 'anim_0', cast: 'anim_0', panic: 'anim_0' } },
  fox:       { url: '/models/chars/Fox.glb',             height: 0.95, yawOffset: 0,       clips: { idle: 'Survey', run: 'Walk', sprint: 'Run', jump: 'Run', dance: 'Survey', wave: 'Survey', cast: 'Survey', panic: 'Run' } },
  brainstem: { url: '/models/chars/BrainStem.glb',       height: 2.05, yawOffset: 0,       clips: { idle: 'anim_0', run: 'anim_0', sprint: 'anim_0', jump: 'anim_0', dance: 'anim_0', wave: 'anim_0', cast: 'anim_0', panic: 'anim_0' } },
  alicia:    { url: '/models/chars/AliciaSolid.glb',     height: 1.72, yawOffset: Math.PI, clips: {} },
  gojo:      { url: '/models/gojo/gojo.fbx',             height: 1.92, yawOffset: 0,       clips: {}, isFBX: true },
  flamingo:  { url: '/models/chars/Flamingo.glb',        height: 1.15, yawOffset: 0,       clips: { idle: 'flamingo_flyA_' } },
  parrot:    { url: '/models/chars/Parrot.glb',          height: 0.72, yawOffset: 0,       clips: { idle: 'parrot_A_' } },
};

function normalizeGLB(obj, targetHeight, yawOffset = 0) {
  const wrapper = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.rotation.y = yawOffset;
  pivot.add(obj);
  wrapper.add(pivot);

  obj.position.set(0, 0, 0);
  obj.rotation.set(0, 0, 0);
  obj.scale.set(1, 1, 1);
  obj.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  box.getSize(size);
  if (size.y > 0.0001 && Number.isFinite(size.y)) {
    const s = targetHeight / size.y;
    obj.scale.setScalar(s);
    obj.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(obj);
    const c2 = new THREE.Vector3();
    box2.getCenter(c2);
    obj.position.x -= c2.x;
    obj.position.z -= c2.z;
    obj.position.y -= box2.min.y;
  }
  wrapper.updateMatrixWorld(true);
  return { wrapper, pivot };
}

function findNode(root, names) {
  for (const n of names) {
    const found = root.getObjectByName(n);
    if (found) return found;
  }
  return null;
}

function createGLBRig(key, gltfScene, animations) {
  const spec = CHAR_SPECS[key];
  const { wrapper, pivot } = normalizeGLB(gltfScene, spec.height, spec.yawOffset);

  gltfScene.traverse((o) => {
    if (o.isMesh) {
      o.frustumCulled = false;
      // Clean up VRM / MToon materials if any look overly flat or missing alpha
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (m.transparent && m.opacity === 0) m.opacity = 1;
        });
      }
    }
  });

  const mixer = new THREE.AnimationMixer(gltfScene);
  const actions = {};
  if (animations && animations.length) {
    const byName = new Map();
    animations.forEach((a, i) => byName.set(a.name || `anim_${i}`, a));
    for (const [role, clipName] of Object.entries(spec.clips)) {
      const clip = byName.get(clipName) || animations[0];
      if (!clip) continue;
      const act = mixer.clipAction(clip);
      act.setLoop(THREE.LoopRepeat, Infinity);
      actions[role] = act;
    }
  }

  // Humanoid bone handles for models without embedded clips (e.g. AliciaSolid VRM & Gojo Bip001!)
  const bones = {
    hips: findNode(gltfScene, ['Hips', 'Bip001_Pelvis', 'Bip001 Pelvis', 'Bip001']),
    spine: findNode(gltfScene, ['Spine', 'Spine1', 'Bip001_Spine', 'Bip001 Spine', 'Bip001_Spine1']),
    head: findNode(gltfScene, ['Head', 'Bip001_Head', 'Bip001 Head']),
    armL: findNode(gltfScene, ['LeftArm', 'Bip001_L_UpperArm', 'Bip001 L UpperArm']),
    armR: findNode(gltfScene, ['RightArm', 'Bip001_R_UpperArm', 'Bip001 R UpperArm']),
    foreL: findNode(gltfScene, ['LeftForeArm', 'Bip001_L_Forearm', 'Bip001 L Forearm']),
    foreR: findNode(gltfScene, ['RightForeArm', 'Bip001_R_Forearm', 'Bip001 R Forearm']),
    legL: findNode(gltfScene, ['LeftUpLeg', 'Bip001_L_Thigh', 'Bip001 L Thigh']),
    legR: findNode(gltfScene, ['RightUpLeg', 'Bip001_R_Thigh', 'Bip001 R Thigh']),
    calfL: findNode(gltfScene, ['LeftLeg', 'Bip001_L_Calf', 'Bip001 L Calf']),
    calfR: findNode(gltfScene, ['RightLeg', 'Bip001_R_Calf', 'Bip001 R Calf']),
  };
  const rest = {};
  Object.entries(bones).forEach(([k, b]) => { if (b) rest[k] = b.rotation.clone(); });
  const hasManualBones = Boolean(bones.armL && bones.armR && !Object.keys(actions).length);

  // Immediately pose AliciaSolid out of T-pose if she loaded! (Gojo FBX starts relaxed or posed cleanly below.)
  if (hasManualBones && key !== 'gojo') {
    if (bones.armL) bones.armL.rotation.z = rest.armL.z + 1.15;
    if (bones.armR) bones.armR.rotation.z = rest.armR.z - 1.15;
  }

  // Subtle Six-Eyes / Limitless Infinity aura ring for Gojo Satoru!
  if (key === 'gojo') {
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.56, 24),
      new THREE.MeshBasicMaterial({ color: 0x00d2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.42, depthWrite: false })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.06;
    wrapper.add(aura);
  }

  // Keep a separate optional idle clip (e.g. Gojo's native 'city_idle') for natural relaxed stance!
  let idleAction = null;
  if (key === 'gojo' && animations && animations.length) {
    const clip = animations.find((a) => /idle/i.test(a.name)) || animations[0];
    if (clip) {
      idleAction = mixer.clipAction(clip);
      idleAction.setLoop(THREE.LoopRepeat, Infinity);
      idleAction.reset().setEffectiveWeight(1).play();
      mixer.update(0.05);
    }
  }

  const rig = {
    key,
    root: wrapper,
    pivot,
    mixer,
    actions,
    idleAction,
    activeAction: null,
    activeClipName: '',
    bones,
    rest,
    hasManualBones,
    hasClips: Object.keys(actions).length > 0,
    isGLB: true,
    isImported: true,
    boneCount: 0,
  };
  gltfScene.traverse((o) => { if (o.isBone) rig.boneCount++; });

  // Snap immediately into Idle on spawn!
  if (actions.idle) {
    actions.idle.reset().setEffectiveWeight(1).play();
    mixer.update(0.05);
    rig.activeAction = actions.idle;
    rig.activeClipName = 'idle';
  }
  return rig;
}

export function animateGLBRig(rig, dt, time, { mode = 'idle', speed = 0, phase = 0, panic = false } = {}) {
  const desired = panic ? 'panic'
    : mode === 'punch' ? (rig.actions.punch ? 'punch' : 'cast')
    : mode === 'jump' ? 'jump'
    : mode === 'cast' ? 'cast'
    : mode === 'dance' ? 'dance'
    : mode === 'wave' ? 'wave'
    : mode === 'walk' ? (speed > 13.5 ? 'sprint' : 'run')
    : 'idle';

  if (rig.hasClips) {
    const next = rig.actions[desired] || rig.actions.idle || Object.values(rig.actions)[0];
    if (next && rig.activeAction !== next) {
      if (rig.activeAction) {
        rig.activeAction.fadeOut(0.18);
        next.reset().setEffectiveWeight(1).fadeIn(0.18).play();
      } else {
        next.reset().setEffectiveWeight(1).play();
      }
      if (phase > 0) next.time = (phase * 0.5) % Math.max(0.1, next.getClip().duration);
      rig.activeAction = next;
      rig.activeClipName = desired;
    }
    if (next) {
      if (desired === 'run' && rig.key !== 'cesium') next.timeScale = Math.max(0.75, Math.min(1.5, speed / 9.5));
      else if (desired === 'sprint') next.timeScale = Math.max(0.95, Math.min(1.45, speed / 15));
      else if (panic) next.timeScale = 1.6;
      else next.timeScale = 1.0;
    }
    rig.mixer.update(dt);
    return;
  }

  // Smooth procedural anime/humanoid animation for VRM/FBX avatars without embedded clips (AliciaSolid, Gojo!)
  if (rig.hasManualBones) {
    const b = rig.bones, r = rig.rest;
    const isGojo = rig.key === 'gojo';
    const armDown = isGojo ? 0 : 1.15;
    if (isGojo && rig.idleAction) {
      // Base natural relaxed anime stance from city_idle.fbx!
      rig.mixer.update(dt);
      if (mode === 'idle' && !panic) {
        if (b.head) b.head.rotation.y += Math.sin(time * 0.8 + phase) * 0.08;
        rig.activeClipName = 'gojo:city_idle';
        return;
      }
      if (panic) {
        const c = time * 15 + phase;
        if (b.armL) b.armL.rotation.z -= 0.75 + Math.sin(c * 1.4) * 0.25;
        if (b.armR) b.armR.rotation.z += 0.75 - Math.sin(c * 1.4) * 0.25;
        if (b.legL) b.legL.rotation.x += Math.sin(c) * 0.55;
        if (b.legR) b.legR.rotation.x -= Math.sin(c) * 0.55;
        rig.pivot.position.y = Math.abs(Math.sin(c)) * 0.08;
      } else if (mode === 'cast' || mode === 'punch') {
        if (b.armR) b.armR.rotation.x -= 1.15;
        if (b.armL) b.armL.rotation.x -= 0.55;
        rig.pivot.position.y = 0.03 + Math.sin(time * 6) * 0.02;
      } else if (mode === 'walk' && speed > 0.4) {
        const c = time * Math.min(12, 6 + speed * 0.45) + phase;
        if (b.armL) b.armL.rotation.x -= Math.sin(c) * 0.42;
        if (b.armR) b.armR.rotation.x += Math.sin(c) * 0.42;
        if (b.legL) b.legL.rotation.x += Math.sin(c) * 0.48;
        if (b.legR) b.legR.rotation.x -= Math.sin(c) * 0.48;
        if (b.calfL) b.calfL.rotation.x += Math.max(0, -Math.sin(c)) * 0.34;
        if (b.calfR) b.calfR.rotation.x += Math.max(0, Math.sin(c)) * 0.34;
        rig.pivot.position.y = Math.abs(Math.sin(c)) * 0.04;
      } else if (mode === 'wave') {
        if (b.armR) b.armR.rotation.z += 0.55 + Math.sin(time * 6 + phase) * 0.22;
      } else if (mode === 'dance') {
        const c = time * 4.5 + phase;
        if (b.armL) b.armL.rotation.z += 0.35 + Math.sin(c) * 0.45;
        if (b.armR) b.armR.rotation.z -= 0.35 + Math.sin(c) * 0.45;
        rig.pivot.position.y = Math.abs(Math.sin(c)) * 0.06;
      }
      rig.activeClipName = `gojo:${mode}`;
      return;
    }
    if (panic) {
      const c = time * 15 + phase;
      if (b.armL) b.armL.rotation.z = r.armL.z - 0.9 + Math.sin(c * 1.4) * 0.35;
      if (b.armR) b.armR.rotation.z = r.armR.z + 0.9 - Math.sin(c * 1.4) * 0.35;
      if (b.legL) b.legL.rotation.x = r.legL.x + Math.sin(c) * 0.6;
      if (b.legR) b.legR.rotation.x = r.legR.x - Math.sin(c) * 0.6;
      rig.pivot.position.y = Math.abs(Math.sin(c)) * 0.08;
    } else if (mode === 'cast' || mode === 'punch') {
      if (b.armR) { b.armR.rotation.x = r.armR.x - (isGojo ? 1.25 : 1.0); b.armR.rotation.z = r.armR.z; }
      if (b.armL) { b.armL.rotation.x = r.armL.x - (isGojo ? 0.55 : 0); b.armL.rotation.z = r.armL.z + armDown; }
      if (b.spine) b.spine.rotation.y = r.spine.y + Math.sin(time * 8) * 0.06;
      rig.pivot.position.y = 0.04 + Math.sin(time * 6) * 0.025;
    } else if (mode === 'walk' && speed > 0.4) {
      const c = time * Math.min(12, 6 + speed * 0.45) + phase;
      if (b.armL) { b.armL.rotation.z = r.armL.z + (isGojo ? 0 : 1.12); b.armL.rotation.x = r.armL.x - Math.sin(c) * 0.42; }
      if (b.armR) { b.armR.rotation.z = r.armR.z - (isGojo ? 0 : 1.12); b.armR.rotation.x = r.armR.x + Math.sin(c) * 0.42; }
      if (b.legL) b.legL.rotation.x = r.legL.x + Math.sin(c) * 0.48;
      if (b.legR) b.legR.rotation.x = r.legR.x - Math.sin(c) * 0.48;
      if (b.calfL) b.calfL.rotation.x = r.calfL.x + Math.max(0, -Math.sin(c)) * 0.36;
      if (b.calfR) b.calfR.rotation.x = r.calfR.x + Math.max(0, Math.sin(c)) * 0.36;
      rig.pivot.position.y = Math.abs(Math.sin(c)) * 0.045;
    } else if (mode === 'wave') {
      if (b.armR) { b.armR.rotation.z = r.armR.z + 0.65 + Math.sin(time * 6 + phase) * 0.25; b.armR.rotation.x = r.armR.x; }
      if (b.armL) { b.armL.rotation.z = r.armL.z + armDown; b.armL.rotation.x = r.armL.x; }
      rig.pivot.position.y = Math.sin(time * 2 + phase) * 0.015;
    } else if (mode === 'dance') {
      const c = time * 4.5 + phase;
      if (b.armL) b.armL.rotation.z = r.armL.z + 0.4 + Math.sin(c) * 0.5;
      if (b.armR) b.armR.rotation.z = r.armR.z - 0.4 + Math.sin(c) * 0.5;
      if (b.spine) b.spine.rotation.z = r.spine.z + Math.sin(c * 0.5) * 0.1;
      rig.pivot.position.y = Math.abs(Math.sin(c)) * 0.06;
    } else {
      const br = Math.sin(time * 2.1 + phase);
      if (b.armL) { b.armL.rotation.z = r.armL.z + armDown + br * 0.025; b.armL.rotation.x = r.armL.x; }
      if (b.armR) { b.armR.rotation.z = r.armR.z - armDown - br * 0.025; b.armR.rotation.x = r.armR.x; }
      if (b.legL) b.legL.rotation.x = r.legL.x;
      if (b.legR) b.legR.rotation.x = r.legR.x;
      if (b.head) b.head.rotation.y = r.head.y + Math.sin(time * 0.8 + phase) * 0.14;
      rig.pivot.position.y = br * 0.012;
    }
    rig.activeClipName = `${isGojo ? 'gojo' : 'vrm'}:${mode}`;
    return;
  }

  // Astronaut gentle animated stride / idle bounce
  if (panic) {
    rig.pivot.position.y = Math.abs(Math.sin(time * 14 + phase)) * 0.16;
    rig.pivot.rotation.z = Math.sin(time * 14 + phase) * 0.1;
  } else if (mode === 'walk' && speed > 0.4) {
    rig.pivot.position.y = Math.abs(Math.sin(time * 10 + phase)) * 0.1;
    rig.pivot.rotation.z = Math.sin(time * 10 + phase) * 0.06;
  } else {
    rig.pivot.position.y = Math.sin(time * 2 + phase) * 0.025;
    rig.pivot.rotation.z = Math.sin(time * 1.1 + phase) * 0.02;
  }
  rig.activeClipName = `pose:${mode}`;
}

export async function loadAllGLBAssets(onProgress = null) {
  const gltfLoader = new GLTFLoader();
  const fbxManager = new THREE.LoadingManager();
  fbxManager.setURLModifier((url) => (/\.(psd|tga|tif)$/i.test(url) ? '' : url));
  const fbxLoader = new FBXLoader(fbxManager);
  const texLoader = new THREE.TextureLoader();

  const cache = {};
  const keys = Object.keys(CHAR_SPECS);
  let done = 0;

  const glbPromise = Promise.all(
    keys.map(async (key) => {
      try {
        if (CHAR_SPECS[key].isFBX) {
          // Dedicated MIT Gojo Satoru FBX loader with real Six-Eyes diffuse + normal textures!
          const gojoMgr = new THREE.LoadingManager();
          gojoMgr.setURLModifier((url) => {
            if (/Skin02_High_d02/i.test(url)) return '/models/gojo/gojo_d02.png';
            if (/Skin02_High_n02/i.test(url)) return '/models/gojo/gojo_n02.png';
            if (/\.(png|jpg|jpeg|tga|psd|bmp)$/i.test(url) && !url.startsWith('/models/gojo/')) {
              return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';
            }
            return url;
          });
          const gojoLoader = new FBXLoader(gojoMgr);
          const [fbx, gDiff, gNorm] = await Promise.all([
            gojoLoader.loadAsync(CHAR_SPECS[key].url),
            texLoader.loadAsync('/models/gojo/gojo_d02.png').catch(() => null),
            texLoader.loadAsync('/models/gojo/gojo_n02.png').catch(() => null),
          ]);
          if (gDiff) { gDiff.colorSpace = THREE.SRGBColorSpace; gDiff.needsUpdate = true; }
          const gojoMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: gDiff || null,
            normalMap: gNorm || null,
            normalScale: new THREE.Vector2(0.55, 0.55),
            roughness: 0.62,
            metalness: 0.08,
            side: THREE.DoubleSide,
          });
          fbx.traverse((o) => {
            if (o.isMesh) {
              o.material = gojoMat;
              o.castShadow = false;
              o.frustumCulled = false;
            }
          });
          cache[key] = { scene: fbx, animations: fbx.animations || [] };
        } else {
          const gltf = await gltfLoader.loadAsync(CHAR_SPECS[key].url);
          cache[key] = gltf;
        }
      } catch (e) {
        console.warn('Model load failed:', key, e);
      } finally {
        done++;
        if (onProgress) onProgress(done, keys.length, key);
      }
    })
  );

  // Load SimpleNaturePack foliage/rocks/flowers/mushrooms
  const natTex = await new Promise((res) => {
    texLoader.load('/models/NaturePackLite_Texture_01.png', (t) => { t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, () => res(null));
  });
  const natMat = natTex
    ? new THREE.MeshStandardMaterial({ map: natTex, roughness: 0.88 })
    : new THREE.MeshStandardMaterial({ color: 0x3b9d5d, roughness: 0.9 });
  const natureNames = ['Tree_01', 'Tree_02', 'Tree_03', 'Tree_04', 'Tree_05', 'Bush_01', 'Bush_02', 'Rock_01', 'Rock_02', 'Rock_04', 'Flowers_01', 'Mushroom_01', 'Stump_01'];
  const natureMap = {};
  const natPromise = Promise.all(
    natureNames.map(async (n) => {
      try {
        const obj = await fbxLoader.loadAsync(`/models/${n}.fbx`);
        obj.traverse((o) => { if (o.isMesh) o.material = natMat; });
        natureMap[n] = obj;
      } catch {}
    })
  );

  await Promise.all([glbPromise, natPromise]);

  return {
    cache,
    loadedKeys: Object.keys(cache),
    nature: natureMap,
    has(key) { return Boolean(cache[key]); },
    spawn(key, opts = {}) {
      const g = cache[key];
      if (!g) return null;
      const cloned = SkeletonUtils.clone(g.scene);
      const rig = createGLBRig(key, cloned, g.animations);
      if (opts.scale && Number.isFinite(opts.scale)) rig.root.scale.setScalar(opts.scale);
      if (opts.tint != null) {
        const tintColor = new THREE.Color(opts.tint);
        cloned.traverse((o) => {
          if (!o.isMesh || !o.material) return;
          const cloneOne = (m) => {
            if (!m || !m.color) return m;
            const mc = m.clone();
            mc.color.lerp(tintColor, opts.tintMix ?? 0.52);
            return mc;
          };
          o.material = Array.isArray(o.material) ? o.material.map(cloneOne) : cloneOne(o.material);
        });
      }
      return rig;
    },
    cloneNature(name, targetHeight = 6) {
      const src = natureMap[name];
      if (!src) return null;
      return normalizeGLB(src.clone(true), targetHeight, 0).wrapper;
    },
  };
}
