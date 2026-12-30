import React, {useLayoutEffect, useRef, useState} from 'react';
import {continueRender, delayRender, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/examples/jsm/postprocessing/GTAOPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {clone as cloneRig} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {clamp, fbm, mix, rng, smooth, TAU} from '../engine/surfaces';
import {crown, finish, flame, load, scanned, type Assets} from './look';
import {cruiser, drive, man, porch, room, walkArms} from './house';

/** Sheriff film, code engine. Metres, y up. The sphere hit at the origin; its trail runs off toward -z (east, to the city).
 * Shots: 'aerial' (the pull-back reveal, clean film) and 'bodycam' (James walking up to the officers, found footage). */
export type ShotId = 'aerial' | 'bodycam' | 'room' | 'porch' | 'drive' | 'dash' | 'rim' | 'hill';

const R = 95, DEPTH = 26; // crater radius and depth
const trailX = (z: number) => 38 * Math.sin(z / 900) + 12 * Math.sin(z / 260);
/** How far (x, z) is from the trail's middle line; Infinity before it starts at the crater. */
const offTrail = (x: number, z: number) => (z > -R * 0.7 ? Infinity : Math.abs(x - trailX(z)));
/** Half-width of the swath it tore: wanders along its length and is ragged at the edges, as if shouldered through, not cut. */
const trailW = (x: number, z: number) => 32 + 30 * smooth(-R * 4, -R, z) + 14 * (fbm(z / 6000 + 0.3, 0.5, 20, 3) - 0.5) * 2 + 34 * Math.max(0, fbm(x / 1000 + 0.5, z / 1000 + 0.5, 16, 3) - 0.45) * 2 + 9 * (fbm(x / 1000 + 0.1, z / 1000 + 0.9, 110, 2) - 0.5) * 2; // bites torn out of the edge, widest where it burst from the crater
/** Metres outside the torn edge (negative = inside the swath); Infinity before it starts at the crater. */
const torn = (x: number, z: number) => { const d = offTrail(x, z); return d === Infinity ? d : d - trailW(x, z); };
const height = (x: number, z: number) => {
  let y = 70 * (fbm(x / 30000 + 0.5, z / 30000 + 0.5, 6, 5) - 0.5) * 2 + 14 * (fbm(x / 6000 + 0.3, z / 6000 + 0.7, 6, 4) - 0.5) * 2;
  const r = Math.hypot(x, z);
  y += 7 * Math.exp(-(((r - R) / 22) ** 2)); // thrown-up rim
  if (r < R) y -= DEPTH * (1 - (r / R) ** 2) ** 1.2;
  const d = offTrail(x, z);
  if (d < 80) {
    const t = torn(x, z), start = smooth(-R * 0.7, -R * 1.4, z);
    y -= smooth(5, -8, t) * (3.5 + 4 * smooth(0.45, 0.8, fbm(x / 1500 + 0.1, z / 1500 + 0.4, 30, 3))) * start; // the gouged swath, deeper where it dug in
    y += 3.4 * Math.exp(-(((t - 3) / 5) ** 2)) * (0.4 + fbm(x / 1000 + 0.7, z / 1000 + 0.2, 25, 3)) * start; // earth shoved up along both sides
  }
  return y;
};
/** 0..1: how scorched the ground is. */
const burn = (x: number, z: number) => Math.max(smooth(R * 1.5, R * 0.8, Math.hypot(x, z)), smooth(8, -4, torn(x, z)) * 0.95);

type Built = {scene: THREE.Scene; cam: THREE.PerspectiveCamera; tick: (t: number) => void; look: Partial<Record<keyof typeof finish.uniforms, any>>; bloom: [number, number, number]; exposure: number};

const terrain = (A: Assets, half: number, cx: number, cz: number, n: number) => {
  const g = new THREE.PlaneGeometry(half * 2, half * 2, n, n).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv;
  const b = new Float32Array(p.count), heat = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + cx, z = p.getZ(i) + cz; p.setXYZ(i, x, height(x, z), z); uv.setXY(i, x, z);
    b[i] = burn(x, z); const r = Math.hypot(x, z);
    heat[i] = smooth(R * 0.55, 0, r) * 1.0 + smooth(R * 0.75, R * 0.5, r) * 0.25 * fbm(x / 400 + 0.5, z / 400 + 0.5, 8, 3) + smooth(R * 2.3, R * 1.1, r) * 0.32 * smooth(0.55, 0.75, fbm(x / 900 + 0.2, z / 900 + 0.6, 12, 4)) + (torn(x, z) < 2 ? 0.34 * smooth(-R * 40, -R, z) * smooth(0.42, 0.62, fbm(x / 1000 + 0.3, z / 1000 + 0.5, 60, 3)) : 0); // smouldering patches down the swath
  }
  g.computeVertexNormals(); g.setAttribute('burn', new THREE.BufferAttribute(b, 1)); g.setAttribute('heat', new THREE.BufferAttribute(heat, 1)); g.setAttribute('uv1', g.attributes.uv);
  const m = scanned(A.ground, 3.2), bm = scanned(A.burnt, 4.5);
  m.onBeforeCompile = (s) => {
    s.uniforms.map2 = {value: bm.map}; s.uniforms.n2 = {value: bm.normalMap};
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float burn;attribute float heat;varying float vB;varying float vH;varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=burn;vH=heat;vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D map2;uniform sampler2D n2;varying float vB;varying float vH;varying vec3 vW;')
      .replace('#include <map_fragment>', `float far=smoothstep(25.,300.,distance(vW,cameraPosition));vec2 tu=vMapUv*mix(1.,.09,far);vec4 g1=texture2D(map,tu);vec4 g2=texture2D(map2,tu*.71);float macro=.75+.5*texture2D(map,vW.xz*.0021).g;diffuseColor*=mix(g1*macro,g2*vec4(.55,.5,.48,1.),vB);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat cr=clamp(vH,0.,1.);vec2 w2=vW.xz;float n1=texture2D(map2,w2*.013).r,n2=texture2D(map2,w2*.031+.3).g;float crack=smoothstep(.06,0.,abs(n1-.5))*.8+smoothstep(.04,0.,abs(n2-.5))*.5;diffuseColor.rgb*=1.-.6*cr;totalEmissiveRadiance+=vec3(.35,.7,1.)*(crack*cr*4.+pow(cr,14.)*4.)+vec3(1.,.35,.08)*crack*smoothstep(.0,.4,cr)*(1.-cr)*1.2+vec3(1.,.3,.05)*smoothstep(.12,.3,cr)*(1.-smoothstep(.45,.6,cr))*smoothstep(.07,.2,n2)*2.5*smoothstep(95.,125.,length(vW.xz));`);
  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; return mesh;
};

/** Trees on a jittered grid inside [x0,x1]x[z0,z1], skipping the crater and trail; near ones get real twig cards, far ones a cone. */
const forest = (A: Assets, box: [number, number, number, number], step: number, near: (x: number, z: number) => boolean, seed: number, detail = 0.7, keep = (x: number, z: number) => true, size = 1) => {
  const r = rng(seed), spots: [number, number, number, number, number][] = [];
  for (let x = box[0]; x < box[1]; x += step) for (let z = box[2]; z < box[3]; z += step) {
    const px = x + (r() - 0.5) * step * 0.9, pz = z + (r() - 0.5) * step * 0.9;
    if (Math.hypot(px, pz) < R * 1.25 + r() * 25 || (torn(px, pz) < -1 + r() * 4 && !(torn(px, pz) > -16 && r() < 0.3)) || !keep(px, pz)) continue; // a few survive inside the swath, flattened
    spots.push([px, pz, (18 + r() * 16) * size, r() * TAU, r()]);
  }
  const g = new THREE.Group(), nearS = spots.filter((s) => near(s[0], s[1])), farS = spots.filter((s) => !near(s[0], s[1])); g.userData.spots = spots;
  const twigM = new THREE.MeshStandardMaterial({map: A.twig, normalMap: A.twigN, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, color: '#8f9e86'});
  const barkM = scanned(A.bark, 1.6, {color: '#a08f80'});
  const crowns = [crown(1, detail, detail * 2), crown(2, detail, detail * 2), crown(3, detail, detail * 2)], coreM = (() => { const t = A.twig.clone(); t.repeat.set(7, 14); t.needsUpdate = true; return new THREE.MeshStandardMaterial({map: t, alphaTest: 0.4, side: THREE.DoubleSide, color: '#5d6b58', roughness: 0.9}); })() /* the crown shell is itself twigs, so it reads as needles */, trunk = new THREE.CylinderGeometry(0.004, 0.014, 1, 9, 1).translate(0, 0.5, 0);
  trunk.attributes.uv.array.forEach((_, i, a) => { (a as Float32Array)[i] *= i % 2 ? 4 : 0.35; }); // bark tiles up the trunk
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), qt = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  /** Trees at the torn edge are shoved outward: hard over at the edge, some flat, upright again ~16 m back. */
  const lean = (x: number, z: number, a: number, w: number) => {
    q.setFromEuler(e.set((w - 0.5) * 0.04, a, (w - 0.5) * 0.04)); const t = torn(x, z); if (t > 16) return q;
    if (t < 0) return q.premultiply(qt.setFromAxisAngle(X, -1.5)).premultiply(qt.setFromAxisAngle(Y, (w - 0.5) * 0.9)); // run down flat, tops pointing the way it went
    const k = (1 - smooth(-1, 16, t)) ** 1.4, tilt = t < 3 && w > 0.55 ? 1.5 : k * (0.35 + w * 1.0);
    return q.premultiply(qt.setFromAxisAngle(Z, -Math.sign(x - trailX(z)) * tilt));
  };
  crowns.forEach((cg, k) => {
    const mine = nearS.filter((_, i) => i % 3 === k); if (!mine.length) return;
    const cm = new THREE.InstancedMesh(cg.cards, twigM, mine.length), tm = new THREE.InstancedMesh(trunk, barkM, mine.length), km = new THREE.InstancedMesh(cg.core, coreM, mine.length);
    mine.forEach(([x, z, h, a, w], i) => { const y = height(x, z) - 0.3, k = h / 26, wd = k * (0.85 + w * 0.3); lean(x, z, a, w); m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(wd, k, wd)); cm.setMatrixAt(i, m4); km.setMatrixAt(i, m4); m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(h * 0.9, h, h * 0.9)); tm.setMatrixAt(i, m4); });
    cm.castShadow = tm.castShadow = km.castShadow = cm.receiveShadow = tm.receiveShadow = km.receiveShadow = true; g.add(cm, tm, km);
  });
  if (farS.length) {
    const cone = new THREE.ConeGeometry(0.2, 1, 7, 4).translate(0, 0.55, 0), pc = cone.attributes.position;
    for (let i = 0; i < pc.count; i++) { const y = pc.getY(i); pc.setX(i, pc.getX(i) * (1 + 0.25 * Math.sin(y * 40))); pc.setZ(i, pc.getZ(i) * (1 + 0.25 * Math.sin(y * 40))); }
    cone.computeVertexNormals();
    const fm = new THREE.InstancedMesh(cone, new THREE.MeshStandardMaterial({color: '#2c3a2c', roughness: 0.95}), farS.length);
    farS.forEach(([x, z, h, a, w], i) => { m4.compose(new THREE.Vector3(x, height(x, z) - 0.5, z), lean(x, z, a, w), new THREE.Vector3(h * 1.05, h, h * 1.05)); fm.setMatrixAt(i, m4); });
    g.add(fm);
  }
  return g;
};

