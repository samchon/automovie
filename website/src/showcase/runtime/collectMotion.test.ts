import { AutoMovieArchetypeDrinkware, AutoMovieArchetypePart } from "@automovie/archetypes";
import type { IAutoMovieErrorBase, IAutoMovieStagingAnswer } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bakedFile } from "../../stage/bakedFile";
import { FLOOR, START, frame, mark, place } from "../catalog/stage";
import type { IPreparedMotion } from "./IPreparedMotion";
import { collectMotion } from "./collectMotion";
import { describeMotion } from "./describeMotion";
import { motionChecks } from "./motionChecks";
import { prepareMotion } from "./prepareMotion";

const warning: IAutoMovieErrorBase = {
  domain: "compiler", kind: "parameter", path: "step", severity: "warning",
  value: 0, expected: "positive", reason: "step adjusted", fix: "set a positive step",
};
const partial = { ...warning, path: "bounds", severity: "error" as const };
const missing = { ...partial, path: "model" };

test("Retain pour carry and fingertip witnesses through changes in support and grip", async () => {
  const model = AutoMovieArchetypePart.model("vessel", AutoMovieArchetypePart.use(
    AutoMovieArchetypeDrinkware.part({
      kind: "mug", height: 0.17, diameter: 0.08, wall: 0.004, kg: 0.31,
      handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012,
    }),
  ));
  const end = mark("start", 0.2);
  const when = { type: "interval", from: START, to: end } as const;
  // The grip is half way up the mug, one radius, opening and half bar diameter from its axis.
  const fingertip = { type: "offset", from: FLOOR, by: place(0.076, 0.935, 0).place } as const;
  for (const [inverted, shift, misses] of [
    [false, 0, []], [false, 0.13567, ["grip"]], [true, 0, ["lip", "grip"]],
  ] as const) {
    const start = place(shift, 0.85, 0);
    const rotation = inverted ? { x: 1, y: 0, z: 0, w: 0 } : start.place.rotation;
    const result = prepareMotion("carry", {
      actors: [], end,
      camera: { eye: { x: 0, y: 1, z: 3 }, target: { x: 0, y: 1, z: 0 } },
      props: [{ model, fixed: true, start: { ...start, place: { ...start.place, rotation } } }],
      statements: [
        { type: "condition", id: "lip", required: true, when, that: {
          type: "within", within: { least: 0.85 },
          measure: { type: "distance", from: FLOOR, to: frame("vessel", "lip"), along: { x: 0, y: 1, z: 0 } },
        } },
        { type: "condition", id: "grip", required: true, when, that: {
          type: "within", within: { most: 0.001 },
          measure: { type: "distance", from: fingertip, to: frame("vessel", "grip") },
        } },
      ],
    });
    assert.ok(result.value, JSON.stringify(result.findings));
    const bytes = await bakedFile.write(result.value);
    const saved = await bakedFile.read<IPreparedMotion>(new Blob([new Uint8Array(bytes)]));
    assert.deepEqual(saved.checks.map((line) => line.split(",")[0]).sort(), [...misses].sort());
    const report = describeMotion(saved.findings, saved.checks);
    for (const check of saved.checks) {
      assert.match(check, /0–0\.2 s.*short by .* m/);
      assert.ok(report.text.includes(check));
    }
    if (shift) {
      const amount = /grip, .*short by ([\d.]+) m/.exec(report.text);
      assert.ok(amount && Math.abs(Number(amount[1]) - 0.13467) < 1e-8, report.text);
    }
  }
});

test("Keep an untested load with its pass, without counting wishes or inventing a force", () => {
  const load: IAutoMovieStagingAnswer = {
    part: "normal", interval: { start: 0, end: 0.88 }, worst: null,
    outcome: { type: "untested", missing: "cart.root.mass" },
  };
  const checks = motionChecks({
    statements: [{
      statement: { path: ["carry", "support"], passes: [2] }, answers: [load, { ...load, wish: true }],
      unread: [], assumed: [], removed: null,
    }],
    pairs: [], limits: [],
  });
  assert.deepEqual(describeMotion([], checks), {
    summary: "Unresolved motion checks",
    text: "carry/support [passes 2], normal, 0–0.88 s: untested, missing cart.root.mass",
  });
});

test("A missing gesture prerequisite identifies the unresolved moment before playback", () => {
  const result = prepareMotion("greeting", {
    actors: [], statements: [], end: mark("greet/leaves0", 0.2),
    camera: { eye: { x: 0, y: 1, z: 3 }, target: { x: 0, y: 1, z: 0 } },
  });
  assert.ok(result.errors > 0);
  assert.match(describeMotion(result.findings).text, /greet\/leaves0/);
});

test("Retain pour, carry and fingertip witnesses through changes in support and grip", async () => {
  const support = {
    ...partial, path: "table", reason: "base below support", value: 0.795, expected: "at least 0.85 m",
    location: { subject: "vessel", point: { x: 0, y: 0.795, z: 1 }, filmTime: 2.05 },
  };
  const load = {
    ...missing, path: "cart.root", reason: "unknown mass", value: null,
    location: { subject: "cart", filmTime: 0 },
  };
  const grip = {
    ...partial, path: "rightPalm", reason: "lost grip", value: 0.13567, expected: "within 0.001 m",
    location: { subject: "string", filmTime: 0.88 },
  };
  const result = collectMotion((take) => {
    take({ success: false, value: null, errors: [support, load] });
    return take({ success: false, value: "partial", errors: [grip] });
  });
  const bytes = await bakedFile.write(result);
  const saved = await bakedFile.read<typeof result>(new Blob([new Uint8Array(bytes)]));
  const report = describeMotion(saved.findings);
  assert.deepEqual(saved.findings, [support, load, grip]);
  assert.equal(report.summary, "3 errors");
  const lines = report.text.split("\n");
  assert.match(lines[0]!, /vessel, 2\.05 s, \(0, 0\.795, 1\) m, 0\.795 .*at least 0\.85 m/);
  assert.match(lines[1]!, /cart\.root \[cart, 0 s\]: unknown mass/);
  assert.match(lines[2]!, /rightPalm .*string, 0\.88 s, 0\.13567 .*within 0\.001 m/);
});

test("motion compilation reports every stage even when the final drawing is unavailable", () => {
  const result = collectMotion((take) => {
    const first = take({ success: true, value: 3, warnings: [warning] });
    const next = take({ success: false, value: 2, warnings: [warning], errors: [partial] });
    const drawing = take({ success: false, value: null, warnings: [warning], errors: [missing] });
    return [first, next, drawing];
  });
  assert.deepEqual(result, {
    value: [3, 2, null], findings: [warning, warning, partial, warning, missing], errors: 2, warnings: 3,
  });
});

test("motion findings survive a baked partial result, a failed drawing and a clean replay", async () => {
  const asset = collectMotion((take) =>
    take({ success: false, value: "step", warnings: [warning], errors: [partial] }));
  const bytes = await bakedFile.write(asset);
  const saved = await bakedFile.read<typeof asset>(new Blob([new Uint8Array(bytes)]));
  const failed = collectMotion((take) => take({ success: false, value: null, errors: [missing] }), saved.findings);
  assert.deepEqual(failed, { value: null, findings: [warning, partial, missing], errors: 2, warnings: 1 });
  assert.deepEqual(collectMotion(() => saved.value, saved.findings), asset);
  assert.deepEqual(collectMotion(() => "next"), { value: "next", findings: [], errors: 0, warnings: 0 });
});
