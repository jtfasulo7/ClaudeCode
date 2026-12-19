// Single source of truth for the shell-and-tube heat exchanger lesson.
// Embedded verbatim into the HTML by build.mjs and imported by model.test.mjs.
//
// Steady state, constant properties, water to water, no heat lost to the surroundings.
// Film coefficients and pressure drops: Kern-method set printed in Nyong & Odu (2025), eqs 11-25.
// Outlet temperatures: effectiveness-NTU relations for counterflow, parallel flow and one shell
// pass with two tube passes. Axial temperatures: the matching energy balances, integrated (RK4).

export const GEOMETRY = {
  tubes: 132, // tubes in the bundle
  tubeOd: 0.01905, // m (3/4 in)
  tubeId: 0.01483, // m
  pitch: 0.0254, // m, square layout
  length: 4.0, // m
  shellId: 0.4064, // m (16 in)
  wallK: 50, // W/m K, carbon steel
};
export const HOT = { inlet: 90, cp: 4190, rho: 978, mu: 4.04e-4, k: 0.663 };
export const COLD = { inlet: 25, cp: 4178, rho: 994, mu: 7.2e-4, k: 0.623 };

export const VARIANTS = {
  counter: { label: "Counterflow", tubePasses: 1 },
  parallel: { label: "Parallel flow", tubePasses: 1 },
  twopass: { label: "Two tube passes", tubePasses: 2 },
};
export const BASE_VARIANT = "counter";
export const BAFFLE_CHOICES = [9, 11, 13, 15, 17];
const DEFAULTS = { hotFlow: 10, coldFlow: 10, baffles: 13, fouling: 0 };
const PROFILE_STEPS = 48;

function clamp(value, lo, hi, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, n));
}
const round = (v, d) => Number(v.toFixed(d));

function effectiveness(variant, ntu, cr) {
  if (variant === "parallel") return (1 - Math.exp(-ntu * (1 + cr))) / (1 + cr);
  if (variant === "twopass") {
    const s = Math.sqrt(1 + cr * cr);
    const e = Math.exp(-ntu * s);
    return 2 / (1 + cr + (s * (1 + e)) / (1 - e));
  }
  if (Math.abs(1 - cr) < 1e-6) return ntu / (1 + ntu);
  const e = Math.exp(-ntu * (1 - cr));
  return (1 - e) / (1 - cr * e);
}

function logMean(a, b) {
  return Math.abs(a - b) < 1e-6 ? (a + b) / 2 : (a - b) / Math.log(a / b);
}

// x runs 0..1 from the hot-inlet end. hot2 is the return pass (two-pass layout only).
function temperatureProfile(variant, ua, ch, cc, hotOut, coldOut) {
  const passes = variant === "twopass" ? 2 : 1;
  const kh = ua / passes / ch;
  const kc = ua / passes / cc;
  const coldSign = variant === "parallel" ? 1 : -1;
  const slope = ([a, b, c]) => [
    -kh * (a - c),
    passes === 2 ? kh * (b - c) : 0,
    coldSign * kc * (a - c + (passes === 2 ? b - c : 0)),
  ];
  let y = [HOT.inlet, hotOut, variant === "parallel" ? COLD.inlet : coldOut];
  const h = 1 / PROFILE_STEPS;
  const rows = [];
  const push = (i) =>
    rows.push({ x: round(i * h, 4), hot: round(y[0], 3), hot2: passes === 2 ? round(y[1], 3) : null, cold: round(y[2], 3) });
  push(0);
  for (let i = 1; i <= PROFILE_STEPS; i++) {
    const step = (k, f) => y.map((v, j) => v + k[j] * f);
    const k1 = slope(y);
    const k2 = slope(step(k1, h / 2));
    const k3 = slope(step(k2, h / 2));
    const k4 = slope(step(k3, h));
    y = y.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
    push(i);
  }
  return rows;
}

/**
 * @param {{ hotFlow?: number, coldFlow?: number, baffles?: number, fouling?: number }} [params]
 *   flows in kg/s, fouling resistance in 1e-4 m2K/W referred to the tube outside area
 * @param {string} [variant]
 */