/** What it left in the swath: snapped trunks lying every which way and clods of earth thrown up and out. */
const wreck = (A: Assets, logs: number, clods: number, seed: number) => {
  const r = rng(seed), g = new THREE.Group(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const at = (spread: number, z0: number, z1: number) => { const z = z0 + r() * (z1 - z0), c = trailX(z); return [c + (r() - 0.5) * 2 * (trailW(c, z) + spread), z] as const; };
  const log = new THREE.CylinderGeometry(1, 1.15, 1, 9, 1), lm = new THREE.InstancedMesh(log, scanned(A.bark, 1.6, {color: '#c8b49c'}), logs);
  log.attributes.uv.array.forEach((_, i, a) => { (a as Float32Array)[i] *= i % 2 ? 6 : 1; });
  for (let i = 0; i < logs; i++) {
    const [x, z] = at(6, -R * 0.9, -R * 0.9 - (r() < 0.7 ? 1600 : 4500)), rad = 0.45 + r() * 0.5, len = 12 + r() * 20;
    q.setFromEuler(e.set(Math.PI / 2 + (r() - 0.5) * 0.5, r() * TAU, (r() - 0.5) * 0.3, 'YXZ'));
    m4.compose(new THREE.Vector3(x, height(x, z) + rad * 0.6, z), q, new THREE.Vector3(rad, len, rad)); lm.setMatrixAt(i, m4);
  }
  const clod = new THREE.IcosahedronGeometry(1, 1), p = clod.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.7 + 0.6 * Math.abs(Math.sin(p.getX(i) * 7.1 + p.getY(i) * 3.3 + p.getZ(i) * 5.7)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  clod.computeVertexNormals();
  const cm = new THREE.InstancedMesh(clod, scanned(A.burnt, 3, {color: '#b09a84'}), clods);
  for (let i = 0; i < clods; i++) {
    const [x, z] = at(14, -R * 0.8, -R * 0.8 - (r() < 0.7 ? 1600 : 4500)), s = 0.6 + r() ** 2 * 3.5;
    m4.compose(new THREE.Vector3(x, height(x, z) + s * 0.2, z), q.setFromEuler(e.set(r() * TAU, r() * TAU, 0)), new THREE.Vector3(s, s * (0.45 + r() * 0.4), s * (0.8 + r() * 0.5))); cm.setMatrixAt(i, m4);
  }
  lm.castShadow = cm.castShadow = lm.receiveShadow = cm.receiveShadow = true; g.add(lm, cm); return g;
};

/** Curved pieces of the black shell. Outside matte volcanic glass; the inside, bent outward, still glowing blue. */
const shards = (n: number, area: (r: () => number) => [number, number], seed: number, big = 1) => {
  const r = rng(seed), g = new THREE.Group();
  const outM = new THREE.MeshPhysicalMaterial({color: '#07080a', roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.4, side: THREE.FrontSide});
  const inM = new THREE.MeshStandardMaterial({color: '#000000', emissive: '#4fa8ff', emissiveIntensity: 5, side: THREE.BackSide});
  for (let i = 0; i < n; i++) {
    const s = (1.2 + r() * 3.2) * big, geo = new THREE.SphereGeometry(7.5, 10, 8, 0, 0.25 + r() * 0.35, 0, 0.25 + r() * 0.3), [x, z] = area(r);
    const p = geo.attributes.position; for (let j = 0; j < p.count; j++) p.setXYZ(j, p.getX(j) + (r() - 0.5) * 0.25, p.getY(j) + (r() - 0.5) * 0.25, p.getZ(j));
    geo.computeVertexNormals(); geo.center();
    const o = new THREE.Group(); o.add(new THREE.Mesh(geo, outM), new THREE.Mesh(geo, inM)); o.children.forEach((c) => (c.castShadow = true));
    o.scale.setScalar(s / 4); o.position.set(x, height(x, z) + 0.15 * s, z); o.rotation.set(r() * TAU, r() * TAU, r() * TAU); g.add(o);
  }
  return g;
};

/** A burning tree: flame cards up the trunk and into the crown, with a smoke column. Returns the tick. */
const fires = (spots: [number, number, number][], seed: number, big = 1) => {
  const g = new THREE.Group(), mats: THREE.ShaderMaterial[] = [], r = rng(seed), smoke: THREE.Sprite[] = [];
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  for (const [x, z, h] of spots) {
    const y0 = height(x, z), k = 3 + Math.round(r() * 4);
    for (let i = 0; i < k; i++) {
      const m = flame(r() * 100); m.uniforms.power.value = 0.7 + r() * 0.6; mats.push(m);
      const w = (1.6 + r() * 2.6) * big, fh = w * (1.6 + r()), card = new THREE.Mesh(new THREE.PlaneGeometry(w, fh).translate(0, fh / 2, 0), m);
      card.position.set(x + (r() - 0.5) * 1.6, y0 + (i / k) * h * 0.85, z + (r() - 0.5) * 1.6); card.rotation.y = r() * TAU; card.renderOrder = 2; g.add(card);
      const c2 = card.clone(); c2.rotation.y += Math.PI / 2; g.add(c2);
    }
    for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: soft, color: '#5a3c2e', transparent: true, opacity: 0.22, depthWrite: false})); s.position.set(x + (r() - 0.5) * 4, y0 + h * 0.8 + i * 7, z + (r() - 0.5) * 4); s.scale.setScalar((10 + i * 5) * big); s.userData.v = r(); smoke.push(s); g.add(s); }
  }
  return {g, tick: (t: number) => { mats.forEach((m) => (m.uniforms.time.value = t)); smoke.forEach((s) => { s.material.rotation = t * 0.05 + s.userData.v * 6; }); }};
};

