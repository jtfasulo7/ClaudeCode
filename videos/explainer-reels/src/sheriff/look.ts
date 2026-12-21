import * as THREE from 'three';
import {staticFile} from 'remotion';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {rng} from '../engine/surfaces';

/** Everything the sheriff film loads from public/sheriff/assets (Poly Haven, CC0, and the posed men exported from Blender). */
export type Assets = {sky: THREE.DataTexture; ground: Set; burnt: Set; bark: Set; twig: THREE.Texture; twigN: THREE.Texture; stump: THREE.Group; boulder: THREE.Group; log: THREE.Group; fern: THREE.Group; people: Record<'torch' | 'turned' | 'hips', THREE.Group>; moves: Record<Move, {scene: THREE.Group; clip: THREE.AnimationClip}>};
export const MOVES = ['walk', 'sit', 'drink', 'turn', 'ready', 'sneak', 'search'] as const; export type Move = typeof MOVES[number];
type Set = {map: THREE.Texture; normal: THREE.Texture; arm: THREE.Texture};

const url = (p: string) => staticFile(`sheriff/assets/${p}`);
const tl = new THREE.TextureLoader();
const tex = (p: string, srgb = false) => tl.loadAsync(url(p)).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; });
const set = async (d: string): Promise<Set> => ({map: await tex(`${d}/Diffuse.jpg`, true), normal: await tex(`${d}/nor_gl.jpg`), arm: await tex(`${d}/arm.jpg`)});
const glb = (p: string) => new GLTFLoader().loadAsync(url(p)).then((g) => g.scene);

let cache: Promise<Assets> | null = null;
export const load = () => (cache ??= (async () => {
  const [sky, ground, burnt, bark, twig, twigN, stump, boulder, log, fern, torch, turned, hips, ...mv] = await Promise.all([
    new RGBELoader().loadAsync(url('sky/night_2k.hdr')), set('forest_ground_05'), set('burned_ground_01'), set('pine_bark'),
    tex('fir_tree_01/textures/twig_rgba.png', true), tex('fir_tree_01/textures/fir_tree_01_twig_nor_gl_1k.jpg'),
    glb('tree_stump_01/tree_stump_01.gltf'), glb('boulder_01/boulder_01.gltf'), glb('dead_tree_trunk/dead_tree_trunk.gltf'), glb('fern_02/fern_02.gltf'),
    glb('people/torch.glb'), glb('people/turned.glb'), glb('people/hips.glb'),
    ...MOVES.map((m) => new GLTFLoader().loadAsync(url(`moves/${m}.glb`)).then((g) => ({scene: g.scene, clip: g.animations.find((a) => /Rig$/.test(a.name)) ?? g.animations[0]}))), // rigged man with recorded motion (blender/export_moves.py); the other clip is the mocap source skeleton's
  ]);
  sky.mapping = THREE.EquirectangularReflectionMapping;
  return {sky, ground, burnt, bark, twig, twigN, stump, boulder, log, fern, people: {torch, turned, hips}, moves: Object.fromEntries(MOVES.map((m, i) => [m, mv[i]])) as Assets['moves']};
})());

/** A PBR material from a scanned set, tiled every `size` metres of world (the geometry's uv must be in metres). */
export const scanned = (s: Set, size: number, p: THREE.MeshStandardMaterialParameters = {}) => {
  const k = 1 / size, rep = (t: THREE.Texture) => { const c = t.clone(); c.repeat.set(k, k); c.needsUpdate = true; return c; };
  return new THREE.MeshStandardMaterial({map: rep(s.map), normalMap: rep(s.normal), aoMap: rep(s.arm), roughnessMap: rep(s.arm), metalnessMap: rep(s.arm), roughness: 1, metalness: 1, ...p});
};

/** One spruce-fir crown 26 m tall, in metres: whorls of drooping branches, each a run of real fir twig cards, shorter toward
 * the tip. `step` is the spacing of whorls and of cards along a branch: small for close shots, large for the aerial. */
