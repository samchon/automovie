import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPhotoMarks } from "./IPhotoMarks";
import { compareMarks } from "./compareMarks";
import { measureMarks } from "./measureMarks";

const FRONT: IPhotoMarks = {
  type: "front",
  marks: {
    levels: { floor: 900, stature: 100, waistHeight: 500 },
    spans: { chestBreadth: { left: 410, right: 590, y: 320 } },
  },
};

test("editing stature preserves the observed scale and counts the common floor once", () => {
  const result = compareMarks([FRONT], { stature: 2000, waistHeight: 1000, chestBreadth: 400 }, 1600);
  assert.ok(result.success);
  const [height, width] = result.value;
  assert.equal(result.value.length, 2);
  assert.equal(height.field, "waistHeight");
  assert.equal(height.scale, "stature");
  // Move the head and floor down 50 px and the waist up 50 px. The new
  // waist span is 500 out of 800 px. A smaller shift cannot close 100 px.
  assert.ok(nclose(height.residual, 100, 0));
  assert.ok(nclose(height.minimumShift, 50, 0));
  // Expand the width by 8 px at each end and shorten the height likewise:
  // the 196 px chest is now one quarter of the 784 px stature.
  assert.equal(width.field, "chestBreadth");
  assert.ok(nclose(width.projected, 200, 0));
  assert.ok(nclose(width.minimumShift, 8, 0));
});

test("a reference fixes its own camera while an unscaled image constrains ratios only", () => {
  const side: IPhotoMarks = {
    type: "side",
    marks: {
      levels: {}, length: 100, pixels: 50,
      spans: { waistDepth: { left: 40, right: 170, y: 82 } },
    },
  };
  const anchored = compareMarks([side], { waistDepth: 200 }, 1600);
  assert.ok(anchored.success);
  const [depth] = anchored.value;
  assert.equal(depth.scale, "reference");
  assert.ok(nclose(depth.residual, -30, 0));
  // Contract 130 to 120 and extend the 50 px reference to 60.
  assert.ok(nclose(depth.minimumShift, 5, 0));
  for (const factor of [1, 2]) {
    const ratio = compareMarks([FRONT], { stature: factor * 1600, chestBreadth: factor * 360 });
    assert.ok(ratio.success);
    assert.equal(ratio.value.length, 1);
    assert.equal(ratio.value[0].scale, "relative");
    assert.ok(nclose(ratio.value[0].residual, 0, 0));
  }
});

test("incomplete spans remain absent and invalid rows or scales cannot qualify a fit", () => {
  const invalid: IPhotoMarks = {
    type: "front",
    marks: {
      levels: FRONT.marks.levels,
      spans: { chestBreadth: { left: 410, right: 590, y: NaN } },
    },
  };
  const model = { stature: 1600, chestBreadth: 360 };
  for (const result of [measureMarks([invalid], 1600), compareMarks([invalid], model)]) {
    assert.ok(!result.success);
    assert.equal(result.errors[0].path, "$input.views[0].marks.spans.chestBreadth.y");
  }
  delete invalid.marks.spans.chestBreadth!.right;
  const missing = compareMarks([invalid], model);
  assert.ok(missing.success && missing.value.length === 0);
  assert.ok(!compareMarks([FRONT], model, 0).success);
  assert.ok(!compareMarks([FRONT], { stature: 1, chestBreadth: Number.MAX_VALUE }).success);
});