/** An officer: a posed man in a dark navy uniform, with a duty belt and a lit flashlight in the right hand if `torch`. */
const officer = (A: Assets, pose: keyof Assets['people'], at: [number, number], face: number, torch: boolean) => {
  const o = A.people[pose].clone(true);
  o.traverse((c: any) => { if (c.isMesh) { const m = c.material.clone(); m.color = new THREE.Color('#3a4150'); m.roughness = 0.85; m.metalness = 0; c.material = m; c.castShadow = c.receiveShadow = true; } });
  const g = new THREE.Group(); g.add(o);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 24), new THREE.MeshStandardMaterial({color: '#0b0b0c', roughness: 0.5})); belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.78, 1); belt.position.y = 1.0; g.add(belt);
  if (torch) {
    const hand = new THREE.Vector3(-0.1, 1.3, 0.42), body = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.22, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({color: '#111', metalness: 0.8, roughness: 0.4}));
    body.position.copy(hand); g.add(body);
    const sp = new THREE.SpotLight('#e8f0ff', 160, 70, 0.32, 0.55, 1.6); sp.position.copy(hand).add(new THREE.Vector3(0, 0, 0.12)); sp.target.position.copy(hand).add(new THREE.Vector3(0.3, -0.9, 6)); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0004; g.add(sp, sp.target);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(2.2, 14, 32, 1, true).translate(0, -7, 0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: {}, vertexShader: 'varying vec3 p;varying vec3 n;varying vec3 v;void main(){p=position;n=normalize(normalMatrix*normal);vec4 w=modelViewMatrix*vec4(position,1.);v=normalize(-w.xyz);gl_Position=projectionMatrix*w;}', fragmentShader: 'varying vec3 p;varying vec3 n;varying vec3 v;void main(){float along=clamp(p.z/14.,0.,1.);float edge=pow(abs(dot(n,v)),1.5);gl_FragColor=vec4(vec3(.55,.62,.75)*(1.-along)*(1.-along)*edge*.16,1.);}'}));
    beam.position.copy(hand).add(new THREE.Vector3(0, 0, 0.12)); beam.lookAt(sp.target.position.clone()); g.add(beam);
    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffffff').multiplyScalar(20)})); bulb.position.copy(hand).add(new THREE.Vector3(0, 0, 0.112)); g.add(bulb);
  }
  g.position.set(at[0], height(at[0], at[1]), at[1]); g.rotation.y = face; return g;
};

/** A man playing recorded motion: returns the group and a tick that poses him for time t (seconds, looping). */
const mover = (A: Assets, move: keyof Assets['moves'], at: [number, number], face: number, color = '#3a4150') => {
  const o = cloneRig(A.moves[move].scene) as THREE.Group, mix = new THREE.AnimationMixer(o), act = mix.clipAction(A.moves[move].clip); act.play();
  o.traverse((c: any) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color = new THREE.Color(color); c.material.roughness = 0.85; c.material.metalness = 0; c.castShadow = c.receiveShadow = true; c.frustumCulled = false; } });
  o.position.set(at[0], height(at[0], at[1]), at[1]); o.rotation.y = face;
  return {o, tick: (t: number) => mix.setTime(t % A.moves[move].clip.duration)};
};

