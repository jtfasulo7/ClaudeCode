import React, {useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/examples/jsm/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {BokehPass} from 'three/examples/jsm/postprocessing/BokehPass.js';
import {U} from './fluid';
import type {V3} from './kit';
const TAU2 = Math.PI * 2;
/** The band the captions use (Captions.tsx: top 345, 84 px, up to two lines), as a share of the frame height. Labels are kept out of it. */
export const CAP_BAND = [0.15, 0.3] as const;
/** Where small labels may sit: below the captions (y 480) and above the apps' caption and username area (y 1200), clear of the button rail on the right. */
export const LABEL_ZONE = {x: [0.1, 0.795], y: [0.25, 0.625]} as const;

/** `speed`: pixels a second that things move on their own, on top of the camera, so fast parts get enough blur steps.
 * `dist`, `az`, `el` place the camera around `at`. Working in distance lets one move go from a water tower to a germ. */
export type Shot = {at: V3; dist: number; az: number; el: number; fov?: number; fog?: THREE.ColorRepresentation; haze?: number; key?: number; lamp?: number; env?: number; speed?: number; focus?: number; punch?: number};
/** `focus` 0-1: depth of field on the shot's target (needs `World.dof`). `punch`: seconds since a cut; the first 0.25 s eases in from a 7% zoom. */
/** A small diagram label: a dot on a 3D point, a leader line, caps text. `screen` pins it to the frame instead (0-1). `big` is a number readout. */
export type Label = {text: string; at?: V3; screen?: [number, number]; dx?: number; dy?: number; k?: number; big?: boolean; color?: string};
/** `look: true` adds the diagram finish: a faint grid on the dark background and a vignette. `labels` are drawn on top, after the 3D. */
export type World = {scene: THREE.Scene; update: (t: number) => Shot; labels?: (t: number) => Label[]; look?: boolean; dof?: boolean; day?: Day | ((t: number) => Day)};
/** Daylight: one fixed `sun` (direction to it) over a set `span` wide around `centre`. The lit set itself, seen from `probe`, becomes the bounce light and reflections. `steps`: moments per frame, each with its own point on the sun, the lens and the pixel, which gives soft shadows, true lens blur (`Shot.focus`) and smooth edges. Render at scale 1. */
export type Day = {key?: string; sky?: string; sun: V3; centre: V3; span: number; probe: V3; hide?: THREE.Object3D; steps?: number; softness?: number; colour?: string};

const FINISH = {uniforms: {tDiffuse: {value: null}, aspect: {value: 9 / 16}, grid: {value: 1}, grade: {value: 1}}, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float aspect,grid,grade;varying vec2 q;void main(){vec4 c=texture2D(tDiffuse,q);vec2 p=vec2(q.x,q.y/aspect)*24.;vec2 g=abs(fract(p-.5)-.5)/fwidth(p);float l=1.-min(min(g.x,g.y),1.);
  float dark=1.-smoothstep(.035,.11,dot(c.rgb,vec3(.3,.59,.11)));c.rgb+=vec3(.55,.6,.68)*l*.045*dark*grid;float v=smoothstep(1.05,.35,length((q-.5)*vec2(1.,1.35)));c.rgb*=mix(.62,1.,v);vec3 s=clamp(c.rgb,0.,1.);c.rgb=mix(c.rgb,s*s*(3.-2.*s),.45*grade);c.rgb*=mix(1.,smoothstep(0.,.11,1.-q.y)*smoothstep(0.,.16,q.y),.85*grade);gl_FragColor=c;}`};

/** Smooth path through keyframes that never overshoots and never stops dead at a key. */
export const curve = (k: [number, number][]) => {
  const n = k.length, d = k.slice(1).map((b, i) => (b[1] - k[i][1]) / (b[0] - k[i][0])), m = k.map((_, i) => (i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (t: number) => {
    if (t <= k[0][0]) return k[0][1];
    if (t >= k[n - 1][0]) return k[n - 1][1];
    let i = 0; while (t > k[i + 1][0]) i++;
    const h = k[i + 1][0] - k[i][0], u = (t - k[i][0]) / h, a = u * u, b = a * u;
    return (2 * b - 3 * a + 1) * k[i][1] + (b - 2 * a + u) * h * m[i] + (3 * a - 2 * b) * k[i + 1][1] + (b - a) * h * m[i + 1];
  };
};

/** Contact shadows, skipping see-through things. */
class AO extends GTAOPass {
  overrideVisibility() {
    const s = this as any;
    s.scene.traverse((o: any) => { s._visibilityCache.set(o, o.visible); const m = o.material; if (o.isPoints || o.isLine || (m && (m.transparent || m.transmission > 0 || m.isShaderMaterial))) o.visible = false; });
  }
}

/** Dusk sky plus softboxes: what shiny surfaces reflect. */
const environment = (r: THREE.WebGLRenderer) => {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), new THREE.ShaderMaterial({side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float y=p.y;vec3 c=mix(vec3(.05,.05,.055),vec3(.55,.5,.45),smoothstep(-.25,.04,y));c=mix(c,vec3(.16,.24,.38),smoothstep(.03,.55,y));gl_FragColor=vec4(c,1.);}'})));
  const card = (w: number, h: number, at: V3, i: number, c: string) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide})); m.position.set(...at); m.lookAt(0, 0, 0); s.add(m); };
  card(16, 22, [-26, 18, 16], 11, '#fff0dc'); card(8, 26, [30, 12, 8], 5, '#bcd8ff'); card(30, 5, [0, 34, -4], 7, '#ffffff'); card(7, 18, [14, 8, -30], 5, '#cfe2ff');
  return new THREE.PMREMGenerator(r).fromScene(s, 0.01).texture;
};

/** Pixels the picture travels between two moments. */
const travel = (a: Shot, b: Shot, h: number, dt: number) => {
  const unit = h / 2 / Math.tan((((a.fov ?? 30) / 2) * Math.PI) / 180), rad = Math.PI / 180;
  return (Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1], b.at[2] - a.at[2]) / a.dist) * unit + (Math.abs(b.az - a.az) + Math.abs(b.el - a.el)) * rad * unit * 0.3 + Math.abs(Math.log(b.dist / a.dist)) * h * 0.5 + (a.speed ?? 0) * dt;
};

const boot = (w: number, h: number, dpr: number, build: () => World) => {
  const r = new THREE.WebGLRenderer({antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  r.setPixelRatio(dpr); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  const world = build(), {scene} = world, cam = new THREE.PerspectiveCamera(30, w / h, 0.1, 200);
  const base = (scene.environment = environment(r));
  const key = new THREE.DirectionalLight('#ffe9cf'), rim = new THREE.DirectionalLight('#8fbcff'), lamp = new THREE.PointLight('#dff1ff', 0, 0, 1.6);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0006; key.shadow.radius = 3;
  scene.add(key, key.target, rim, rim.target, lamp);
  const dayOf = (at: number) => (typeof world.day === 'function' ? world.day(at) : world.day), rooms = new Map<string, THREE.Texture>(), sunAt = new THREE.Vector3(), jit = {on: false, a: 0, r: 0, x: 0, y: 0}; let day = dayOf(0);
  const placeSun = () => { // the light's position on the sun's disc for this moment
    const d = day!, L = d.span * 2.2, u = new THREE.Vector3(...d.sun).normalize(), a = new THREE.Vector3(0, 1, 0).cross(u).normalize(), b = u.clone().cross(a), R = jit.on ? L * (d.softness ?? 0.03) * jit.r : 0;
    sunAt.set(...d.centre); key.target.position.copy(sunAt); key.position.copy(sunAt).addScaledVector(u, L).addScaledVector(a, Math.cos(jit.a) * R).addScaledVector(b, Math.sin(jit.a) * R);
    const c = key.shadow.camera; c.left = c.bottom = -d.span / 2; c.right = c.top = d.span / 2; c.near = L * 0.2; c.far = L * 2; c.updateProjectionMatrix(); key.shadow.normalBias = d.span / 1600; key.shadow.bias = -0.0002;
  };
  if (day) { r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1; rim.visible = lamp.visible = false; }
  const light = (d: Day) => { // sun, then the room's own bounce light the first time a room is seen (a function of `t` for `day` lets each set have its own)
    day = d; placeSun(); key.color.set(d.colour ?? '#ffe3bd'); const id = d.key ?? '', sky = new THREE.Color(d.sky ?? '#cfdcea');
    if (!rooms.has(id)) {
      const gen = new THREE.PMREMGenerator(r), was = d.hide?.visible, clear = r.autoClear; if (d.hide) d.hide.visible = false; r.autoClear = true; key.intensity = 4.2; scene.environmentIntensity = 1; scene.environment = base; scene.background = sky; scene.fog = null;
      for (let i = 0; i < 2; i++) { scene.position.set(-d.probe[0], -d.probe[1], -d.probe[2]); scene.updateMatrixWorld(true); const map = gen.fromScene(scene, 0.02, 0.05, 200).texture; scene.position.set(0, 0, 0); scene.updateMatrixWorld(true); scene.environment = map; rooms.set(id, map); } // twice, so light bounces twice
      if (d.hide) d.hide.visible = was!; gen.dispose(); r.autoClear = clear;
    }
    scene.environment = rooms.get(id)!; scene.background = sky;
  };
  const fx = new EffectComposer(r, new THREE.WebGLRenderTarget(w * dpr, h * dpr, {type: THREE.HalfFloatType, samples: dpr > 1 ? 2 : 4}));
  fx.setPixelRatio(dpr); fx.setSize(w, h);
  const ao = new AO(scene, cam, w, h);
  fx.addPass(new RenderPass(scene, cam)); fx.addPass(ao);
  // One broken pixel (not a number) would be smeared into a big black block by the glow, so blank it first
  fx.addPass(new ShaderPass({uniforms: {tDiffuse: {value: null}}, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 q;float ok(float v){return v>=0.&&v<1e4?v:0.;}void main(){vec4 c=texture2D(tDiffuse,q);gl_FragColor=vec4(ok(c.r),ok(c.g),ok(c.b),1.);}'}));
  fx.addPass(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.22, 0.6, 0.92)); const dof = world.dof ? new BokehPass(scene, cam, {focus: 10, aperture: 0, maxblur: 0.008}) : null; if (dof) fx.addPass(dof); fx.addPass(new OutputPass()); if (world.look) { const f = new ShaderPass(FINISH); f.uniforms.aspect.value = w / h; fx.addPass(f); } fx.renderToScreen = false;
  scene.traverse((o: any) => o.material?.isLineMaterial && o.material.resolution.set(w * dpr, h * dpr));
  // Blur steps are summed in half-float so thin layers don't band
  const sum = new THREE.WebGLRenderTarget(w * dpr, h * dpr, {type: THREE.HalfFloatType, depthBuffer: false});
  const copy = (blending: THREE.Blending) => new FullScreenQuad(new THREE.ShaderMaterial({blending, transparent: blending === THREE.AdditiveBlending, depthTest: false, depthWrite: false, uniforms: {m: {value: null}, k: {value: 1}}, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 q;uniform sampler2D m;uniform float k;void main(){gl_FragColor=vec4(texture2D(m,q).rgb*k,1.);}'}));
  const add = copy(THREE.AdditiveBlending), show = copy(THREE.NoBlending), pass = (f: FullScreenQuad, tex: THREE.Texture, k: number, to: THREE.WebGLRenderTarget | null) => { const u = (f.material as THREE.ShaderMaterial).uniforms; u.m.value = tex; u.k.value = k; r.setRenderTarget(to); f.render(r); };
  let ratio = dpr; const probe = new Uint16Array(4);
  const ink = (x: CanvasRenderingContext2D, t: number) => { // labels, drawn crisp at full resolution after the 3D
    const list = world.labels?.(t) ?? []; if (!list.length) return;
    const s = dpr, P = new THREE.Vector3(); x.save(); x.scale(s, s); x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,0,0,.95)'; x.shadowBlur = 12 * s; // keeps labels readable over bright pictures
    for (const L of list) {
      const k = L.k ?? 1; if (k <= 0.01) continue;
      let px: number, py: number;
      if (L.at) { P.set(...L.at).project(cam); if (P.z > 1) continue; px = (P.x * 0.5 + 0.5) * w; py = (0.5 - P.y * 0.5) * h; } else { px = L.screen![0] * w; py = L.screen![1] * h; }
      const dx = L.dx ?? 0, c = L.color ?? '#e6e9ee', ex = px + dx; let ey = py + (L.dy ?? 0); const dy = ey - py;
      ey = Math.min(Math.max(ey, LABEL_ZONE.y[0] * h), LABEL_ZONE.y[1] * h); // JT's rule: no text ever overlaps the captions; and the apps' own buttons and text cover the rest (research/caption-layout.md)
      x.globalAlpha = k; x.strokeStyle = c; x.fillStyle = c;
      if (L.at && (dx || dy)) { x.globalAlpha = 0.55 * k; x.lineWidth = 1.6; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.lineTo(ex + Math.sign(dx || 1) * 14, ey); x.stroke(); x.globalAlpha = k; x.beginPath(); x.arc(px, py, 3.2, 0, TAU2); x.fill(); }
      let tx = ex + (dx < 0 ? -20 : dx > 0 ? 20 : 0);
      x.font = L.big ? '600 54px "JetBrains Mono", Consolas, monospace' : '600 30px "Segoe UI", Arial, sans-serif'; x.textAlign = dx < 0 ? 'right' : dx > 0 ? 'left' : 'center';
      (x as any).letterSpacing = L.big ? '0px' : '3px';
      const tw = x.measureText(L.text).width, lo = LABEL_ZONE.x[0] * w, hi = LABEL_ZONE.x[1] * w, left = dx < 0 ? tx - tw : dx > 0 ? tx : tx - tw / 2; // keep the whole word inside the zone
      tx += Math.max(0, lo - left) - Math.max(0, left + tw - hi);
      if (day) { const hh = L.big ? 40 : 25, l0 = (dx < 0 ? tx - tw : dx > 0 ? tx : tx - tw / 2) - 16; x.shadowBlur = 0; x.globalAlpha = 0.86 * k; x.fillStyle = '#14171c'; x.beginPath(); x.roundRect(l0, ey - hh, tw + 32, hh * 2, 10); x.fill(); x.globalAlpha = k; x.fillStyle = c; }
      x.fillText(L.text, tx, ey);
    }
    x.restore();
  };
  return {
    canvas: r.domElement, ink,
    /** One film frame: the shutter is open for `open` seconds around `t`. */
    expose(t: number, open: number, least: number) {
      const px = least > 1 ? travel(world.update(t - open / 2), world.update(t + open / 2), h, open) : 0, cut = px > 1200;
      const n = day && least > 1 ? Math.max(day.steps ?? 16, Math.min(32, Math.ceil(px / 5))) : cut ? 1 : Math.min(28, Math.max(least, Math.ceil(px / 5))), want = day ? dpr : !cut && (px > 60 || (px > 25 && ratio === 1)) ? 1 : dpr; // with a gap between the two switch points, a camera hovering near one speed can't flip the resolution (and the glow) every frame // a fast frame has no fine detail to keep, so spend the time on more steps
      if (want !== ratio) { ratio = want; fx.setPixelRatio(ratio); }
      r.autoClear = true; r.setRenderTarget(sum); r.setClearColor(0, 1); r.clear();
      for (let i = 0; i < n; i++) { r.autoClear = true; if (day) { jit.on = n > 1; jit.a = i * 2.39996; jit.r = Math.sqrt((i + 0.5) / n); jit.x = ((i * 0.7548777) % 1) - 0.5; jit.y = ((i * 0.5698403) % 1) - 0.5; } this.draw(cut ? t + open / 2 : t + ((i + 0.5) / n - 0.5) * open); r.autoClear = false; pass(add, fx.readBuffer.texture, 1 / n, sum); r.readRenderTargetPixels(sum, 0, 0, 1, 1, probe); } // reading a pixel makes the chip finish each step; a long queue gets it reset by Windows
      pass(show, sum.texture, 1, null); r.autoClear = true;
      if (r.getContext().isContextLost()) throw new Error('The graphics chip dropped out, so this frame is blank. Run again with RESUME=1.');
    },
    draw(t: number) {
      U.t.value = t;
      const s = world.update(t), a = (s.az * Math.PI) / 180, e = (s.el * Math.PI) / 180, D = s.dist, at = new THREE.Vector3(...s.at), F = D * 0.62;
      cam.position.set(Math.sin(a) * Math.cos(e) * D, Math.sin(e) * D, Math.cos(a) * Math.cos(e) * D).add(at);
      cam.fov = (s.fov ?? 30) * (s.punch !== undefined && s.punch < 0.25 ? 1 - 0.07 * (1 - s.punch / 0.25) ** 2 : 1); cam.near = D * 0.03; cam.far = Math.max(D * 60, 6); cam.lookAt(at); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      if (day) {
        if (jit.on) { const R = (s.focus ?? 0) * D * 0.012 * jit.r, e1 = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), e2 = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), th = jit.a * 1.7; cam.position.addScaledVector(e1, Math.cos(th) * R).addScaledVector(e2, Math.sin(th) * R); cam.lookAt(at); cam.setViewOffset(w, h, jit.x, jit.y, w, h); cam.updateMatrixWorld(); }
        light(dayOf(t)!); key.intensity = 4.2 * (s.key ?? 1); scene.environmentIntensity = s.env ?? 1; scene.fog = null;
        ao.updateGtaoMaterial({radius: day.span * 0.02, distanceExponent: 1.2, thickness: day.span * 0.03, scale: 0.85, samples: 16, screenSpaceRadius: false});
        fx.render(); return;
      }
      if (dof) { const u = (dof as any).uniforms; u.focus.value = D; u.aperture.value = ((s.focus ?? 0) * 0.012) / D; } // blur grows with distance from the target, about 0.6% of the frame at half a shot-length away
      key.intensity = 3.4 * (s.key ?? 1); rim.intensity = 1.5 * (s.key ?? 1); scene.environmentIntensity = 0.55 * (s.env ?? 1);
      key.position.copy(at).add(new THREE.Vector3(-0.55, 0.95, 0.75).multiplyScalar(D * 1.6)); key.target.position.copy(at);
      rim.position.copy(at).add(new THREE.Vector3(0.9, 0.5, -0.8).multiplyScalar(D)); rim.target.position.copy(at);
      const c = key.shadow.camera; c.left = c.bottom = -F; c.right = c.top = F; c.near = D * 0.05; c.far = D * 5; c.updateProjectionMatrix(); key.shadow.normalBias = F / 900;
      lamp.position.copy(cam.position).lerp(at, 0.25).add(new THREE.Vector3(0, D * 0.12, 0)); lamp.intensity = (s.lamp ?? 0) * D ** 1.6;
      scene.fog = new THREE.FogExp2(s.fog ?? '#0b0f16', (s.haze ?? 0.15) / D);
      scene.background = new THREE.Color(s.fog ?? '#0b0f16');
      ao.updateGtaoMaterial({radius: D * 0.045, distanceExponent: 1.4, thickness: D * 0.05, scale: 1.25, samples: 16, screenSpaceRadius: false});
      fx.render();
    },
  };
};

/** Draws the world at time `t`. `blur` is the fewest moments averaged per frame; faster frames use more. 1 turns blur off. */
export const Stage: React.FC<{t: number; fps: number; width: number; height: number; build: () => World; blur?: number}> = ({t, fps, width, height, build, blur = 1}) => {
  const ref = useRef<HTMLCanvasElement>(null), gl = useRef<ReturnType<typeof boot> | null>(null), dpr = window.devicePixelRatio;
  useLayoutEffect(() => {
    gl.current ??= boot(width, height, dpr, build);
    gl.current.expose(t, 0.5 / fps, blur); const x = ref.current!.getContext('2d')!; x.drawImage(gl.current.canvas, 0, 0); gl.current.ink(x, t);
  }, [t]);
  return <canvas ref={ref} width={width * dpr} height={height * dpr} style={{width, height, display: 'block'}} />;
};
