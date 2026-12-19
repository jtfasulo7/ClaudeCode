// VERIFIED_ARCHITECTURE: baffled shell-and-tube exchanger (single segmental baffles, removable heads)
// - Hot water: nozzle > head > tubes > head > nozzle. Cold water: shell nozzle > weave past baffles > shell nozzle.
// - Tubesheets close the shell at both ends and hold the tube ends; the heads bolt on outside them.
// - Baffles alternate top and bottom with a 25% cut; an odd count puts both shell nozzles on top.
// - Two-pass layout adds a partition plate in the left head, so that head carries both hot nozzles.
// - Modelled unit: 132 tubes, 19.05 mm OD on a 25.4 mm square pitch, 4.0 m long, 406 mm shell.
//   Drawn shorter and fatter with fewer tubes (see evidence limits). Baffle count and spacing are live.
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  baseMount,
  boxPlate,
  createClayMaterial,
  createStudioStage,
  cutawayCylinder,
} from "../../../../.claude/skills/visualize/src/studio/engine-a.ts";

const HALF = 3; // drawn half tube length
const R = 1; // drawn shell inner radius
const PITCH = 0.235;
const TUBE_R = 0.08;
const CUT = 0.5; // baffle edge at half the radius = 25% of the diameter
const CUT_Z = 0.2; // baffles are solid behind this plane and clear in front of it
const PORT_X = 2.72;
const HEAD_X = 3.46;
const OPEN = { startDeg: 68, openDeg: 128 };
const SPEED = 2; // drawn units per second for each m/s, shared by both streams

const CAMERA_PRESETS = {
  hero: { position: [-1.7, 2.7, 13], target: [0, 0.6, 0], zoom: 1 },
  head: { position: [-6.6, 2.3, 9.5], target: [-2.05, 0.02, 0], zoom: 1.7 },
  bundle: { position: [-2.3, 2.1, 11], target: [0, -0.1, 0], zoom: 1.6 },
  challenge: { position: [-2.5, 2.7, 13], target: [-0.8, 0.6, 0], zoom: 0.93 },
  profile: { position: [-0.9, 2.2, 13], target: [0, 0.6, 0], zoom: 1.02 },
};

const STOPS = [
  [25, 0x1d4ed8],
  [42, 0x4a90d9],
  [56, 0xbf8f5e],
  [70, 0xea7f35],
  [90, 0xdc2626],
].map(([t, hex]) => [t, new THREE.Color(hex)]);
function heat(t, out) {
  if (t <= STOPS[0][0]) return out.copy(STOPS[0][1]);
  for (let i = 1; i < STOPS.length; i++) {
    if (t <= STOPS[i][0]) {
      const [t0, c0] = STOPS[i - 1];
      return out.lerpColors(c0, STOPS[i][1], (t - t0) / (STOPS[i][0] - t0));
    }
  }
  return out.copy(STOPS[STOPS.length - 1][1]);
}

function sampleProfile(profile, key, x) {
  const f = Math.max(0, Math.min(1, (x + HALF) / (2 * HALF))) * (profile.length - 1);
  const i = Math.min(profile.length - 2, Math.floor(f));
  const a = profile[i][key];
  return a + (profile[i + 1][key] - a) * (f - i);
}

function clip(poly, inside, cross) {
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    if (inside(p)) out.push(p);
    if (inside(p) !== inside(q)) out.push(cross(p, q));
  });
  return out;
}
const atY = (y) => (p, q) => [p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]), y];
const atZ = (z) => (p, q) => [z, p[1] + ((z - p[0]) / (q[0] - p[0])) * (q[1] - p[1])];

