import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPhotoMarks } from "./IPhotoMarks";
import type { IEdges } from "./IEdges";
import { compareMarks } from "./compareMarks";
import { measureMarks } from "./measureMarks";

const FRONT: IPhotoMarks = {
  type: "front",
  marks: {
    levels: { floor: 900, stature: 100, waistHeight: 500 },
    spans: { chestBreadth: { left: 410, right: 590, y: 320 } },
  },
};

test("a garment can bound an edit without supplying a hidden waist or biasing an exposed reading", () => {
  function waist(evidence: IEdges["evidence"], edgeError?: number): IPhotoMarks {
    return {
      type: "front",
      marks: {
        levels: FRONT.marks.levels,
        spans: { waistBreadth: { left: 410, right: 590, y: 400, evidence, edgeError } },
      },
    };
  }
  const coat: IPhotoMarks = waist("envelope", 2);
  const exposed: IPhotoMarks = {
    type: "front",
    marks: {
      levels: FRONT.marks.levels,
      spans: { waistBreadth: { left: 425, right: 575, y: 400, evidence: "surface" } },
    },
  };
  const hidden = measureMarks([coat], 1600);
  assert.ok(hidden.success && hidden.value.anatomy.waistBreadth === undefined);
  const both = measureMarks([coat, exposed], 1600);
  assert.ok(both.success && nclose(both.value.anatomy.waistBreadth!, 300, 0));
  // The coat spans 180 px with 2 px of possible outward error on each side.
  // Its 184 px cap admits all smaller widths, including the exposed 150 px.
  for (const [waistBreadth, overrun] of [[300, 0], [368, 0], [400, 16]] as const) {
    const result = compareMarks([coat, waist("unknown"), waist("envelope")], { waistBreadth }, 1600);
    assert.ok(result.success && result.value.length === 1);
    const [row] = result.value;
    assert.equal(row.view, 0);
    assert.equal(row.upperBound, 184);
    assert.ok(nclose(row.residual, overrun, 0));
  }
  for (const error of [-1, Number.MAX_VALUE]) {
    const invalid = waist("envelope", error);
    assert.ok(!measureMarks([invalid], 1600).success);
    assert.ok(!compareMarks([invalid], { waistBreadth: 300 }, 1600).success);
  }
});

test("an exact waist width can still occupy the wrong anatomical row", () => {
  const side: IPhotoMarks = {
    type: "side",
    marks: {
      levels: { floor: 500, stature: 100 },
      spans: {
        waistDepth: { left: 225, right: 275, y: 250 },
        chestDepth: { left: 220, right: 280, y: 210 },
      },
    },
  };
  for (const [waistHeight, rowResidual] of [[1000, 0], [980, 5], [1020, -5], [undefined, null]] as const) {
    const result = compareMarks([side], { waistDepth: 200, chestDepth: 240, waistHeight }, 1600);
    assert.ok(result.success);
    const waist = result.value.find((item) => item.field === "waistDepth");
    assert.equal(waist?.residual, 0);
    assert.equal(waist?.rowResidual, rowResidual);
    assert.equal(result.value.find((item) => item.field === "chestDepth")?.rowResidual, null);
  }
  assert.ok(!compareMarks([side], { waistDepth: 200, waistHeight: Number.MAX_VALUE }, 1).success);
});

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

test("other referenced views fix the scale of an envelope across stature edits", () => {
  const profile: IPhotoMarks = {
    type: "side",
    marks: {
      levels: { floor: 500, stature: 100 },
      spans: { waistDepth: { left: 226, right: 274, y: 250, evidence: "envelope", edgeError: 1 } },
    },
  };
  function reference(length: number): IPhotoMarks {
    return { type: "front", marks: { levels: { floor: 800, stature: 0 }, spans: {}, pixels: 800, length } };
  }
  // The two references imply 1580 and 1620 mm. The profile spans 400 px,
  // so its 50 px upper limit is 200 mm regardless of the edited stature.
  const views = [profile, reference(1580), reference(1620)];
  const model = { stature: 1760, waistDepth: 208, waistHeight: 1000 };
  const measured = measureMarks(views);
  assert.ok(measured.success);
  assert.deepEqual(measured.value.anatomy, { stature: 1600 });
  const result = compareMarks(views, model);
  assert.ok(result.success);
  const first = result.value[0]!;
  assert.equal(first.scale, "stature");
  assert.equal(first.scaleSource, "measured");
  assert.equal(first.upperBound, 50);
  assert.equal(first.residual, 2);
  assert.equal(first.rowResidual, 0);
  const supplied = compareMarks(views, model, 1664);
  assert.ok(supplied.success);
  assert.equal(supplied.value[0]!.scaleSource, "provided");
  assert.equal(supplied.value[0]!.residual, 0);
  const relative = compareMarks([profile], model);
  assert.ok(relative.success);
  assert.equal(relative.value[0]!.scale, "relative");
  assert.equal(relative.value[0]!.scaleSource, undefined);
});

test("incomplete spans remain absent and an invalid row or scale leaves the other marks", () => {
  const invalid: IPhotoMarks = {
    type: "front",
    marks: {
      levels: FRONT.marks.levels,
      spans: { chestBreadth: { left: 590, right: 410, y: 200 } },
    },
  };
  const model = { stature: 1600, chestBreadth: 360 };
  for (const result of [measureMarks([invalid], 1600), compareMarks([invalid], model)]) {
    assert.ok(!result.success);
    assert.equal(result.errors[0].path, "$input.views[0].widths[0].right");
  }
  // The stature still spans 800 px, so the waist at 400 px is 800 mm high.
  const measured = measureMarks([invalid], 1600);
  assert.ok(nclose(measured.value.anatomy.waistHeight!, 800, 1e-9));
  assert.equal(measured.value.anatomy.chestBreadth, undefined);
  const compared = compareMarks([invalid], { ...model, waistHeight: 800 });
  assert.deepEqual(compared.value?.map(({ field }) => field), ["waistHeight"]);
  assert.ok(nclose(compared.value![0]!.residual, 0, 1e-9));
  delete invalid.marks.spans.chestBreadth!.right;
  const missing = compareMarks([invalid], model);
  assert.ok(missing.success && missing.value.length === 0);
  // Without the stated stature the edited one relates the 180 px chest to 800 px.
  const unscaled = compareMarks([FRONT], model, 0);
  assert.ok(!unscaled.success);
  assert.deepEqual(unscaled.errors.map(({ path }) => path), ["$input.observedStature"]);
  assert.equal(unscaled.value![0]!.scale, "relative");
  assert.ok(nclose(unscaled.value![0]!.residual, 0, 1e-9));
  assert.ok(!compareMarks([FRONT], { stature: 1, chestBreadth: Number.MAX_VALUE }).success);
});
