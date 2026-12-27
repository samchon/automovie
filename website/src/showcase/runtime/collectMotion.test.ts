import type { IAutoMovieErrorBase } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { collectMotion } from "./collectMotion";

test("motion compilation reports every stage even when the final drawing is unavailable", () => {
  const warning: IAutoMovieErrorBase = {
    domain: "compiler", kind: "parameter", path: "step", severity: "warning",
    value: 0, expected: "positive", reason: "step adjusted", fix: "set a positive step",
  };
  const partial = { ...warning, path: "bounds", severity: "error" as const };
  const missing = { ...partial, path: "model" };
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