export const crown = (seed: number, step = 0.7, card = 0.75) => {
  const r = rng(seed), cards: THREE.BufferGeometry[] = [], H = 26, base = 1.2;
  for (let y = base; y < H - 0.4; y += step * (0.8 + r() * 0.4)) {
    const k = (y - base) / (H - base), L = 3.4 * (1 - k) ** 1.05 + 0.35, n = Math.round(5 + r() * 2);
    for (let j = 0; j < n; j++) {
      const a = ((j + r() * 0.7) / n) * Math.PI * 2 + y * 2.3, droop = 0.18 + 0.3 * (1 - k) + r() * 0.15;
      for (let d = 0.15; d < L; d += step * 0.85) {
        const sz = card * (0.75 + 0.5 * r()) * (1 - 0.35 * (d / L)), g = new THREE.PlaneGeometry(sz, sz * 0.62);
        const big = r() < 0.5, [u0, v0, u1, v1] = big ? [0.3, 0.17, 0.66, 0.58] : [0.62, 0.17, 0.97, 0.56];
        const uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, u0 + uv.getY(q) * (u1 - u0), v0 + uv.getX(q) * (v1 - v0)); // the spray's stem at the trunk side
        g.translate(sz / 2, 0, 0); g.rotateX(Math.PI / 2 + (r() - 0.5) * 0.9); g.rotateZ(-droop - (d / L) * 0.25); g.translate(d * Math.cos(droop), y - d * Math.sin(droop) * 0.8, 0); g.rotateY(a + (r() - 0.5) * 0.3);
        cards.push(g);
      }
    }
  }
  for (let i = 0; i < 3; i++) { const t = new THREE.PlaneGeometry(0.5, 1.1); t.translate(0, H - 0.3, 0); t.rotateY(i); cards.push(t); }
  // the dense dark middle of the crown, so it reads as a mass and not a scatter of twigs
  const prof: THREE.Vector2[] = []; for (let i = 0; i <= 24; i++) { const y = base + 0.6 + (i / 24) * (H - base - 0.6), k = (y - base) / (H - base); prof.push(new THREE.Vector2(i === 24 ? 0 : (3.4 * (1 - k) ** 1.05 + 0.35) * 0.45 * Math.min(1, i / 3), y)); }
  const core = new THREE.LatheGeometry(prof, 14), p = core.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + 0.22 * Math.sin(y * 2.7 + Math.atan2(z, x) * 5) * Math.sin(y * 1.3); const j = 1 + 0.18 * (Math.sin(i * 12.9898) * 43758.5453 % 1); p.setX(i, x * w * j); p.setZ(i, z * w * j); }
  core.computeVertexNormals(); core.deleteAttribute('normal'); const flat = core.toNonIndexed(); flat.computeVertexNormals();
  return {cards: mergeGeometries(cards), core: flat};
};

/** The finish: lens warp, colour split, grade, vignette and grain, applied after tone mapping. */
export const finish = {
  uniforms: {tDiffuse: {value: null}, time: {value: 0}, barrel: {value: 0}, split: {value: 0.0015}, sat: {value: 0.9}, lift: {value: new THREE.Vector3(0.012, 0.016, 0.026)}, tint: {value: new THREE.Vector3(1, 1, 1)}, vig: {value: 0.55}, grain: {value: 0.035}, aspect: {value: 9 / 16}},
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float time,barrel,split,sat,vig,grain,aspect;uniform vec3 lift,tint;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 c=vUv-.5;vec2 s=c*vec2(1.,1./aspect);float r2=dot(s,s);
    vec2 uv=.5+c*(1.-barrel*r2)/(1.-barrel*.3);
    vec2 d=c*split*(1.+r2*4.);vec3 col=vec3(texture2D(tDiffuse,uv+d).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-d).b);
    if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)col=vec3(0.);
    float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,sat)*tint;col=lift+col*(1.-lift);
    col*=mix(1.,smoothstep(1.05,.2,length(s*vec2(1.,.62))),vig);
    float g=h(vUv*1000.+time)+h(vUv*733.-time*1.3)-1.;col+=g*grain*(.6+.8*(1.-l));
    gl_FragColor=vec4(col,1.);}`,
};

/** Flames on a card: rising noise, hot at the root, ragged at the tips. Additive, so bloom picks it up. */
export const flame = (seed: number) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: {time: {value: 0}, seed: {value: seed}, power: {value: 1}},
  vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float time,seed,power;varying vec2 q;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*n(p);p*=2.03;a*=.5;}return r;}
  void main(){vec2 p=q;float t=time*1.6+seed*13.;
    float w=fb(vec2(p.x*3.,p.y*2.2-t*2.)+seed);float x=abs(p.x-.5+(w-.5)*.35*p.y)*2.;
    float body=smoothstep(1.,.05,x+p.y*p.y*.9+ (w-.5)*.9*p.y);float base=smoothstep(0.,.12,p.y);
    float k=clamp(body*base,0.,1.);vec3 c=mix(vec3(.9,.18,.02),vec3(1.,.62,.18),k);c=mix(c,vec3(1.,.93,.75),pow(k,4.));
    gl_FragColor=vec4(c*k*power*.9,1.);}`,
});
