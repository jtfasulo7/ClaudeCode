#!/usr/bin/env node
// Standalone HTML builder for the shell-and-tube heat exchanger lesson.
//
//   node build.mjs [--out <page.html>] [--mode interactive|studio] [--no-voice]
//
// Needs the `visualize` skill installed at ~/.claude/skills/visualize.
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { studioPage } from "../../../../.claude/skills/visualize/src/studio/director.mjs";
import { buildMode } from "../../../../.claude/skills/visualize/scripts/lib/presentation.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const manifest = new URL("../../../../.claude/skills/visualize/package.json", import.meta.url);
const REPO_ROOT = dirname(fileURLToPath(manifest));
const { buildSync } = createRequire(manifest)("esbuild");

const outArg = process.argv.indexOf("--out");
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(HERE, "dist", "shell-tube-exchanger.html");

const voicePath = join(HERE, "voice.json");
const evidence = JSON.parse(readFileSync(join(HERE, "evidence.json"), "utf8"));
const VOICE = !process.argv.includes("--no-voice") && existsSync(voicePath) ? JSON.parse(readFileSync(voicePath, "utf8")) : null;

const modelSrc = readFileSync(join(HERE, "model.mjs"), "utf8");

const bundleRes = buildSync({
  entryPoints: [join(HERE, "scene.mjs")],
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  target: ["es2022"],
  minify: true,
  nodePaths: [join(REPO_ROOT, "node_modules")],
});
const engineBundle = bundleRes.outputFiles[0].text;

const BODY = ["shell", "tubesheet", "heads", "partition", "tubes", "baffles", "hotflow", "coldflow"];
const ALL = [...BODY, "plot"];
const BASE = { hotFlow: 10, coldFlow: 10, baffles: 13, fouling: 0 };