export function simModel(params = {}, variant = BASE_VARIANT) {
  const name = Object.hasOwn(VARIANTS, variant) ? variant : BASE_VARIANT;
  const passes = VARIANTS[name].tubePasses;
  const g = GEOMETRY;
  const hotFlow = clamp(params.hotFlow, 7, 20, DEFAULTS.hotFlow);
  const coldFlow = clamp(params.coldFlow, 7, 20, DEFAULTS.coldFlow);
  const wanted = clamp(params.baffles, 9, 17, DEFAULTS.baffles);
  const baffles = BAFFLE_CHOICES.reduce((a, b) => (Math.abs(b - wanted) < Math.abs(a - wanted) ? b : a));
  const fouling = clamp(params.fouling, 0, 6, DEFAULTS.fouling);

  // Tube side
  const tubeArea = ((Math.PI * g.tubeId ** 2) / 4) * (g.tubes / passes);
  const tubeVel = hotFlow / (HOT.rho * tubeArea);
  const tubeRe = (HOT.rho * tubeVel * g.tubeId) / HOT.mu;
  const tubePr = (HOT.cp * HOT.mu) / HOT.k;
  const hTube = ((0.023 * HOT.k) / g.tubeId) * tubeRe ** 0.8 * Math.cbrt(tubePr);
  const tubeDp = passes * ((4 * 0.046 * tubeRe ** -0.2 * g.length) / g.tubeId + 2.5) * ((HOT.rho * tubeVel ** 2) / 2);

  // Shell side (Kern)
  const spacing = g.length / (baffles + 1);
  const shellArea = (g.shellId * spacing * (g.pitch - g.tubeOd)) / g.pitch;
  const shellVel = coldFlow / (COLD.rho * shellArea);
  const de = (4 * (g.pitch ** 2 - (Math.PI * g.tubeOd ** 2) / 4)) / (Math.PI * g.tubeOd);
  const shellRe = (COLD.rho * shellVel * de) / COLD.mu;
  const shellPr = (COLD.cp * COLD.mu) / COLD.k;
  const hShell = ((0.36 * COLD.k) / de) * shellRe ** 0.55 * Math.cbrt(shellPr);
  const shellDp = 1.44 * shellRe ** -0.15 * ((COLD.rho * shellVel ** 2) / 2) * (g.length / spacing) * (g.shellId / de);

  // Resistances in series, per m2 of tube outside surface
  const rShell = 1 / hShell;
  const rWall = (g.tubeOd * Math.log(g.tubeOd / g.tubeId)) / (2 * g.wallK);
  const rTube = g.tubeOd / (g.tubeId * hTube);
  const rFoul = fouling * 1e-4;
  const rTotal = rShell + rWall + rTube + rFoul;
  const u = 1 / rTotal;

  // Duty and outlets
  const area = g.tubes * Math.PI * g.tubeOd * g.length;
  const ch = hotFlow * HOT.cp;
  const cc = coldFlow * COLD.cp;
  const cMin = Math.min(ch, cc);
  const cr = cMin / Math.max(ch, cc);
  const ntu = (u * area) / cMin;
  const eff = effectiveness(name, ntu, cr);
  const duty = eff * cMin * (HOT.inlet - COLD.inlet);
  const hotOut = HOT.inlet - duty / ch;
  const coldOut = COLD.inlet + duty / cc;
  const lmtd = logMean(HOT.inlet - coldOut, hotOut - COLD.inlet);
  const meanDt = duty / (u * area);

  return {
    variant: name,
    tubePasses: passes,
    hotFlow,
    coldFlow,
    baffles,
    fouling,
    area: round(area, 2),
    spacingMm: round(spacing * 1000, 1),
    tubeVel: round(tubeVel, 3),
    shellVel: round(shellVel, 3),
    tubeRe: Math.round(tubeRe),
    shellRe: Math.round(shellRe),
    hTube: round(hTube, 1),
    hShell: round(hShell, 1),
    u: round(u, 1),
    shellSharePct: round((100 * rShell) / rTotal, 1),
    wallSharePct: round((100 * rWall) / rTotal, 1),
    tubeSharePct: round((100 * rTube) / rTotal, 1),
    foulSharePct: round((100 * rFoul) / rTotal, 1),
    ntu: round(ntu, 3),
    effectivenessPct: round(100 * eff, 2),
    dutyKw: round(duty / 1000, 1),
    hotOut: round(hotOut, 2),
    coldOut: round(coldOut, 2),
    crossC: round(coldOut - hotOut, 2),
    lmtd: round(lmtd, 2),
    meanDt: round(meanDt, 2),
    fFactor: round(meanDt / lmtd, 3),
    tubeDpKpa: round(tubeDp / 1000, 2),
    shellDpKpa: round(shellDp / 1000, 2),
    profile: temperatureProfile(name, u * area, ch, cc, hotOut, coldOut),
  };
}
