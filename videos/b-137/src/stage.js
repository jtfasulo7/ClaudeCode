// Renderer, materials, lights and the multi-exposure camera shared by every shot.
import * as THREE from 'three'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { cv, tex, fibre, grain } from './paper.js'
import { vnoise } from './sdf.js'

export const v3 = (a) => new THREE.Vector3(...a)

export function makeStage({ W, H, samples, cam, density }) {
  const R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
  R.setSize(W, H); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping
  R.getContext().getExtension('EXT_float_blend')
  document.body.appendChild(R.domElement)
  const S = new THREE.Scene(), lights = []
  S.background = new THREE.Color(0.016, 0.024, 0.033)
  S.fog = new THREE.FogExp2(new THREE.Color(0.030, 0.044, 0.057), density)
  const C = new THREE.PerspectiveCamera(cam.fov, W / H, 0.5, 160)

  const bump = fibre()
  const add = (g, m, x = 0, y = 0, z = 0, o = S) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; o.add(k); return k }
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c)
  const P = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.94, bumpMap: bump, bumpScale: 0.8, side: THREE.DoubleSide, ...o })
  const T = (w, h, f) => { const [c, x] = cv(w, h); f(x, w, h); grain(x, w, h); return tex(c) }
  const printed = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.94, bumpMap: bump, bumpScale: 0.8, ...o })


  // F = wrinkle scale, B = wrinkle depth
  const makeSkin = (F, B) => {
  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.46, clearcoat: 0.85, clearcoatRoughness: 0.17, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.5, 0.16, 0.1) })
  skin.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vO;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float sk(vec3 p){p*=${F};float w=n3(p*5.);float a=abs(n3(p*15.+w*2.)-.5),b=abs(n3(p*31.+w*3.)-.5);return smoothstep(0.,.16,a)*.7+smoothstep(0.,.2,b)*.42+n3(p*75.)*.16;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float e=.006;float a=sk(vO);vec3 g=vec3(sk(vO+vec3(e,0,0))-a,sk(vO+vec3(0,e,0))-a,sk(vO+vec3(0,0,e))-a)/e;vec3 gv=(viewMatrix*vec4(g,0.)).xyz;normal=normalize(normal-${B}*(gv-dot(gv,normal)*normal));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb*=mix(.8,1.04,clamp(sk(vO),0.,1.));`)
  }
  skin.customProgramCacheKey = () => F + B
  return skin
  }
  const skin = makeSkin('1.', '.0055'), headSkin = makeSkin('2.2', '.0021')
  headSkin.roughness = 0.58; headSkin.clearcoat = 0.42; headSkin.clearcoatRoughness = 0.3
  const spot = (c, i, p, t, a, jitter, pen = 0.6, decay = 1.6) => {
    const l = new THREE.SpotLight(c, i, 90, a, pen, decay)
    l.position.set(...p); l.target.position.set(...t); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.025; l.shadow.camera.near = 0.3
    l.userData = { p: v3(p), j: jitter }; S.add(l, l.target); lights.push(l); return l
  }

  // wet skin needs something to reflect
  const es = new THREE.Scene(); es.background = new THREE.Color(0.01, 0.014, 0.02)
  for (const [c, i, p, s] of [['#ffd39a', 9, [1, -5, 3], [5, 2]], ['#86b8e0', 5, [-5, 6, -4], [6, 1.2]], ['#c8ffe8', 4, [0, -2, -6], [7, 1.4]], ['#ff3018', 3, [-4, -3, 5], [2, 1]]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); es.add(m)
  }
  S.environment = new THREE.PMREMGenerator(R).fromScene(es, 0.02).texture; S.environmentIntensity = 0.34
  for (const k of [skin, headSkin]) { k.envMap = S.environment; k.envMapIntensity = 1.25 }


  // ragged wisps, not smooth blobs
  const fts = [1, 2, 3, 4].map((q) => {
    const [fc, fx] = cv(256, 160), d = fx.createImageData(256, 160)
    for (let y = 0; y < 160; y++) for (let x = 0; x < 256; x++) {
      const n = vnoise(x / 46 + q * 9, y / 22, q) * 0.55 + vnoise(x / 20, y / 10 + q * 5, q) * 0.3 + vnoise(x / 9, y / 5, q) * 0.15
      const r = Math.hypot((x - 128) / 128, (y - 80) / 80), e = Math.max(0, 1 - r * r)
      d.data.set([255, 255, 255, 255 * e * e * Math.min(1, Math.max(0, (n - 0.3) * 2.6))], (y * 256 + x) * 4)
    }
    fx.putImageData(d, 0, 0)
    return tex(fc)
  })
  let fi = 0
  const fog = (x, y, z, s, color, opacity) => { const k = new THREE.Sprite(new THREE.SpriteMaterial({ map: fts[fi++ % 4], color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); k.position.set(x, y, z); k.scale.set(s, s * 0.62, 1); S.add(k) }

  const finish = async () => {
  const eye = v3(cam.eye), at = v3(cam.at), focus = v3(cam.focus)
  // ---- many jittered exposures = real lens blur, soft shadows, clean edges
  const opt = { type: THREE.FloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }
  const one = new THREE.WebGLRenderTarget(W, H, { ...opt, type: THREE.HalfFloatType }), acc = new THREE.WebGLRenderTarget(W, H, opt), keep = new THREE.WebGLRenderTarget(W, H, opt)
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad)
  const pass = (fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial({ uniforms, fragmentShader, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', depthTest: false, depthWrite: false, ...o })
  const sum = pass('uniform sampler2D t;uniform float k;varying vec2 u;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(14.))*k,1.);}', { t: { value: one.texture }, k: { value: 1 / samples } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })
  R.setClearColor(0, 1); R.setRenderTarget(acc); R.clear()
  const fwd = at.clone().sub(eye).normalize(), right = fwd.clone().cross(v3([0, 1, 0])).normalize(), up = right.clone().cross(fwd), fd = focus.clone().sub(eye).dot(fwd), ap = cam.aperture ?? 0.21
  const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }
  for (let i = 0; i < samples; i++) {
    const r = Math.sqrt(hal(i + 1, 2)) * ap, a = hal(i + 1, 3) * 6.2832, ox = r * Math.cos(a), oy = r * Math.sin(a), hh = Math.tan(C.fov * Math.PI / 360)
    C.position.copy(eye).addScaledVector(right, ox).addScaledVector(up, oy); C.up.copy(up); C.lookAt(C.position.clone().add(fwd)); C.updateProjectionMatrix()
    // off-axis shift keeps the focus plane still
    C.projectionMatrix.elements[8] += -ox / (fd * hh * W / H) + (hal(i + 1, 5) - 0.5) * 2 / W
    C.projectionMatrix.elements[9] += -oy / (fd * hh) + (hal(i + 1, 7) - 0.5) * 2 / H
    C.projectionMatrixInverse.copy(C.projectionMatrix).invert()
    lights.forEach((l, q) => l.position.copy(l.userData.p).add(v3([2, 3, 5].map((b) => (hal(i + 1 + q * 7, b) - 0.5) * 2 * l.userData.j))))
    R.autoClear = true; R.setRenderTarget(one); R.render(S, C)
    R.autoClear = false; quad.material = sum; R.setRenderTarget(acc); R.render(qs, qc)
    if (i % 8 === 7) await new Promise(requestAnimationFrame)
  }
  quad.material = pass('uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);}', { t: { value: acc.texture } })
  R.setRenderTarget(keep); R.render(qs, qc)
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.28, 0.7, 0.9); bloom.renderToScreen = false; bloom.render(R, null, keep, 0, false)
  quad.material = pass(`uniform sampler2D t;uniform float ex;varying vec2 u;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=texture2D(t,u).rgb*ex;vec2 q=u-vec2(.5,.47);
c*=mix(1.,.28,smoothstep(.22,.72,length(q*vec2(.92,1.))));
c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.1);c=mix(c,c*vec3(.86,1.,1.1),1.-smoothstep(0.,.35,l));
c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(h(u*997.)-.5)*.028;gl_FragColor=vec4(c,1.);}`, { t: { value: keep.texture }, ex: { value: cam.exposure ?? 0.85 } })
  R.setRenderTarget(null); R.render(qs, qc)
  }
  return { S, add, box, P, T, printed, bump, skin, headSkin, spot, fog, finish }
}