const STEPS = [
  {
    step: 0,
    tab: "Two streams",
    title: "Two streams share a wall and never mix",
    narration:
      "Hot water runs inside the tubes. Cold water runs around them, inside the shell. Heat crosses the thin tube walls, so the hot stream leaves cooler and the cold stream leaves warmer.",
    variant: "counter",
    focus: null,
    reveal: ALL,
    camera: { preset: "hero", zoom: 1 },
    sim: BASE,
    callouts: [
      { target: "hotflow", label: "Hot water in the tubes", place: "left" },
      { target: "coldflow", label: "Cold water in the shell", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 1,
    tab: "Tubes",
    title: "Many small tubes make a large surface",
    narration:
      "The head spreads the hot water across the tubes. A thick plate, the tubesheet, holds every tube end and keeps the two streams apart. The drawing shows 30 tubes, but the modelled unit has 132, each 4 metres long. Together they offer about 32 square metres of surface.",
    variant: "counter",
    focus: ["tubes", "tubesheet", "hotflow"],
    accents: { tubes: "ember", tubesheet: "gold", hotflow: "ember" },
    reveal: BODY,
    camera: { preset: "head", zoom: 1.7 },
    sim: BASE,
    callouts: [
      { target: "heads", label: "Head", place: "left" },
      { target: "tubesheet", label: "Tubesheet", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 2,
    tab: "Baffles",
    title: "Baffles make the cold water weave",
    narration:
      "Each baffle blocks most of the shell and leaves a gap at the top or bottom. The cold water has to cross the tubes again and again to get through. That stirs it and raises heat transfer. The baffles also support the tubes against vibration.",
    variant: "counter",
    focus: ["baffles", "coldflow"],
    accents: { baffles: "gold", coldflow: "cobalt" },
    reveal: BODY,
    camera: { preset: "bundle", zoom: 1.6 },
    sim: BASE,
    callouts: [
      { target: "baffles", label: "Baffle", place: "top" },
      { target: "coldflow", label: "Cold water weaving", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 3,
    tab: "Flow direction",
    title: "Opposite directions move more heat",
    narration:
      "Heat flows faster where the temperature gap is wider. Here both streams enter at the left, so the gap starts wide and then closes. Switch to Counterflow. The gap stays nearly even from end to end, and the same tubes move 14% more heat.",
    variant: "parallel",
    focus: ["plot", "tubes", "hotflow", "coldflow"],
    accents: { plot: "teal", tubes: "ember", hotflow: "ember", coldflow: "cobalt" },
    reveal: ALL,
    camera: { preset: "profile", zoom: 1.02 },
    sim: BASE,
    callouts: [{ target: "plot", label: "Temperature gap", place: "right" }],
    tryOut: null,
  },
  {
    step: 4,
    tab: "Two passes",
    title: "A second tube pass is a trade",
    narration:
      "A plate in the left head sends the hot water out through the upper tubes and back through the lower ones. It moves twice as fast, and the overall coefficient U rises 26% over counterflow. But the return pass flows the same way as the cold water, so heat moved rises only 2%. Tube pressure drop is about 7 times higher.",
    variant: "twopass",
    focus: ["partition", "tubes", "hotflow", "plot"],
    accents: { partition: "gold", tubes: "ember", hotflow: "ember", plot: "teal" },
    reveal: ALL,
    camera: { preset: "hero", zoom: 1 },
    sim: BASE,
    callouts: [{ target: "partition", label: "Pass partition", place: "left" }],
    tryOut: null,
  },
  {
    step: 5,
    tab: "Fouling",
    title: "Dirt on the tubes blocks heat",
    narration:
      "Water leaves scale and dirt on the tubes. In this example the deposit makes up a third of the resistance between the two streams. U falls from 1231 to 825 W/m²K, and the heat moved drops 20%. Designers allow for this by adding extra surface.",
    variant: "counter",
    focus: ["tubes"],
    accents: { tubes: "gold" },
    reveal: BODY,
    camera: { preset: "bundle", zoom: 1.6 },
    sim: { ...BASE, fouling: 4 },
    callouts: [{ target: "tubes", label: "Scale on the tubes", place: "top" }],
    tryOut: null,
  },
  {
    step: 6,
    tab: "Try it",
    title: "Trade heat against pressure",
    narration:
      "More baffles speed up the cold water, but pressure drop climbs much faster than heat. In this unit, going from 9 to 17 baffles adds 8% more heat for about 5 times the shell pressure drop. Now open Tune and aim for outlet temperature instead of total heat.",
    variant: "counter",
    focus: null,
    reveal: ALL,
    camera: { preset: "challenge", zoom: 0.93 },
    sim: BASE,
    callouts: [],
    tryOut: {
      prompt:
        "In Counterflow, make the cold water leave at least 2 °C hotter than the hot water leaves. Keep the shell pressure drop at or below 5.5 kPa.",
      checkSrc: "(sim) => sim.variant === 'counter' && sim.crossC >= 2 && sim.shellDpKpa <= 5.5",
      successText:
        "Solved. Counterflow lets the cold outlet pass the hot outlet, and your settings kept the shell pressure drop within the limit.",
    },
  },
];

const html = studioPage({
  title: (evidence.draft === true ? "Draft · " : "") + "Shell-and-Tube Heat Exchanger",
  about: "Cutaway with live heat transfer and pressure drop",
  hint: "Drag to orbit · Scroll to zoom",
  sceneId: "shell-tube-exchanger",
  engine: "A",
  mode: buildMode(process.argv, "interactive"),
  themeDefault: "light",
  variants: [
    { name: "counter", label: "Counterflow", defaults: { ...BASE } },
    { name: "parallel", label: "Parallel flow", defaults: { ...BASE } },
    { name: "twopass", label: "Two tube passes", defaults: { ...BASE } },
  ],
  controls: [
    { id: "hotFlow", label: "Hot flow", min: 7, max: 20, step: 0.5, unit: " kg/s" },
    { id: "coldFlow", label: "Cold flow", min: 7, max: 20, step: 0.5, unit: " kg/s" },
    { id: "baffles", label: "Baffles", min: 9, max: 17, step: 2, unit: "", values: [9, 11, 13, 15, 17] },
    { id: "fouling", label: "Fouling", min: 0, max: 6, step: 1, unit: " ×10⁻⁴ m²K/W" },
  ],
  telemetry: [
    { id: "dutyKw", label: "Heat", formatSrc: "(s) => `${Math.round(s.dutyKw)} kW`" },
    { id: "u", label: "U", formatSrc: "(s) => `${Math.round(s.u)} W/m²K`" },
    { id: "shellDpKpa", label: "Shell ΔP", formatSrc: "(s) => `${s.shellDpKpa.toFixed(2)} kPa`" },
    { id: "tubeDpKpa", label: "Tube ΔP", formatSrc: "(s) => `${s.tubeDpKpa.toFixed(2)} kPa`" },
  ],
  evidence: evidence.draft === true ? null : evidence,
  steps: STEPS,
  voice: VOICE,
  modelSrc,
  engineBundle,
});

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`Built ${out} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
