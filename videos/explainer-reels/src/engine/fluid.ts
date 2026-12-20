import * as THREE from 'three';
import {ripple} from './surfaces';

/** Shared clock for every water shader. Stage sets it. */
export const U = {t: {value: 0}};
const NOISE = `
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.5+vn(p*2.1)*.27+vn(p*4.3)*.15+vn(p*8.7)*.08;}`;

/** Moving water, lit and glinting. Follows the length of whatever it is put on; negative speed reverses it. */
export const flowing = (color = '#1b86d6', speed = 2.5, stretch = 1.4, opacity = 1) => new THREE.ShaderMaterial({
  uniforms: {t: U.t, c: {value: new THREE.Color(color)}, s: {value: speed}, k: {value: stretch}, o: {value: opacity}}, transparent: opacity < 1, depthWrite: opacity >= 1, side: opacity < 1 ? THREE.DoubleSide : THREE.FrontSide,
  vertexShader: 'varying vec2 q;varying vec3 n,e;void main(){q=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=-normalize(p.xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader: `uniform float t,s,k,o;uniform vec3 c;varying vec2 q;varying vec3 n,e;${NOISE}
  float web(vec3 p){float a=vn(p),b=vn(p*1.9+7.);return pow(1.-abs(2.*a-1.),7.)*.6+pow(1.-abs(2.*b-1.),9.)*.5;}
  void main(){vec3 N=normalize(n);float y=abs(q.y-.5)*9.,x=q.x*k-t*s*k;float a=vn(vec3(x*1.1,y*1.5,t*.5)),b=vn(vec3(x*1.1+40.,y*1.5,t*.5)),w=web(vec3(x*.8+a*.5,y*1.1+b*.6,t*.45));
  vec3 M=normalize(N+vec3(a-.5,b-.5,0.)*1.1),L=normalize(vec3(-.4,.7,.6));float nv=max(dot(N,e),0.),d=max(dot(M,L),0.),f=pow(1.-max(dot(M,e),0.),3.),sp=pow(max(dot(reflect(-L,M),e),0.),70.);
  vec3 C=c*(.16+.5*d)*mix(1.15,.6,nv)+c*w*(.55+.6*d)+vec3(.6,.82,.95)*(f*.35+sp*1.1);gl_FragColor=vec4(C,clamp(mix(o,1.,(f+sp)*.6),0.,1.));}`,
});

const wave = (x: number, z: number, t: number) => 0.5 * Math.sin(1.1 * x + 0.4 * z - 1.3 * t) + 0.3 * Math.sin(-0.7 * x + 1.6 * z - 1.9 * t + 1) + 0.15 * Math.sin(2.7 * x + 2.1 * z - 2.8 * t + 2) + 0.07 * Math.sin(4.9 * x - 3.3 * z - 4.1 * t);

/** A body of water with a cut front face: a moving surface on top, and haze that thickens with depth. */
export class Pool {
  group = new THREE.Group();
  turb = {value: 1};
  private skin: THREE.Mesh; private slabs: THREE.Mesh[] = []; private nm: THREE.Texture;
  constructor(public w: number, public d: number, public top: number, public bottom: number, public amp: number, clear = '#1d6f8c', mud = '#6b4f2c', skin = '#16333a') {
    const nx = Math.min(150, Math.round(w * 7)), nz = Math.min(70, Math.round(d * 6));
    this.nm = ripple().clone(); this.nm.repeat.set(w / 3, d / 3); this.nm.needsUpdate = true;
    this.skin = new THREE.Mesh(new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2).translate(w / 2, 0, -d / 2), new THREE.MeshPhysicalMaterial({color: skin, roughness: 0.2, transparent: true, opacity: 0.8, normalMap: this.nm, normalScale: new THREE.Vector2(0.2, 0.2), envMapIntensity: 0.4, specularIntensity: 0.6, side: THREE.DoubleSide}));
    this.skin.receiveShadow = true; this.skin.renderOrder = 5; this.group.add(this.skin);
    const K = 7;
    for (let i = 0; i < K; i++) {
      const m = new THREE.ShaderMaterial({
        uniforms: {t: U.t, turb: this.turb, A: {value: new THREE.Color(clear)}, B: {value: new THREE.Color(mud)}, top: {value: top}, h: {value: top - bottom}, f: {value: i === 0 ? 1.5 : 1}}, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec3 P;void main(){vec4 p=modelMatrix*vec4(position,1.);P=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: `uniform float t,turb,top,h,f;uniform vec3 A,B;varying vec3 P;${NOISE}
        void main(){float n=fb(vec3(P.x*.45-t*.25,P.y*.5,P.z*.7+t*.08)),y=clamp((top-P.y)/h,0.,1.),s=smoothstep(.5,.85,vn(vec3((P.x+P.y*.4)*.9+P.z,t*.25,P.z)))*(1.-y);
        vec3 c=mix(A,B,turb)*(1.15-.8*y)+vec3(.75,.8,.65)*s*.13;gl_FragColor=vec4(c,f*mix(.085,.27,turb)*(.45+1.1*n)+s*.03);}`,
      });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, top - bottom, nx, 1).translate(w / 2, (top + bottom) / 2, -0.01 - (i / K) * d), m);
      p.renderOrder = 4 - i * 0.1; this.slabs.push(p); this.group.add(p);
    }
  }
  height(x: number, z: number, t: number) { return this.top + this.amp * wave(x, z, t); }
  update(t: number) {
    const a = this.skin.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) a.setY(i, this.height(a.getX(i), a.getZ(i), t));
    a.needsUpdate = true; this.skin.geometry.computeVertexNormals();
    this.nm.offset.set(-t * 0.06, t * 0.035);
    for (const s of this.slabs) { const p = s.geometry.attributes.position as THREE.BufferAttribute, n = p.count / 2; for (let i = 0; i < n; i++) p.setY(i, this.height(p.getX(i), p.getZ(i), t)); p.needsUpdate = true; }
  }
}