/** A man walking without a hitch: the clip's first 1.21 s is one clean stride (0.92 m), so its start is blended with the pose one stride later. `go(p, dir, t)` stands him at p, facing dir. */
const STRIDE = 1.21, PACE = 0.92 / STRIDE;
const walker = (A: Assets, tint: string, speed: number, phase: number) => {
  const m = man(A, 'walk', new THREE.Vector3(), 0, tint), mix2 = new THREE.AnimationMixer(m.o), clip = A.moves.walk.clip, a = mix2.clipAction(clip.clone()), b = mix2.clipAction(clip.clone()), hw = new THREE.Vector3(), feet = ['ToeL', 'ToeR', 'FootL', 'FootR'].map(m.bone), own = Math.atan2(-0.28, -0.88), arms = walkArms(m.bone); a.play(); b.play();
  m.o.traverse((c: any) => { if (!c.isMesh) return; const g = (c.geometry = c.geometry.clone()), p = g.attributes.position, col = new Float32Array(p.count * 3), k = new THREE.Color(tint); g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()), ax = s.y > s.z ? 'getY' : 'getZ', lo = ax === 'getY' ? g.boundingBox.min.y : g.boundingBox.min.z, H = Math.max(s.y, s.z); for (let i = 0; i < p.count; i++) { const face = (p[ax](i) - lo) / H > 0.865; col.set(face ? [0.94, 0.89, 0.84] : [k.r, k.g, k.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); c.material.vertexColors = true; c.material.color.set('#ffffff'); }); // dye the uniform, not the face
  return {o: m.o, bone: m.bone, grip: arms.grip, go: (x: number, z: number, dir: THREE.Vector2, t: number, torch: boolean) => {
    const p = (t * speed + phase * STRIDE) % STRIDE, w = smooth(0, 0.3, p); a.time = p; b.time = p + STRIDE; a.setEffectiveWeight(w); b.setEffectiveWeight(1 - w); arms.restore(); mix2.update(0);
    m.o.rotation.y = Math.atan2(dir.x, dir.y) - own; m.o.position.set(x, height(x, z), z); m.o.updateMatrixWorld(true); m.bone('Hips').getWorldPosition(hw); m.o.position.x += x - hw.x; m.o.position.z += z - hw.z; const low = Math.min(...feet.map((f) => f.getWorldPosition(hw).y)); m.o.position.y += height(x, z) + 0.4 + 0.035 - low; m.o.updateMatrixWorld(true); // 0.4: the fine crater ground sits that much higher; the lower foot is always on it
    arms.pose(1, torch);
  }};
};
/** Film: James and the deputies come out of the trees and start up the burnt slope; the camera turns with them to the glowing crest. */
const hill = (A: Assets, scene: THREE.Scene, cam: THREE.PerspectiveCamera, moon: THREE.DirectionalLight, burnTick: (t: number) => void): Built => {
  const WA = new THREE.Vector2(118, 168), wd = new THREE.Vector2(64, 91).sub(WA).normalize(), wn = new THREE.Vector2(-wd.y, wd.x), P = (s: number, side: number) => WA.clone().addScaledVector(wd, s).addScaledVector(wn, side), wr = rng(19);
  moon.intensity = 1.5; scene.traverse((o: any) => { if (o.isPointLight && o.color.r > o.color.b) o.intensity *= 0.16; }); cam.fov = 50; cam.near = 0.1; cam.updateProjectionMatrix();
  const spots: [number, number, number][] = []; for (let i = 0; i < 12; i++) { const c = P(58 + wr() * 46, (i % 2 ? 1 : -1) * (12 + wr() * 12)); spots.push([c.x, c.y, 3 + wr() * 3]); } const WF = fires(spots, 9, 0.5); scene.add(WF.g); WF.g.traverse((o: any) => { if (o.material?.uniforms?.power) o.material.uniforms.power.value *= 0.4; });
  const gc = document.createElement('canvas'); gc.width = gc.height = 256; const gx = gc.getContext('2d')!, gr = gx.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(120,190,255,1)'); gr.addColorStop(0.25, 'rgba(85,155,255,.5)'); gr.addColorStop(0.55, 'rgba(60,120,255,.16)'); gr.addColorStop(0.8, 'rgba(45,100,255,.04)'); gr.addColorStop(1, 'rgba(40,90,255,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 256, 256);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(gc), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.8})); halo.position.set(0, height(64, 91) + 6, 0); halo.scale.set(190, 95, 1); scene.add(halo); // the crater's light, seen over the crest
  for (const [x, z] of spots.slice(0, 5)) { const l = new THREE.PointLight('#ff7a30', 45, 40, 2); l.position.set(x, height(x, z) + 2.5, z); scene.add(l); }
  const speed = 1.4, crew = ([['#c79a63', 2.1, 0.55, 0], ['#59657c', 1.5, -0.95, 0.45], ['#4c566a', -0.5, -2.1, 0.7], ['#59657c', -1.5, -0.75, 0.2]] as const).map(([tint, s, side, ph], i) => {
    const w = walker(A, tint, speed * (1 + (i % 2) * 0.02), ph); scene.add(w.o); const lit = i !== 2, body = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.24, 14).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({color: '#111', metalness: 0.8, roughness: 0.4})), bulb = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff').multiplyScalar(5)})), sp = new THREE.SpotLight('#e8f0ff', i < 2 ? 120 : 30, 60, 0.3, 0.55, 1.6);
    if (lit) { body.castShadow = true; bulb.position.z = 0.122; body.add(bulb); scene.add(body, sp, sp.target); sp.castShadow = i < 2; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0004; } return {w, s, side, lit, body, sp, i}; });
  const hand = new THREE.Vector3(), tick = (t: number) => {
    burnTick(t); WF.tick(t); for (const c of crew) { const p = P(64 + c.s + t * PACE * speed, c.side + 0.06 * Math.sin(t * 0.9 + c.i)); c.w.go(p.x, p.y, wd, t, c.lit); if (!c.lit) continue; hand.copy(c.w.grip);
      const a = P(64 + c.s + t * PACE * speed + 9, (c.i === 3 ? 4 : c.side * 1.6) + 0.9 * Math.sin(t * 0.8 + c.i * 2)); c.body.position.set(hand.x + wd.x * 0.03, hand.y, hand.z + wd.y * 0.03); c.sp.target.position.set(a.x, height(a.x, a.y) + 0.2, a.y); c.body.lookAt(c.sp.target.position); c.sp.position.copy(c.body.position).add(new THREE.Vector3(wd.x, 0, wd.y).multiplyScalar(0.14)); }
    halo.material.opacity = 0.75 + 0.07 * Math.sin(t * 2.6); const u = smooth(0.6, 5.4, t), mid = 64.7 + t * PACE * speed, k = P(mix(71.5, 61.6, u), mix(7.6, 2.6, u)), L = P(mid + 1.5 * u, -0.1 - 0.75 * u), y = height(k.x, k.y) + 0.4; cam.position.set(k.x, y + mix(1.15, 1.5, u) + 0.012 * Math.sin(t * 1.3), k.y); cam.lookAt(L.x, height(L.x, L.y) + 0.4 + mix(1.25, 1.7, u), L.y);
  };
  return {scene, cam, tick, look: {barrel: 0.02, split: 0.0008, sat: 0.72, vig: 0.65, grain: 0.035, tint: new THREE.Vector3(0.98, 1, 1.04)}, bloom: [0.5, 0.6, 0.88], exposure: 1.25};
};

