import type { IAutoMovieErrorBase } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bakedFile } from "../../stage/bakedFile";
import { collectMotion } from "./collectMotion";

const warning: IAutoMovieErrorBase = {
  domain: "compiler", kind: "parameter", path: "step", severity: "warning",
  value: 0, expected: "positive", reason: "step adjusted", fix: "set a positive step",
};
const partial = { ...warning, path: "bounds", severity: "error" as const };
const missing = { ...partial, path: "model" };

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