// Points are [z, y]. hang = 1 hangs from the top of the shell, -1 stands on the bottom.
function bafflePolygon(hang, front) {
  const r = R * 0.985;
  let poly = Array.from({ length: 120 }, (_, i) => {
    const a = (i / 120) * Math.PI * 2;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  poly = clip(poly, (p) => p[1] * hang > -CUT, atY(-CUT * hang));
  return clip(poly, (p) => (front ? p[0] > CUT_Z : p[0] < CUT_Z), atZ(CUT_Z));
}
function baffleGeometry(hang, front) {
  const shape = new THREE.Shape(bafflePolygon(hang, front).map(([z, y]) => new THREE.Vector2(z, y)));
  if (front) {
    for (let z = PITCH * 1.5; z < R; z += PITCH) {
      for (let k = -4; k < 4; k++) {
        const y = (k + 0.5) * PITCH;
        if (Math.hypot(y, z) > 0.87 || y * hang < -CUT + TUBE_R + 0.02) continue;
        shape.holes.push(new THREE.Path().absarc(z, y, TUBE_R, 0, Math.PI * 2, true));
      }
    }
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false, curveSegments: 14 });
  geo.rotateY(-Math.PI / 2);
  geo.translate(0.0175, 0, 0);
  return geo;
}

// Closed thick dome cut open on the same planes as the shell.
function domeGeometry(sign) {
  const outer = [];
  const inner = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * (Math.PI / 2);
    outer.push([1.1 * Math.cos(a), 0.44 * Math.sin(a)]);
    inner.push([R * Math.cos(a), 0.34 * Math.sin(a)]);
  }
  const ring = [...outer, ...inner.reverse()];
  const pos = [];
  const idx = [];
  const n = ring.length;
  const segs = 60;
  const start = THREE.MathUtils.degToRad(OPEN.startDeg);
  const sweep = THREE.MathUtils.degToRad(360 - OPEN.openDeg);
  for (let s = 0; s <= segs; s++) {
    const t = start + (s / segs) * sweep;
    for (const [r, x] of ring) pos.push(sign * x, r * Math.sin(t), r * Math.cos(t));
  }
  for (let s = 0; s < segs; s++) {
    for (let i = 0; i < n; i++) {
      const a = s * n + i;
      const b = s * n + ((i + 1) % n);
      const tri = [a, b, a + n, b, b + n, a + n];
      idx.push(...(sign > 0 ? tri : tri.reverse()));
    }
  }
  const faces = THREE.ShapeUtils.triangulateShape(ring.map(([r, x]) => new THREE.Vector2(r, x)), []);
  for (const [a, b, c] of faces) {
    const e = segs * n;
    idx.push(...(sign > 0 ? [a, c, b, e + a, e + b, e + c] : [a, b, c, e + a, e + c, e + b]));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return toCreasedNormals(geo, 0.6);
}

function textLabel(height, align = 0.5, weight = 600) {
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const sprite = new THREE.Sprite(material);
  sprite.center.set(align, 0.5);
  sprite.renderOrder = 20;
  let last = "";
  return {
    sprite,
    set(text, color, halo) {
      const key = `${text}|${color}|${halo}`;
      if (key === last) return;
      last = key;
      const font = `${weight} 56px Inter, "Segoe UI", system-ui, sans-serif`;
      g.font = font;
      canvas.width = Math.ceil(g.measureText(text).width) + 24;
      canvas.height = 80;
      g.font = font;
      g.textBaseline = "middle";
      g.lineJoin = "round";
      g.lineWidth = 12;
      g.strokeStyle = halo;
      g.strokeText(text, 12, 42);
      g.fillStyle = color;
      g.fillText(text, 12, 42);
      texture.dispose();
      texture.needsUpdate = true;
    },
    fit(pxPerUnit) {
      const px = Math.max(10.5, Math.min(25, (height * pxPerUnit)));
      const h = px / pxPerUnit;
      sprite.scale.set((h * canvas.width) / 80, h, 1);
    },
  };
}

// Beads that travel a fixed path and take their colour from the modelled temperature there.
function beadStream(capacity, radius, lighten) {
  const geo = new THREE.SphereGeometry(radius, 10, 8);
  geo.scale(1, 2.6, 1);
  const material = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: true });
  const mesh = new THREE.InstancedMesh(geo, material, capacity);
  mesh.frustumCulled = false;
  mesh.setColorAt(0, new THREE.Color(1, 1, 1));
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const white = new THREE.Color(0xffffff);
  const N = 900;
  let paths = [];
  let travelled = 0;
  return {
    mesh,
    setPaths(defs, spacing) {
      let total = 0;
      paths = defs.map(({ points, temp }, p) => {
        const curve = new THREE.CatmullRomCurve3(points.map((v) => new THREE.Vector3(...v)), false, "centripetal");
        curve.arcLengthDivisions = 2000;
        const pts = curve.getSpacedPoints(N);
        const quats = pts.map((v, i) =>
          new THREE.Quaternion().setFromUnitVectors(
            up,
            new THREE.Vector3().subVectors(pts[Math.min(N, i + 1)], pts[Math.max(0, i - 1)]).normalize(),
          ),
        );
        const colors = pts.map((v, i) => heat(temp(v, i / N), new THREE.Color()).lerp(white, Math.abs(v.x) < HALF ? lighten : 0));
        const length = curve.getLength();
        const count = Math.min(Math.round(length / spacing), capacity - total);
        total += count;
        return { pts, quats, colors, length, count, shift: p * 0.37 };
      });
      mesh.count = total;
    },
    update(dt, speed, opacity) {
      travelled += dt * speed;
      material.opacity = opacity;
      let k = 0;
      for (const path of paths) {
        for (let i = 0; i < path.count; i++) {
          const s = (((i + path.shift) / path.count + travelled / path.length) % 1) * N;
          const j = Math.floor(s);
          dummy.position.copy(path.pts[j]);
          if (j < N) dummy.position.lerp(path.pts[j + 1], s - j);
          dummy.quaternion.copy(path.quats[j]);
          dummy.scale.setScalar(Math.max(0.01, Math.min(1, s / 18, (N - s) / 18)));
          dummy.updateMatrix();
          mesh.setMatrixAt(k, dummy.matrix);
          mesh.setColorAt(k, path.colors[j]);
          k++;
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    },
  };
}

function nozzle(x, up) {
  const group = new THREE.Group();
  const add = (r, h, y, tone) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 36), createClayMaterial(tone));
    mesh.position.set(x, up * y, 0);
    mesh.castShadow = true;
    group.add(mesh);
  };
  add(0.14, 0.36, 1.16, "clayLight");
  add(0.21, 0.07, 1.33, "clayMid");
  add(0.11, 0.012, 1.369, "graphite");
  return group;
}