const world = (A: Assets, shot: ShotId): Built => {
  const ground = shot === 'bodycam' || shot === 'dash';
  if (shot === 'room') return room(A);
  if (shot === 'porch') return porch(A);
  if (shot === 'drive') return drive(A);
  const scene = new THREE.Scene(); scene.environment = A.sky; scene.add(sky()); scene.environmentIntensity = 0.35; scene.environmentRotation.set(0, 2.2, 0);
  const moon = new THREE.DirectionalLight('#9db4ff', shot === 'aerial' ? 1.3 : 0.55); moon.position.set(-600, 900, 400); scene.add(moon, moon.target);
  const r = rng(7);
  // the sphere's heart: a hot core at the bottom of the crater lighting everything blue
  const core = new THREE.PointLight('#5fb0ff', 0, 0, 2); core.position.set(0, height(0, 0) + 6, 0); scene.add(core);
  if (shot === 'aerial' || shot === 'rim' || shot === 'hill') {
    scene.fog = new THREE.FogExp2('#141a26', 0.00016);
    scene.add(terrain(A, 6000, 0, -5000, 1100));
    scene.add(wreck(A, 2400, 5000, 23));
    const crater = terrain(A, 330, 0, -60, 520); crater.position.y = 0.4; (crater.material as THREE.Material).polygonOffset = true; (crater.material as THREE.Material).polygonOffsetFactor = -2; scene.add(crater); // fine mesh over the crater so its bowl and cracks hold up
    const camAt = new THREE.Vector3(30, 560, 860);
    const walkClear = (x: number, z: number) => { const ax = 130, az = 185, bx = 60, bz = 85, dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - u * dx, z - az - u * dz) > 9; }; // the deputies' track up to the crest
    scene.add(forest(A, [-2600, 2600, -9000, 900], 9.5, (x, z) => Math.hypot(x - camAt.x, z - camAt.z) < 1100, 3, 1.6, walkClear));
    scene.add(shards(60, (q) => { const a = q() * TAU, d = R * (0.3 + q() * 1.9); return [Math.cos(a) * d, Math.sin(a) * d]; }, 11, 3.5));
    // trees burning around the rim and down the trail
    const spots: [number, number, number][] = [];
    for (let c = 0; c < 6; c++) { const a0 = r() * TAU, d0 = R * (1.3 + r() * 0.9), n = 2 + Math.floor(r() * 4); for (let i = 0; i < n; i++) { const a = a0 + (r() - 0.5) * 0.25, d = d0 + (r() - 0.5) * 30; spots.push([Math.cos(a) * d, Math.sin(a) * d, 22 + r() * 10]); } } // burning in patches where shell pieces landed, not a ring
    for (let i = 0; i < 14; i++) { const z = -R * 1.3 - r() * 1400, side = r() < 0.5 ? -1 : 1; spots.push([trailX(z) + side * (trailW(trailX(z), z) + 3 + r() * 10), z, 20 + r() * 10]); }
    const F = fires(spots, 5, 1.8); scene.add(F.g);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, l = new THREE.PointLight('#ff7a2a', 9000, 900, 2); l.position.set(Math.cos(a) * R * 1.4, height(Math.cos(a) * R * 1.4, Math.sin(a) * R * 1.4) + 30, Math.sin(a) * R * 1.4); scene.add(l); }
    core.intensity = 2.5e4; core.decay = 2;
    // the city it's heading for: a warm dome of light on the horizon, at the end of the trail
    const glow = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float k=exp(-pow(p.y*2.6,2.))*exp(-pow(p.x*1.6,2.));gl_FragColor=vec4(vec3(1.,.55,.22)*k*.55,1.);}'}));
    glow.position.set(trailX(-10800) + 300, -200, -10800); glow.scale.set(2600, 900, 1200); scene.add(glow);
    // the officers' flashlights and light bars, specks on the west rim
    const E0: [number, number] = [-R * 1.72, 18], speck = (c: string, x: number, z: number, k = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.6 * k, 8, 6), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(30)})); m.position.set(x, height(x, z) + 1.4, z); scene.add(m); return m; };
    speck('#e8f0ff', E0[0] + 2.5, E0[1] - 1.4); speck('#e8f0ff', E0[0] + 4.8, E0[1] + 3.6); speck('#e8f0ff', -R - 4, -8); const bars = [speck('#ff2030', E0[0] - 9, E0[1] + 9, 1.4), speck('#2050ff', E0[0] - 9.6, E0[1] + 8, 1.4), speck('#ff2030', E0[0] - 14, E0[1] + 2, 1.4), speck('#2050ff', E0[0] - 14.6, E0[1] + 1, 1.4)];
    const cam = new THREE.PerspectiveCamera(46, 9 / 16, 1, 40000), look = new THREE.Vector3(0, -40, -1300), P0 = new THREE.Vector3(-170, 130, 150), L0 = new THREE.Vector3(-20, -15, -50);
    const place = (t: number) => { const u = smooth(0, 15.5, t), e = u * u * (3 - 2 * u); cam.position.lerpVectors(P0, camAt, e); cam.position.x += 40 * Math.sin(e * Math.PI); cam.lookAt(new THREE.Vector3().lerpVectors(L0, look, smooth(0, 13, t))); }; place(15.5);
    if (shot === 'hill') return hill(A, scene, cam, moon, F.tick);
    if (shot === 'rim') { // at the crater's edge on foot: bodycam, Ruiz just off frame left swings his flashlight from the crater to the dark beyond it
      cam.fov = 78; cam.near = 0.1; cam.updateProjectionMatrix(); scene.add(cam);
      const torch = new THREE.SpotLight('#e8f0ff', 40, 60, 0.36, 0.5, 1.6); cam.add(torch, torch.target); torch.position.set(0.18, -0.35, 0); torch.target.position.set(0.1, -0.6, -6);
      const sp = new THREE.SpotLight('#e8f0ff', 0, 500, 0.16, 0.5, 1.1), from = new THREE.Vector3(55.5, height(55.5, 83) + 1.45, 83); sp.position.copy(from); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); scene.add(sp, sp.target);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(7, 90, 32, 1, true).translate(0, -45, 0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec3 p;varying vec3 n;varying vec3 v;void main(){p=position;n=normalize(normalMatrix*normal);vec4 w=modelViewMatrix*vec4(position,1.);v=normalize(-w.xyz);gl_Position=projectionMatrix*w;}', fragmentShader: 'varying vec3 p;varying vec3 n;varying vec3 v;void main(){float along=clamp(p.z/90.,0.,1.);float edge=pow(abs(dot(n,v)),1.5);gl_FragColor=vec4(vec3(.55,.62,.75)*(1.-along)*(1.-along)*edge*.12,1.);}'}));
      cone.position.copy(from); scene.add(cone);
      type K = [number, number, number, number, number, number]; const keys: K[] = [[0, 118, 168, 64, 91, -5], [6, 64, 91, 0, 0, 0], [9, 57, 81, 0, 0, 0], [11, 57, 81, 0, 0, 0], [14.5, 57, 81, -20, -420, -2], [18, 57, 81, -22, -460, -2]];
      // the walk up (0-6 s): behind Ruiz along ground the shell already burned out, brush still burning on both sides
      const WA = new THREE.Vector2(118, 168), WB = new THREE.Vector2(64, 91), wd = WB.clone().sub(WA).normalize(), wn = new THREE.Vector2(-wd.y, wd.x), wr = rng(19), wspots: [number, number, number][] = [];
      for (let i = 0; i < 16; i++) { const f = wr(), side = i % 2 ? 1 : -1, c = WA.clone().lerp(WB, f).addScaledVector(wn, side * (13 + wr() * 9)); wspots.push([c.x, c.y, 4 + wr() * 4]); }
      const WF = fires(wspots, 9, 0.8); scene.add(WF.g); WF.g.traverse((o: any) => { if (o.material?.uniforms?.power) o.material.uniforms.power.value *= 0.45; }); // close to the lens: calmer, so they read as flames and not white blobs
      const ruizAt = (t: number) => { const u = smooth(-0.4, 6.3, t), c = new THREE.Vector2(112, 160).lerp(new THREE.Vector2(55.5, 83), u); return new THREE.Vector3(c.x, height(c.x, c.y) + 1.45, c.y); };
      const rimTick = (t: number) => {
        F.tick(t); WF.tick(t); let k = 0; while (k < keys.length - 2 && t > keys[k + 1][0]) k++; const a = keys[k], b = keys[k + 1], u = smooth(a[0], b[0], t), v = a.map((x, i) => mix(x, b[i], u)), mv = b[1] !== a[1] ? Math.sin(u * 30) : 0;
        cam.position.set(v[1] + 0.02 * Math.sin(t * 1.7), height(v[1], v[2]) + 1.55 + 0.025 * Math.abs(mv), v[2]); cam.lookAt(v[3], height(v[3], v[4]) + 1.55 - v[5], v[4]); cam.rotateZ(0.03 + 0.01 * mv + 0.008 * Math.sin(t * 0.8));
        const w = smooth(9.6, 14.0, t), rp = ruizAt(t), ahead = rp.clone().add(new THREE.Vector3(wd.x, 0, wd.y).multiplyScalar(25)), tgt = t < 6.3 ? ahead : new THREE.Vector3(mix(5, -25, w), 0, mix(-5, -330, w)); if (t >= 6.3) tgt.lerp(ahead, 1 - smooth(6.3, 7.3, t)); tgt.y = height(tgt.x, tgt.z); sp.position.copy(rp); cone.position.copy(rp); sp.target.position.copy(tgt); cone.lookAt(tgt); sp.intensity = 4000; cone.visible = true;
        const ph = Math.floor(t * 5) % 2; bars.forEach((b2, i) => (b2.visible = (i % 2) === ph));
      };
      return {scene, cam, tick: rimTick, look: {barrel: 0.24, split: 0.0022, sat: 0.62, vig: 0.75, grain: 0.07, lift: new THREE.Vector3(0.03, 0.033, 0.036), tint: new THREE.Vector3(0.95, 1, 1.05)}, bloom: [0.45, 0.5, 0.9], exposure: 0.95};
    }
    return {scene, cam, tick: (t) => { F.tick(t); place(t); const ph = Math.floor(t * 5) % 2; bars.forEach((b, i) => (b.visible = (i % 2) === ph)); }, look: {barrel: 0, split: 0.0008, sat: 0.85, vig: 0.6, grain: 0.03, tint: new THREE.Vector3(0.96, 1, 1.06)}, bloom: [0.55, 0.7, 0.85], exposure: 1.25};
  }
  // the ground shots, all in one place: 'dash' (driving in), 'bodycam' (walking up to the officers), 'rim' (at the crater's edge)
  const E: [number, number] = [-R * 1.72, 18]; // where the officers stand: in the trees, the crater's glow beyond them
  const XS = E[0] - 16, ZS = E[1] + 3; // where James parks
  const roadZ = (x: number) => ZS + 18 * Math.sin((XS - x) / 120) * smooth(XS - 30, XS - 140, x); // the county road curves in, then a dirt track to the trees
  const onRoad = (x: number, z: number) => x < XS + 3 && x > XS - 520 && Math.abs(z - roadZ(x)) < 7;
  scene.fog = new THREE.FogExp2('#141016', shot === 'dash' ? 0.006 : (shot as ShotId) === 'rim' ? 0.0045 : 0.012);
  if (shot === 'dash') scene.add(terrain(A, 330, XS - 160, ZS, 520)); else scene.add(terrain(A, 260, E[0], E[1], 360));
  const box: [number, number, number, number] = shot === 'dash' ? [XS - 470, E[0] + 70, ZS - 120, ZS + 120] : [E[0] - 220, 97, E[1] - 240, E[1] + 200];
  const nearTest = shot === 'dash' ? (x: number, z: number) => Math.abs(z - roadZ(Math.min(x, XS))) < 55 || Math.hypot(x - E[0], z - E[1]) < 70 : () => true;
  const woods = forest(A, box, shot === 'dash' ? 6 : 5.2, nearTest, 9, 0.42, (x, z) => Math.hypot(x - E[0] - 1, z - E[1]) > 11 && !onRoad(x, z) && !(x < E[0] && Math.abs(z - E[1] - 1) < 6 && x > E[0] - 40)); scene.add(woods);
  scene.add(wreck(A, 2400, 5000, 23)); // the same torn swath the aerial shows
  scene.add(shards(18, (q) => [E[0] + 4.5 + q() * 22, E[1] - 9 + q() * 18], 4, 0.9));
  scene.add(shards(1, () => [E[0] - 6.3, E[1] - 0.4], 41, 0.55)); // the piece by the path ("It's hollow")
  scene.add(shards(26, (q) => { const a = q() * TAU, d = R * (0.2 + q() * 0.75); return [Math.cos(a) * d, Math.sin(a) * d]; }, 12, 2.2)); // pieces in and around the crater
  const all = woods.userData.spots as number[][];
  const spots: [number, number, number][] = all.filter(([x, z]) => { const d = Math.hypot(x - E[0], z - E[1]); return d > 10 && d < 55 && x > E[0] + 4 && Math.abs(z - E[1]) < (x - E[0] + 6) * 0.55; }).filter((_, i) => i % 3 === 0).slice(0, 9).map(([x, z, h]) => [x, z, h]);
  if (shot !== 'bodycam') spots.push(...all.filter(([x, z]) => { const r = Math.hypot(x, z); return r > 125 && r < 175 && z < 40; }).filter((_, i) => i % 9 === 0).slice(0, 10).map(([x, z, h]) => [x, z, h] as [number, number, number]));
  const F = fires(spots, 2); scene.add(F.g);
  for (const [x, z] of spots.slice(0, 9)) { const l = new THREE.PointLight('#ff7a30', shot === 'dash' ? 130 : 260, 45, 2); l.position.set(x, height(x, z) + 5, z); scene.add(l); }
  core.intensity = (shot as ShotId) === 'rim' ? 6e4 : 2.5e4; if ((shot as ShotId) !== 'rim') core.position.set(E[0] + 120, height(E[0] + 110, E[1]) + 8, E[1]);
  // Ruiz's cruiser, light bar going, parked where the trees open up
  const RC = cruiser(); RC.g.position.set(E[0] - 10, height(E[0] - 10, E[1] + 10), E[1] + 10); RC.g.rotation.y = Math.PI / 2 + 0.5; scene.add(RC.g); RC.hlM.emissiveIntensity = 20;
  const lb = [new THREE.PointLight('#ff2030', 70, 40, 2), new THREE.PointLight('#2050ff', 70, 40, 2)]; lb.forEach((l, i) => { l.position.set(E[0] - 10, RC.g.position.y + 2, E[1] + 10 + (i ? -0.4 : 0.4)); scene.add(l); });
  scene.add(officer(A, 'torch', [E[0] + 2.5, E[1] - 1.4], Math.PI / 2 + 0.25, true), officer(A, 'turned', [E[0] + 0.4, E[1] + 2.2], -Math.PI / 2 - 0.4, false), officer(A, 'hips', [E[0] + 4.8, E[1] + 3.6], Math.PI / 2 - 0.2, true));
  const W = mover(A, 'search', [E[0] + 7, E[1] - 4], -0.6); scene.add(W.o); // a fourth officer, crouched over the pieces
  // forest floor: ferns, fallen trunks, stumps and rocks, kept off the path he walks and the spot the officers stand
  const rr = rng(21), litter = (src: THREE.Object3D, n: number, s0: number, s1: number, ok: (x: number, z: number) => boolean, x0 = E[0] - 14, z0 = E[1] - 22, w = 50, d = 44) => { for (let i = 0; i < n; i++) { const x = x0 + rr() * w, z = z0 + rr() * d; if (!ok(x, z)) continue; const o = src.clone(true); o.traverse((c: any) => { if (c.isMesh) c.castShadow = c.receiveShadow = true; }); o.scale.setScalar(s0 + rr() * (s1 - s0)); o.position.set(x, height(x, z) - 0.05, z); o.rotation.y = rr() * TAU; scene.add(o); } };
  const path = (x: number, z: number) => x < E[0] - 2 && x > E[0] - 18 && Math.abs(z - (E[1] + 1 + (x - E[0] + 2) * -0.16)) < 1.1;
  const clear = (x: number, z: number) => Math.hypot(x - E[0] - 2.5, z - E[1] - 1) > 4.2 && !path(x, z) && Math.hypot(x - E[0] + 6.3, z - E[1] + 0.4) > 1.3 && Math.hypot(x - XS, z - ZS) > 4 && Math.hypot(x - E[0] + 10, z - E[1] - 10) > 4 && !onRoad(x, z);
  if ((shot as ShotId) !== 'rim') { litter(A.fern, 1400, 1.0, 2.2, clear); litter(A.stump, 14, 0.8, 1.4, clear); litter(A.log, 16, 2.4, 3.2, clear); litter(A.boulder, 18, 0.25, 0.8, clear); scene.add(forest(A, [E[0] - 30, E[0] + 60, E[1] - 40, E[1] + 40], 4.5, () => true, 31, 0.4, (x, z) => clear(x, z) && Math.hypot(x - E[0] - 2, z - E[1] - 1) > 9, 0.12)); }
  else litter(A.boulder, 60, 0.4, 1.4, () => true, 20, 50, 70, 60);
  const looks = {barrel: 0.24, split: 0.0022, sat: 0.62, vig: 0.75, grain: 0.07, lift: new THREE.Vector3(0.03, 0.033, 0.036), tint: new THREE.Vector3(0.95, 1, 1.05)};
  const cam = new THREE.PerspectiveCamera(78, 9 / 16, 0.1, 3000);
  if (shot === 'dash') {
    // the road: asphalt with a yellow centre line, then a dirt track the last stretch into the trees
    const N = 600, X0 = XS - 520, pos: number[] = [], uvs: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) { const x = X0 + (i / N) * (XS + 2 - X0), z = roadZ(x); for (const s of [-1, 1]) { const zz = z + s * 3.6; pos.push(x, Math.max(height(x, zz), height(x, z)) + 0.07, zz); uvs.push(x, s); } if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); rg.setIndex(idx); rg.computeVertexNormals();
    const rm = new THREE.ShaderMaterial({lights: false, fog: true, uniforms: {...THREE.UniformsLib.fog, XS: {value: XS}}, vertexShader: '#include <fog_pars_vertex>\nvarying vec2 u;varying vec3 w;void main(){u=uv;w=position;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;\n#include <fog_vertex>\n}',
      fragmentShader: '#include <fog_pars_fragment>\nuniform float XS;varying vec2 u;varying vec3 w;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){float dirt=smoothstep(XS-70.,XS-40.,u.x);vec3 c=mix(vec3(.05,.05,.055),vec3(.11,.09,.07),dirt)*(.8+.4*h(floor(w.xz*8.)));float line=(1.-dirt)*step(abs(u.y),.03)*step(.5,fract(u.x/9.));c=mix(c,vec3(.55,.42,.08),line);float edge=(1.-dirt)*step(.93,abs(u.y))*step(abs(u.y),.97);c=mix(c,vec3(.5),edge);gl_FragColor=vec4(c,1.);\n#include <fog_fragment>\n}'});
    scene.add(new THREE.Mesh(rg, rm));
    // smoke drifting across the road as it gets close
    const sm = new THREE.Group(); for (let i = 0; i < 40; i++) { const x = XS - 260 + i * 6 + (rr() - 0.5) * 4, z = roadZ(x) + (rr() - 0.5) * 14, sp = new THREE.Sprite(new THREE.SpriteMaterial({map: (F.g.children.find((c) => (c as any).isSprite) as THREE.Sprite)?.material.map, color: '#6a5a52', transparent: true, opacity: 0.12, depthWrite: false})); sp.position.set(x, height(x, z) + 2 + rr() * 4, z); sp.scale.setScalar(9 + rr() * 8); sp.userData.v = rr(); sm.add(sp); } scene.add(sm);
    const car = cruiser(); car.hlM.emissiveIntensity = 30; scene.add(car.g); car.g.traverse((c: any) => { if (c.isMesh && c.material.clearcoat !== undefined) c.material.envMapIntensity = 0.15; }); // a dark hood, not a mirror car.lights(1, 0);
    const hl = [-0.6, 0.6].map((x) => { const l = new THREE.SpotLight('#fff1dc', 380, 140, 0.42, 0.45, 1.6); l.position.set(x, 0.8, 2.5); l.target.position.set(x * 3, -0.6, 40); car.g.add(l, l.target); return l; }); hl[0].castShadow = true; hl[0].shadow.mapSize.set(1024, 1024);
    const bar = [new THREE.PointLight('#ff1020', 0, 18, 2), new THREE.PointLight('#1040ff', 0, 18, 2)]; bar[0].position.set(0.4, 1.9, -0.2); bar[1].position.set(-0.4, 1.9, -0.2); car.g.add(...bar);
    car.g.add(cam); cam.position.set(0.05, 1.42, 1.05); cam.rotation.set(0.03, Math.PI, 0); // dash camera on the windscreen, looking forward (+z)
    const L = 22 * 13 + 22 * 4 / 2, S = (t: number) => (t < 13 ? 22 * t : t < 17 ? 22 * 13 + 22 * (t - 13) - 2.75 * (t - 13) ** 2 : L), q = new THREE.Vector3();
    const tick = (t: number) => {
      F.tick(t); W.tick(t); const x = XS - L + S(t), z = roadZ(x), y = height(x, z), dz = roadZ(x + 0.5) - z, bump = t < 17 ? 0.012 * Math.sin(t * 13) * Math.sin(t * 3.1) : 0;
      car.g.position.set(x, y + bump + (S(t) > L - 55 ? 0.03 * Math.sin(t * 21) : 0), z); car.g.rotation.set(0, Math.atan2(1, dz * 2), 0); // nose along the road
      const ph = Math.floor(t * 5) % 2; bar.forEach((b, i) => (b.intensity = i === ph ? 5 : 0.3)); car.lights(1, t);
      sm.children.forEach((c) => { const sp = c as THREE.Sprite; sp.material.rotation = t * 0.1 + sp.userData.v * 6; });
      const ph2 = Math.floor(t * 4.3) % 2; lb[0].intensity = ph2 ? 70 : 4; lb[1].intensity = ph2 ? 4 : 70; RC.lights(1, t * 0.86);
    };
    return {scene, cam, tick, look: {...looks, barrel: 0.3, split: 0.003, sat: 0.55, grain: 0.08}, bloom: [0.45, 0.5, 0.92], exposure: 0.8};
  }
  // walking: James's own flashlight, a step bob and a little sway
  const torch = new THREE.SpotLight('#e8f0ff', (shot as ShotId) === 'rim' ? 35 : 220, 60, 0.36, 0.5, 1.6); torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.bias = -0.0004; cam.add(torch, torch.target); torch.position.set(0.18, -0.35, 0); torch.target.position.set(0.1, -0.6, -6); scene.add(cam);
  type K = [number, number, number, number, number, number]; // t, x, z, look x, look z, look drop
  const keys: K[] = shot === 'bodycam'
    ? [[0, E[0] - 14, E[1] + 3.6, E[0] - 4, E[1] + 1, 0.2], [3.6, E[0] - 8.4, E[1] + 1.3, E[0] - 6.3, E[1] - 0.4, 1.15], [9.2, E[0] - 8.3, E[1] + 1.2, E[0] - 6.3, E[1] - 0.4, 1.1], [11.5, E[0] - 6.2, E[1] + 1.1, E[0] + 3, E[1] - 0.5, 0.2], [14.5, E[0] - 2.6, E[1] + 1.1, E[0] + 2.5, E[1] - 1.2, 0.1], [20, E[0] - 2.4, E[1] + 1.2, E[0] + 3, E[1] + 1, 0.1]]
    : [[0, 64, 91, 0, 0, 0], [3, 57, 81, 0, 0, 0], [5, 57, 81, 0, 0, 0], [8, 57, 81, -18, -210, 0.4], [12, 57, 81, -20, -230, 0.3]];
  const at = (t: number) => { let k = 0; while (k < keys.length - 2 && t > keys[k + 1][0]) k++; const a = keys[k], b = keys[k + 1], u = smooth(a[0], b[0], t); return {k, u, moving: b[1] !== a[1] || b[2] !== a[2], v: a.map((x, i) => mix(x, b[i], u))}; };
  const beam = (shot as ShotId) === 'rim' ? (() => { // Ruiz, just off frame left, swings his flashlight from the crater to the dark beyond it
    const sp = new THREE.SpotLight('#e8f0ff', 2500, 400, 0.2, 0.5, 1.2); const from = new THREE.Vector3(55.5, height(55.5, 83) + 1.45, 83); sp.position.copy(from); scene.add(sp, sp.target);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(6, 80, 32, 1, true).translate(0, -40, 0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec3 p;varying vec3 n;varying vec3 v;void main(){p=position;n=normalize(normalMatrix*normal);vec4 w=modelViewMatrix*vec4(position,1.);v=normalize(-w.xyz);gl_Position=projectionMatrix*w;}', fragmentShader: 'varying vec3 p;varying vec3 n;varying vec3 v;void main(){float along=clamp(p.z/80.,0.,1.);float edge=pow(abs(dot(n,v)),1.5);gl_FragColor=vec4(vec3(.55,.62,.75)*(1.-along)*(1.-along)*edge*.12,1.);}'}));
    cone.position.copy(from); scene.add(cone);
    return (t: number) => { const u = smooth(3.6, 7.6, t), tgt = new THREE.Vector3(mix(5, -22, u), 0, mix(-5, -200, u)); tgt.y = height(tgt.x, tgt.z); sp.target.position.copy(tgt); cone.lookAt(tgt); sp.intensity = 2500 * smooth(3.0, 3.4, t); cone.visible = t > 3.0; };
  })() : () => {};
  const tick = (t: number) => {
    F.tick(t); W.tick(t); beam(t);
    const ph2 = Math.floor(t * 4.3) % 2; lb[0].intensity = ph2 ? 70 : 4; lb[1].intensity = ph2 ? 4 : 70; RC.lights(1, t * 0.86);
    const {v, moving, u} = at(t), step = moving ? Math.sin(u * 40) : 0, x = v[1], z = v[2], y = height(x, z) + 1.55 + 0.025 * Math.abs(step);
    cam.position.set(x + 0.02 * Math.sin(t * 1.7), y + 0.01 * Math.sin(t * 2.3), z + 0.02 * Math.cos(t * 1.3));
    cam.lookAt(v[3], height(v[3], v[4]) + 1.55 - v[5] + 0.015 * Math.sin(t * 0.9), v[4]); cam.rotateZ(0.03 + 0.012 * step + 0.008 * Math.sin(t * 0.8));
  };
  return {scene, cam, tick, look: looks, bloom: [0.45, 0.5, 0.9], exposure: (shot as ShotId) === 'rim' ? 1.0 : 0.9};
};

