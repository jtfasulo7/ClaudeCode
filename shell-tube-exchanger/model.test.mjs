import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BAFFLE_CHOICES, COLD, GEOMETRY, HOT, simModel } from "./model.mjs";

const near = (actual, expected, tol, label) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${label}: got ${actual}, expected ${expected} ± ${tol}`);
const run = (variant, hotFlow = 10, coldFlow = 10, baffles = 13, fouling = 0) =>
  simModel({ hotFlow, coldFlow, baffles, fouling }, variant);

// Produced by a separate Python solver that integrates the energy balances by shooting
// (4000 steps) and never uses the effectiveness-NTU formulas.
// [variant, hot, cold, baffles, fouling, U, kW, hotOut, coldOut, shell kPa, tube kPa]
const REFERENCE = [
  ["counter", 10, 10, 13, 0, 1231, 1310, 58.73, 56.36, 5.0, 0.95],
  ["parallel", 10, 10, 13, 0, 1231, 1148, 62.6, 52.48, 5.0, 0.95],
  ["twopass", 10, 10, 13, 0, 1551, 1333, 58.19, 56.9, 5.0, 6.86],
  ["counter", 10, 10, 9, 0, 1126, 1250, 60.16, 54.92, 1.92, 0.95],
  ["counter", 10, 10, 17, 0, 1308, 1351, 57.75, 57.35, 10.23, 0.95],
  ["counter", 10, 10, 13, 4, 825, 1044, 65.09, 49.98, 5.0, 0.95],
  ["counter", 7, 7, 15, 0, 1009, 992, 56.17, 58.93, 3.78, 0.49],
  ["parallel", 7, 7, 17, 0, 1037, 850, 61.01, 54.07, 5.29, 0.49],
  ["twopass", 7, 7, 17, 0, 1349, 994, 56.09, 59.0, 5.29, 3.54],
  ["counter", 20, 7, 17, 0, 1500, 1410, 73.17, 73.22, 5.29, 3.43],
];

describe("shell-and-tube model", () => {
  it("matches the independent solver", () => {
    for (const [variant, h, c, b, f, u, kw, ho, co, ps, pt] of REFERENCE) {
      const s = run(variant, h, c, b, f);
      const at = `${variant} ${h}/${c}/${b}/${f}`;
      near(s.u, u, 1, `${at} U`);
      near(s.dutyKw, kw, 1.5, `${at} duty`);
      near(s.hotOut, ho, 0.03, `${at} hot out`);
      near(s.coldOut, co, 0.03, `${at} cold out`);
      near(s.shellDpKpa, ps, 0.01, `${at} shell dP`);
      near(s.tubeDpKpa, pt, 0.01, `${at} tube dP`);
    }
  });

  it("conserves energy and closes every temperature profile", () => {
    for (const variant of ["counter", "parallel", "twopass"]) {
      for (const h of [7, 13, 20]) {
        for (const c of [7, 13, 20]) {
          const s = run(variant, h, c, 11, 2);
          near(h * HOT.cp * (HOT.inlet - s.hotOut), c * COLD.cp * (s.coldOut - COLD.inlet), 900, "energy balance, W");
          const a = s.profile[0];
          const z = s.profile.at(-1);
          near(a.hot, HOT.inlet, 0.01, "hot inlet");
          near(variant === "parallel" ? a.cold : z.cold, COLD.inlet, 0.02, "cold inlet");
          near(variant === "parallel" ? z.cold : a.cold, s.coldOut, 0.02, "cold outlet");
          if (variant === "twopass") {
            near(z.hot, z.hot2, 0.02, "return bend");
            near(a.hot2, s.hotOut, 0.02, "hot outlet");
          } else near(z.hot, s.hotOut, 0.02, "hot outlet");
        }
      }
    }
  });

  it("orders the layouts and never crosses temperatures in parallel flow", () => {
    for (const h of [7, 10, 15, 20]) {
      for (const c of [7, 10, 15, 20]) {
        for (const b of BAFFLE_CHOICES) {
          const counter = run("counter", h, c, b);
          const parallel = run("parallel", h, c, b);
          const twopass = run("twopass", h, c, b);
          assert.ok(counter.dutyKw > parallel.dutyKw);
          assert.ok(parallel.crossC < 0);
          near(counter.fFactor, 1, 0.002, "counterflow F");
          assert.ok(twopass.fFactor < 1);
        }
      }
    }
  });

  it("stays inside the correlation range and baffle-spacing guidance", () => {
    for (const b of BAFFLE_CHOICES) {
      const low = run("counter", 7, 7, b);
      const high = run("twopass", 20, 20, b);
      assert.ok(low.tubeRe > 10000);
      assert.ok(high.shellRe < 40000);
      assert.ok(low.spacingMm <= GEOMETRY.shellId * 1000 && low.spacingMm >= GEOMETRY.shellId * 200);
    }
  });

  it("handles bad input without NaN", () => {
    for (const s of [simModel(), simModel({ hotFlow: Number.NaN, coldFlow: -5, baffles: 1e9, fouling: "x" }, "nope")]) {
      for (const [k, v] of Object.entries(s)) if (typeof v === "number") assert.ok(Number.isFinite(v), k);
      for (const p of s.profile) assert.ok(Number.isFinite(p.hot) && Number.isFinite(p.cold));
    }
  });

  it("challenge needs slower flows and enough baffles", () => {
    const ok = (s) => s.variant === "counter" && s.crossC >= 2 && s.shellDpKpa <= 5.5;
    assert.equal(ok(run("counter")), false);
    assert.equal(ok(run("counter", 7, 7, 15)), true);
    assert.equal(ok(run("counter", 7, 7, 17)), true);
    assert.equal(ok(run("counter", 7, 7, 13)), false);
    assert.equal(ok(run("counter", 7, 7, 9)), false);
    assert.equal(ok(run("counter", 8, 8, 17)), false);
    assert.equal(ok(run("twopass", 7, 7, 15)), false);
  });
});
