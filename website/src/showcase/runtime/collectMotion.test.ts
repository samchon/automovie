import type { IAutoMovieErrorBase } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bakedFile } from "../../stage/bakedFile";
import { collectMotion } from "./collectMotion";
import { describeMotion } from "./describeMotion";

const warning: IAutoMovieErrorBase = {
  domain: "compiler", kind: "parameter", path: "step", severity: "warning",
  value: 0, expected: "positive", reason: "step adjusted", fix: "set a positive step",
};
const partial = { ...warning, path: "bounds", severity: "error" as const };
const missing = { ...partial, path: "model" };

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