export function mount(canvas, ctx = {}) {
  let theme = ctx.theme === "dark" ? "dark" : "light";
  const stage = createStudioStage(canvas, {
    theme,
    frustumSize: 7.3,
    cameraPresets: CAMERA_PRESETS,
    initialCamera: "hero",
    pixelRatioCap: 2,
  });
  const register = (id, object, opts) => stage.registerPart(id, object, opts);
  const floor = baseMount({ y: -1.58, radius: 4.6 });
  floor.userData.ringMaterial.visible = false;
  stage.root.add(floor);

  // Shell, saddles and shell nozzles
  const shell = new THREE.Group();
  shell.add(cutawayCylinder({ x0: -2.93, length: 5.86, rOuter: 1.08, rInner: R, ...OPEN, tone: "clayLight" }));
  for (const side of [-1, 1]) {
    shell.add(cutawayCylinder({ x0: side * 2.87 - 0.06, length: 0.12, rOuter: 1.28, rInner: 1.07, ...OPEN, tone: "clayMid" }));
    const saddle = boxPlate({ w: 0.26, h: 0.46, d: 1.1, tone: "clayMid" });
    saddle.position.set(side * 1.75, -1.3, -0.12);
    const foot = boxPlate({ w: 0.5, h: 0.06, d: 1.25, tone: "clayDark" });
    foot.position.set(side * 1.75, -1.55, -0.12);
    shell.add(saddle, foot, nozzle(side * PORT_X, 1));
  }
  register("shell", shell, { anchor: [1.5, 0.98, 0.35], accent: "cobalt" });

  // Tubesheets
  const sheets = new THREE.Group();
  for (const side of [-1, 1]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 0.12, 96), createClayMaterial("clayDark"));
    plate.rotation.z = Math.PI / 2;
    plate.position.x = side * 2.99;
    plate.castShadow = true;
    sheets.add(plate);
  }
  register("tubesheet", sheets, { anchor: [-2.95, -0.1, 1.27], accent: "gold" });

  // Heads (channels), with the hot nozzles each layout needs
  const heads = new THREE.Group();
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -3.78 : 3.05;
    heads.add(cutawayCylinder({ x0, length: 0.73, rOuter: 1.1, rInner: R, ...OPEN, tone: "clayLight" }));
    heads.add(cutawayCylinder({ x0: side < 0 ? -3.17 : 3.05, length: 0.12, rOuter: 1.28, rInner: 1.09, ...OPEN, tone: "clayMid" }));
    const dome = new THREE.Mesh(domeGeometry(side), createClayMaterial("clayLight", { side: THREE.DoubleSide }));
    dome.position.x = side * 3.78;
    dome.castShadow = true;
    heads.add(dome);
    // Studs only where the cutaway leaves a flange to hold them
    const studGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.42, 6);
    studGeo.rotateZ(Math.PI / 2);
    const studs = new THREE.InstancedMesh(studGeo, createClayMaterial("graphite"), 13);
    for (let i = 0; i < 13; i++) {
      const a = THREE.MathUtils.degToRad(OPEN.startDeg + 8 + i * 18);
      studs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(side * 2.99, 1.18 * Math.sin(a), 1.18 * Math.cos(a)));
    }
    heads.add(studs);
  }
  heads.add(nozzle(-HEAD_X, 1));
  const onePassOut = nozzle(HEAD_X, -1);
  const twoPassOut = nozzle(-HEAD_X, -1);
  heads.add(onePassOut, twoPassOut);
  register("heads", heads, { anchor: [-4.0, 0.45, 0.2], accent: "orange" });
  const partition = new THREE.Group();
  const plate = boxPlate({ w: 1.02, h: 0.05, d: 1.96, tone: "graphite" });
  plate.position.set(-3.56, 0, 0);
  partition.add(plate);
  register("partition", partition, { anchor: [-3.7, 0.03, 0.95], accent: "gold" });

  // Tubes. The front row is cut open so the hot stream inside is visible.
  const tubes = new THREE.Group();
  const tubeSets = [];
  const back = { top: [], bottom: [] };
  const frontYs = [];
  for (let k = -4; k < 4; k++) {
    const y = (k + 0.5) * PITCH;
    frontYs.push(y);
    for (let z = -PITCH / 2; z > -R; z -= PITCH) {
      if (Math.hypot(y, z) < 0.87) back[y > 0 ? "top" : "bottom"].push([y, z]);
    }
  }
  const FRONT_Z = PITCH / 2;
  const m4 = new THREE.Matrix4();
  const addTubes = (spots, half, open) => {
    const geo = open
      ? new THREE.CylinderGeometry(TUBE_R, TUBE_R, 6.16, 18, 48, true, Math.PI / 2, Math.PI)
      : new THREE.CylinderGeometry(TUBE_R, TUBE_R, 6.16, 16, 48, true);
    geo.rotateZ(-Math.PI / 2);
    geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3));
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.55,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    material.userData.lockColor = true;
    const mesh = new THREE.InstancedMesh(geo, material, spots.length);
    spots.forEach(([y, z], i) => mesh.setMatrixAt(i, m4.makeTranslation(0, y, z)));
    mesh.frustumCulled = false;
    mesh.castShadow = !open;
    mesh.receiveShadow = true;
    tubes.add(mesh);
    tubeSets.push({ geo, half });
  };
  addTubes(back.top, "top", false);
  addTubes(back.bottom, "bottom", false);
  addTubes(frontYs.filter((y) => y > 0).map((y) => [y, FRONT_Z]), "top", true);
  addTubes(frontYs.filter((y) => y < 0).map((y) => [y, FRONT_Z]), "bottom", true);

  // Scale patches that thicken with the fouling control
  const scaleSpots = [];
  const addScale = (y, z, t, lining) => {
    for (let i = 0; i < 12; i++) {
      const jitter = ((t * 7 + i * 13) % 11) / 11;
      scaleSpots.push([-2.75 + (i + jitter * 0.8) * 0.46, y, z, 0.7 + jitter * 0.6, lining]);
    }
  };
  frontYs.forEach((y, t) => addScale(y, FRONT_Z, t, true));
  [...back.top, ...back.bottom].forEach(([y, z], t) => addScale(y, z, t + 3, false));
  const scaleMat = new THREE.MeshStandardMaterial({ color: 0x7d6849, roughness: 0.95, side: THREE.DoubleSide });
  scaleMat.userData.lockColor = true;
  // Open toward the viewer like the front tubes, so the deposit shows in section on that row.
  const scaleGeo = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true, Math.PI * 0.46, Math.PI * 1.08);
  scaleGeo.rotateZ(-Math.PI / 2);
  const deposit = new THREE.InstancedMesh(scaleGeo, scaleMat, scaleSpots.length);
  deposit.frustumCulled = false;
  tubes.add(deposit);
  register("tubes", tubes, { anchor: [-1.1, 0.6, 0.12], accent: "ember" });

  // Baffles: solid behind the cut plane, clear in front of it
  const baffles = new THREE.Group();
  const clear = new THREE.MeshStandardMaterial({
    color: 0x9b9991,
    roughness: 0.4,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  clear.userData.isGlass = true;
  clear.userData.baseOpacity = 0.34;
  clear.userData.baseTransparent = true;
  const baffleSets = [1, -1].map((hang) => {
    const solid = new THREE.InstancedMesh(baffleGeometry(hang, false), createClayMaterial("clayDark"), 9);
    const glass = new THREE.InstancedMesh(baffleGeometry(hang, true), clear, 9);
    for (const mesh of [solid, glass]) mesh.frustumCulled = false;
    glass.renderOrder = 2;
    baffles.add(solid, glass);
    return { hang, solid, glass };
  });
  const rimMat = new THREE.LineBasicMaterial({ color: 0x4b4e54, transparent: true, opacity: 0.5 });
  const rims = new THREE.LineSegments(new THREE.BufferGeometry(), rimMat);
  rims.frustumCulled = false;
  baffles.add(rims);
  register("baffles", baffles, { anchor: [3 / 7, 0.46, 0.75], accent: "gold" });

  // Flow beads and a faint guide line for the weaving shell stream
  const hotFlow = new THREE.Group();
  const hotBeads = beadStream(460, 0.023, 0.66);
  hotFlow.add(hotBeads.mesh);
  register("hotflow", hotFlow, { anchor: [-1.18, 0.3525, 0.12], accent: "ember" });
  const coldFlow = new THREE.Group();
  const coldBeads = beadStream(520, 0.029, 0);
  coldFlow.add(coldBeads.mesh);
  const guideMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false });
  const guide = new THREE.Mesh(new THREE.BufferGeometry(), guideMat);
  guide.frustumCulled = false;
  guide.renderOrder = 3;
  coldFlow.add(guide);
  register("coldflow", coldFlow, { anchor: [1.07, -0.05, 0.5], accent: "cobalt" });

  // Text is drawn in its own pass so the ambient-occlusion pass cannot shade it
  const overlay = new THREE.Scene();

  // Temperature plot, aligned with the tubes underneath it
  const plot = new THREE.Group();
  const plotY = (t) => 1.98 + ((t - 20) / 75) * 1.38;
  const axisMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.45 });
  const axisPts = [];
  for (const t of [30, 50, 70, 90]) axisPts.push(-HALF, plotY(t), 0, HALF, plotY(t), 0);
  axisPts.push(-HALF, plotY(20), 0, -HALF, plotY(95), 0, HALF, plotY(20), 0, HALF, plotY(95), 0);
  const axisGeo = new THREE.BufferGeometry();
  axisGeo.setAttribute("position", new THREE.Float32BufferAttribute(axisPts, 3));
  plot.add(new THREE.LineSegments(axisGeo, axisMat));
  const gapMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 });
  const gaps = new THREE.LineSegments(new THREE.BufferGeometry(), gapMat);
  gaps.frustumCulled = false;
  plot.add(gaps);
  const curveMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true });
  const curves = ["hot", "hot2", "cold"].map((key) => {
    const line = new THREE.Mesh(new THREE.BufferGeometry(), curveMat);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 20), new THREE.MeshBasicMaterial({ transparent: true }));
    line.frustumCulled = false;
    plot.add(line, arrow);
    return { key, line, arrow };
  });
  const plotText = [];
  const addPlotText = (text, x, y, h, align, weight) => {
    const label = textLabel(h, align, weight);
    label.sprite.position.set(x, y, 0.05);
    overlay.add(label.sprite);
    plotText.push({ label, text });
  };
  for (const t of [30, 50, 70, 90]) addPlotText(`${t} °C`, -HALF - 0.08, plotY(t), 0.18, 1, 500);
  addPlotText("Water temperature along the tubes", 0, plotY(95) + 0.16, 0.22, 0.5, 600);
  register("plot", plot, { anchor: [-2.45, plotY(57), 0], accent: "teal" });

  // Live stream temperatures beside the nozzles
  const [tagHotIn, tagHotOut, tagColdIn, tagColdOut, endHot, endCold] = Array.from({ length: 6 }, () => {
    const label = textLabel(0.23, 0.5, 650);
    overlay.add(label.sprite);
    return label;
  });

  const color = new THREE.Color();
  let lastKey = "";
  let narrow = false;
  let coldDir = -1;

  function paint(geo, temp) {
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) heat(temp(v.fromBufferAttribute(pos, i)), color).toArray(colors, i * 3);
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }

  function rebuildTubes(sim) {
    const two = sim.tubePasses === 2;
    for (const { geo, half } of tubeSets) {
      const key = two && half === "bottom" ? "hot2" : "hot";
      paint(geo, (v) => sampleProfile(sim.profile, key, v.x));
    }
    deposit.visible = sim.fouling > 0;
    scaleSpots.forEach(([x, y, z, w, lining], i) => {
      const thick = lining ? TUBE_R - 0.004 - 0.005 * sim.fouling : TUBE_R + 0.005 + 0.003 * sim.fouling;
      const len = (0.08 + 0.05 * sim.fouling) * w;
      deposit.setMatrixAt(i, m4.makeScale(len, thick, thick).setPosition(x, y, z));
    });
    deposit.instanceMatrix.needsUpdate = true;
  }

  function rebuildBaffles(count) {
    const gap = (2 * HALF) / (count + 1);
    const rimPts = [];
    for (const { hang, solid, glass } of baffleSets) {
      let n = 0;
      const outline = bafflePolygon(hang, true);
      for (let i = 1; i <= count; i++) {
        // Odd baffles hang from the top, so water entering at the top first turns at the bottom.
        if ((i % 2 === 1 ? 1 : -1) !== hang) continue;
        const x = -HALF + i * gap;
        m4.makeTranslation(x, 0, 0);
        solid.setMatrixAt(n, m4);
        glass.setMatrixAt(n, m4);
        outline.forEach((p, j) => {
          const q = outline[(j + 1) % outline.length];
          rimPts.push(x, p[1], p[0], x, q[1], q[0]);
        });
        n++;
      }
      solid.count = n;
      glass.count = n;
      solid.instanceMatrix.needsUpdate = true;
      glass.instanceMatrix.needsUpdate = true;
    }
    rims.geometry.dispose();
    rims.geometry = new THREE.BufferGeometry();
    rims.geometry.setAttribute("position", new THREE.Float32BufferAttribute(rimPts, 3));
  }

  function rebuildShellStream(sim) {
    const gap = (2 * HALF) / (sim.baffles + 1);
    const coldAt = (v) => sampleProfile(sim.profile, "cold", v.x);
    const inX = -coldDir * PORT_X;
    const paths = [0.34, 0.5, 0.64].map((z) => {
      const turn = CUT + (Math.sqrt(0.96 - z * z) - CUT) * 0.55;
      const points = [[inX, 1.8, 0], [inX, 1.35, 0], [inX, 1, 0], [inX, 0.84, z * 0.6]];
      for (let c = 0; c <= sim.baffles; c++) {
        const x = -coldDir * (HALF - (c + 0.5) * gap);
        const dir = c % 2 === 0 ? -1 : 1;
        points.push([x, -dir * 0.28, z], [x, dir * 0.28, z]);
        if (c < sim.baffles) points.push([x + (coldDir * gap) / 2, dir * turn, z]);
      }
      points.push([-inX, 0.84, z * 0.6], [-inX, 1, 0], [-inX, 1.35, 0], [-inX, 1.8, 0]);
      return { points, temp: coldAt };
    });
    coldBeads.setPaths(paths, 0.23);
    const curve = new THREE.CatmullRomCurve3(paths[1].points.map((v) => new THREE.Vector3(...v)), false, "centripetal");
    curve.arcLengthDivisions = 1500;
    guide.geometry.dispose();
    guide.geometry = new THREE.TubeGeometry(curve, 520, 0.022, 6);
    paint(guide.geometry, coldAt);
  }

  function rebuildTubeStream(sim) {
    const { profile } = sim;
    const z = FRONT_Z;
    const enter = [[-HEAD_X, 1.8, 0], [-HEAD_X, 1.35, 0], [-HEAD_X, 1, 0.05]];
    const leave = (x) => [[x, -1, 0.05], [x, -1.35, 0], [x, -1.75, 0]];
    const paths =
      sim.tubePasses === 2
        ? frontYs.filter((y) => y > 0).map((y) => ({
            points: [
              ...enter, [-3.4, y + 0.04, z], [-3.05, y, z], [0, y, z], [3.05, y, z], [3.42, y, z], [3.5 + y * 0.45, 0, z],
              [3.42, -y, z], [3.05, -y, z], [0, -y, z], [-3.05, -y, z], [-3.4, -y - 0.04, z], ...leave(-HEAD_X),
            ],
            temp: (v, s) => sampleProfile(profile, s < 0.5 ? "hot" : "hot2", v.x),
          }))
        : frontYs.map((y) => ({
            points: [...enter, [-3.4, y, z], [-3.05, y, z], [0, y, z], [3.05, y, z], [3.4, y, z], ...leave(HEAD_X)],
            temp: (v) => sampleProfile(profile, "hot", v.x),
          }));
    hotBeads.setPaths(paths, 0.27);
  }

  function rebuildPlot(sim) {
    const { profile } = sim;
    const two = sim.tubePasses === 2;
    for (const { key, line, arrow } of curves) {
      const show = key !== "hot2" || two;
      line.visible = show;
      arrow.visible = show;
      if (!show) continue;
      const pts = profile.map((p) => new THREE.Vector3(-HALF + 2 * HALF * p.x, plotY(p[key]), 0.02));
      line.geometry.dispose();
      line.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.03, 8);
      paint(line.geometry, (v) => sampleProfile(profile, key, v.x));
      const x = key === "hot" ? -0.6 : key === "hot2" ? 0.6 : 0;
      const t = sampleProfile(profile, key, x);
      const dir = key === "hot" ? 1 : key === "hot2" ? -1 : coldDir;
      const slope = (plotY(sampleProfile(profile, key, x + 0.1)) - plotY(t)) / 0.1;
      arrow.position.set(x, plotY(t), 0.05);
      arrow.rotation.z = Math.atan2(slope * dir, dir) - Math.PI / 2;
      heat(t, arrow.material.color);
    }
    const gapPts = [];
    const gapCols = [];
    for (let i = 0; i <= 24; i++) {
      const x = -HALF + (i / 24) * 2 * HALF;
      const hot = sampleProfile(profile, two && i % 2 ? "hot2" : "hot", x);
      const cold = sampleProfile(profile, "cold", x);
      gapPts.push(x, plotY(hot), 0, x, plotY(cold), 0);
      gapCols.push(...heat(hot, color).toArray(), ...heat(cold, color).toArray());
    }
    gaps.geometry.dispose();
    gaps.geometry = new THREE.BufferGeometry();
    gaps.geometry.setAttribute("position", new THREE.Float32BufferAttribute(gapPts, 3));
    gaps.geometry.setAttribute("color", new THREE.Float32BufferAttribute(gapCols, 3));
  }

  function writeLabels(sim) {
    const dark = theme === "dark";
    const ink = dark ? "#f1f0ea" : "#2d3036";
    const halo = dark ? "rgba(17,19,23,0.9)" : "rgba(246,245,240,0.92)";
    const hotInk = dark ? "#ff8f7a" : "#b91c1c";
    const coldInk = dark ? "#8fb8ff" : "#1d4ed8";
    axisMat.color.set(dark ? 0xd6d4cc : 0x4b4e54);
    rimMat.color.set(dark ? 0xd6d4cc : 0x4b4e54);
    for (const { label, text } of plotText) label.set(text, ink, halo);
    const place = (label, text, tint, x, y, align) => {
      label.set(text, tint, halo);
      label.sprite.center.x = align;
      label.sprite.position.set(x, y, 0.3);
    };
    const outSide = sim.tubePasses === 2 ? -1 : 1;
    const name = (text) => (narrow ? "" : text);
    const inSide = -coldDir;
    place(tagHotIn, name("Hot in ") + "90 °C", hotInk, -HEAD_X - 0.3, 1.4, 1);
    place(tagHotOut, name("Hot out ") + `${sim.hotOut.toFixed(1)} °C`, hotInk, outSide * (HEAD_X + (narrow ? -0.35 : 0.3)), -1.36, (outSide < 0) !== narrow ? 1 : 0);
    const end = sim.profile.at(-1);
    const right = (t) => (narrow ? "" : `${t.toFixed(1)} °C`);
    place(endHot, right(end.hot), hotInk, HALF + 0.1, plotY(end.hot), 0);
    place(endCold, right(end.cold), coldInk, HALF + 0.1, plotY(end.cold), 0);
    endHot.sprite.position.z = endCold.sprite.position.z = 0.02;
    place(tagColdIn, name("Cold in ") + "25 °C", coldInk, inSide * (PORT_X - 0.3), 1.4, inSide > 0 ? 1 : 0);
    place(tagColdOut, name("Cold out ") + `${sim.coldOut.toFixed(1)} °C`, coldInk, -inSide * (PORT_X - 0.3), 1.4, inSide > 0 ? 0 : 1);
  }

  function rebuild(sim) {
    const two = sim.tubePasses === 2;
    coldDir = sim.variant === "parallel" ? 1 : -1;
    onePassOut.visible = !two;
    twoPassOut.visible = two;
    partition.userData.hiddenBySim = !two;
    rebuildTubes(sim);
    rebuildBaffles(sim.baffles);
    rebuildShellStream(sim);
    rebuildTubeStream(sim);
    rebuildPlot(sim);
    writeLabels(sim);
  }

  const alpha = (part) => (part.userData.revealAlpha ?? 1) * (part.userData.focusOpacityScale ?? 1);

  return {
    engineKind: "A",
    getRegisteredIds: () => stage.getRegisteredIds(),
    getCameraPresets: () => stage.getCameraPresets(),
    setFocus: (ids, accents) => stage.setFocus(ids ?? null, accents || undefined),
    setReveal: (ids) => stage.setReveal(ids ?? null),
    setCamera: (preset, zoom) => stage.goToCamera(preset || "hero", zoom),
    resetCamera: () => stage.resetCamera(),
    setTheme(next) {
      theme = next === "dark" ? "dark" : "light";
      stage.setTheme(theme);
      lastKey = "";
    },
    resize: () => stage.resize(),
    getCalloutPos: (id) => stage.projectAnchor(id),
    update(dt, sim) {
      const safeDt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0.016;
      const { clientWidth, clientHeight } = canvas;
      narrow = clientWidth < 700;
      if (sim?.profile) {
        const key = [sim.variant, sim.hotFlow, sim.coldFlow, sim.baffles, sim.fouling, theme, narrow].join("|");
        if (key !== lastKey) {
          lastKey = key;
          rebuild(sim);
        }
        hotBeads.update(safeDt, sim.tubeVel * SPEED, alpha(hotFlow));
        coldBeads.update(safeDt, sim.shellVel * SPEED, alpha(coldFlow));
      }
      guideMat.opacity = 0.4 * alpha(coldFlow);
      rimMat.opacity = 0.5 * alpha(baffles);
      const plotAlpha = alpha(plot);
      axisMat.opacity = 0.45 * plotAlpha;
      gapMat.opacity = 0.9 * plotAlpha;
      curveMat.opacity = plotAlpha;
      for (const { arrow } of curves) arrow.material.opacity = plotAlpha;
      for (const { label } of plotText) label.sprite.material.opacity = plotAlpha;
      const { camera } = stage;
      const pxPerUnit = (clientHeight * camera.zoom) / (camera.top - camera.bottom);
      for (const label of [...plotText.map((t) => t.label), tagHotIn, tagHotOut, tagColdIn, tagColdOut, endHot, endCold]) label.fit(pxPerUnit);
      endHot.sprite.material.opacity = endCold.sprite.material.opacity = plotAlpha;
      stage.render(safeDt);
      if (canvas.__studioSkipDraw === true) return;
      const { renderer } = stage;
      const { autoClear } = renderer;
      renderer.autoClear = false;
      renderer.setRenderTarget(null);
      renderer.render(overlay, stage.camera);
      renderer.autoClear = autoClear;
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