/** Contact shadows that skip see-through things (smoke, flames, beams), or they come out as black boxes. */
export class AO extends GTAOPass {
  overrideVisibility() {
    const s = this as any;
    s.scene.traverse((o: any) => { s._visibilityCache.set(o, o.visible); const m = o.material; if (o.isSprite || o.isPoints || (m && (m.transparent || m.isShaderMaterial))) o.visible = false; });
  }
}

/** Night sky: deep blue overhead, stars, a faint warm band low in the east where the city is. */
const sky = () => new THREE.Mesh(new THREE.SphereGeometry(30000, 64, 32), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 p;float h(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);}
  void main(){float y=p.y;vec3 c=mix(vec3(.025,.035,.06),vec3(.006,.01,.024),smoothstep(0.,.5,y));
    vec3 g=floor(p*900.);float st=step(.9975,h(g))*smoothstep(.05,.3,y)*(.4+.6*h(g+1.));c+=vec3(.8,.85,1.)*st*.9;
    float east=pow(max(0.,-p.z),40.);c+=vec3(.55,.26,.1)*east*exp(-pow(y*14.,2.))*.25;
    gl_FragColor=vec4(c,1.);}`}));

const boot = (A: Assets, shot: ShotId, w: number, h: number, debug = false) => {
  const r = new THREE.WebGLRenderer({antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  r.setPixelRatio(1); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
  const B = world(A, shot); if (debug) { B.scene.environmentIntensity = 4; B.scene.add(new THREE.AmbientLight('#fff', 2)); } B.cam.aspect = w / h; B.cam.updateProjectionMatrix(); r.toneMappingExposure = B.exposure;
  const fx = new EffectComposer(r, new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, samples: 4}));
  const ao = new AO(B.scene, B.cam, w, h); ao.updateGtaoMaterial({radius: shot === 'aerial' ? 18 : shot === 'room' || shot === 'porch' || shot === 'drive' ? 0.4 : shot === 'rim' || shot === 'hill' ? 1.5 : 1.2, distanceExponent: 1.5, thickness: shot === 'aerial' ? 20 : 1.5, scale: 1.2, samples: 16});
  const fin = new ShaderPass(finish); Object.entries(B.look).forEach(([k, v]) => (fin.uniforms[k].value = v)); fin.uniforms.aspect.value = w / h;
  fx.addPass(new RenderPass(B.scene, B.cam)); fx.addPass(ao); fx.addPass(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), ...B.bloom)); fx.addPass(new OutputPass()); fx.addPass(fin);
  return {canvas: r.domElement, draw: (t: number) => { B.tick(t); fin.uniforms.time.value = t; fx.render(); }};
};

export const SheriffTest: React.FC<{shot: ShotId; debug?: boolean; t0?: number}> = ({shot, debug, t0}) => {
  const frame = useCurrentFrame(), {fps, width, height: h} = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null), gl = useRef<ReturnType<typeof boot> | null>(null);
  const [A, setA] = useState<Assets | null>(null), [handle] = useState(() => delayRender('sheriff assets', {timeoutInMilliseconds: 200000}));
  useLayoutEffect(() => { load().then((a) => { setA(a); }).catch((e) => { console.error(e); throw e; }); }, []);
  useLayoutEffect(() => {
    if (!A) return;
    gl.current ??= boot(A, shot, width, h, debug);
    gl.current.draw(frame / fps + (t0 ?? 0)); ref.current!.getContext('2d')!.drawImage(gl.current.canvas, 0, 0);
    continueRender(handle);
  }, [A, frame]);
  return <canvas ref={ref} width={width} height={h} style={{width, height: h, display: 'block'}} />;
};
