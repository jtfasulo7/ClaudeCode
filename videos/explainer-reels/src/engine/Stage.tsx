import React, {useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/examples/jsm/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {U} from './fluid';
import type {V3} from './kit';

/** `speed`: pixels a second that things move on their own, on top of the camera, so fast parts get enough blur steps.
 * `dist`, `az`, `el` place the camera around `at`. Working in distance lets one move go from a water tower to a germ. */
export type Shot = {at: V3; dist: number; az: number; el: number; fov?: number; fog?: THREE.ColorRepresentation; haze?: number; key?: number; lamp?: number; env?: number; speed?: number};
export type World = {scene: THREE.Scene; update: (t: number) => Shot};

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
  scene.environment = environment(r);
  const key = new THREE.DirectionalLight('#ffe9cf'), rim = new THREE.DirectionalLight('#8fbcff'), lamp = new THREE.PointLight('#dff1ff', 0, 0, 1.6);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0006; key.shadow.radius = 3;
  scene.add(key, key.target, rim, rim.target, lamp);
  const fx = new EffectComposer(r, new THREE.WebGLRenderTarget(w * dpr, h * dpr, {type: THREE.HalfFloatType, samples: dpr > 1 ? 2 : 4}));
  fx.setPixelRatio(dpr); fx.setSize(w, h);
  const ao = new AO(scene, cam, w, h);
  fx.addPass(new RenderPass(scene, cam)); fx.addPass(ao); fx.addPass(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.22, 0.6, 0.92)); fx.addPass(new OutputPass()); fx.renderToScreen = false;
  // Blur steps are summed in half-float so thin layers don't band
  const sum = new THREE.WebGLRenderTarget(w * dpr, h * dpr, {type: THREE.HalfFloatType, depthBuffer: false});
  const copy = (blending: THREE.Blending) => new FullScreenQuad(new THREE.ShaderMaterial({blending, transparent: blending === THREE.AdditiveBlending, depthTest: false, depthWrite: false, uniforms: {m: {value: null}, k: {value: 1}}, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 q;uniform sampler2D m;uniform float k;void main(){gl_FragColor=vec4(texture2D(m,q).rgb*k,1.);}'}));
  const add = copy(THREE.AdditiveBlending), show = copy(THREE.NoBlending), pass = (f: FullScreenQuad, tex: THREE.Texture, k: number, to: THREE.WebGLRenderTarget | null) => { const u = (f.material as THREE.ShaderMaterial).uniforms; u.m.value = tex; u.k.value = k; r.setRenderTarget(to); f.render(r); };
  let ratio = dpr; const probe = new Uint16Array(4);
  return {
    canvas: r.domElement,
    /** One film frame: the shutter is open for `open` seconds around `t`. */
    expose(t: number, open: number, least: number) {
      const px = least > 1 ? travel(world.update(t - open / 2), world.update(t + open / 2), h, open) : 0, cut = px > 1200;
      const n = cut ? 1 : Math.min(28, Math.max(least, Math.ceil(px / 5))), want = px > 40 && !cut ? 1 : dpr; // a fast frame has no fine detail to keep, so spend the time on more steps
      if (want !== ratio) { ratio = want; fx.setPixelRatio(ratio); }
      r.autoClear = true; r.setRenderTarget(sum); r.setClearColor(0, 1); r.clear();
      for (let i = 0; i < n; i++) { r.autoClear = true; this.draw(cut ? t + open / 2 : t + ((i + 0.5) / n - 0.5) * open); r.autoClear = false; pass(add, fx.readBuffer.texture, 1 / n, sum); r.readRenderTargetPixels(sum, 0, 0, 1, 1, probe); } // reading a pixel makes the chip finish each step; a long queue gets it reset by Windows
      pass(show, sum.texture, 1, null); r.autoClear = true;
      if (r.getContext().isContextLost()) throw new Error('The graphics chip dropped out, so this frame is blank. Run again with RESUME=1.');
    },
    draw(t: number) {
      U.t.value = t;
      const s = world.update(t), a = (s.az * Math.PI) / 180, e = (s.el * Math.PI) / 180, D = s.dist, at = new THREE.Vector3(...s.at), F = D * 0.62;
      cam.position.set(Math.sin(a) * Math.cos(e) * D, Math.sin(e) * D, Math.cos(a) * Math.cos(e) * D).add(at);
      cam.fov = s.fov ?? 30; cam.near = D * 0.03; cam.far = Math.max(D * 60, 6); cam.lookAt(at); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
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
    gl.current.expose(t, 0.5 / fps, blur); ref.current!.getContext('2d')!.drawImage(gl.current.canvas, 0, 0);
  }, [t]);
  return <canvas ref={ref} width={width * dpr} height={height * dpr} style={{width, height, display: 'block'}} />;
};
