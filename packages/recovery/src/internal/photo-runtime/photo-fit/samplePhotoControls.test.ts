import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { BODY_CONTROL_DESIGN } from "../../photo-training/BODY_CONTROL_DESIGN";
import { samplePhotoControls } from "../../photo-training/samplePhotoControls";

describe("synthetic photo controls", () => {
  const { training, boundary, validation } = samplePhotoControls(BODY_CONTROL_DESIGN);

  it("matches independent Joe–Kuo direction and Gray-order vectors", () => {
    // SciPy 1.18.1 qmc.Sobol(6, scramble=False, bits=14).random_base2(14)
    // as integer numerators, before the half-cell digital shift.
    const reference: [number, number[]][] = [
      [0, [0, 0, 0, 0, 0, 0]],
      [2, [12288, 4096, 4096, 4096, 12288, 12288]],
      [31, [512, 8704, 14848, 15872, 15872, 12800]],
      [4097, [8198, 15902, 5502, 1974, 10894, 702]],
      [8191, [2, 8738, 8218, 7682, 13986, 10162]],
      [8192, [3, 4369, 4157, 13057, 11603, 4219]],
      [9215, [19, 8481, 14093, 14929, 9891, 3179]],
    ];
    const rows: number[][] = training.concat(validation);
    for (const [index, expected] of reference)
      assert.deepEqual(rows[index]!.map((x: number): number => x * 16384 - 0.5), expected);
  });

  it("keeps six-dimensional labels unique and each interior axis stratified", () => {
    assert.deepEqual([training.length, boundary.length, validation.length], [
      BODY_CONTROL_DESIGN.training,
      // Every corner, and the pairs of faces of each axis.
      2 ** BODY_CONTROL_DESIGN.axes + 2 * BODY_CONTROL_DESIGN.axes * BODY_CONTROL_DESIGN.pairs,
      BODY_CONTROL_DESIGN.validation,
    ]);
    const labels: Set<string> = new Set();
    for (const row of [...training, ...boundary, ...validation]) {
      assert.equal(row.length, BODY_CONTROL_DESIGN.axes);
      assert.ok(row.every((x: number): boolean => x >= 0 && x <= 1));
      labels.add(row.join(","));
    }
    assert.equal(labels.size, training.length + boundary.length + validation.length);
    for (const block of [training, validation])
      for (let axis: number = 0; axis < 6; ++axis) {
        const bins: Set<number> = new Set();
        for (const row of block) {
          const x: number = row[axis]!;
          assert.ok(x > 0 && x < 1);
          bins.add(Math.floor(x * block.length));
        }
        assert.equal(bins.size, block.length);
      }
    assert.deepEqual(samplePhotoControls(BODY_CONTROL_DESIGN), { training, boundary, validation });
  });

  it("covers every corner and pairs every face with its opposite", () => {
    const faces: Set<string>[] = Array.from({ length: 12 }, (): Set<string> => new Set());
    let corners: number = 0;
    for (const row of boundary) {
      const fixed: number[] = [];
      row.forEach((x: number, i: number): void => {
        if (x === 0 || x === 1) fixed.push(i);
      });
      if (fixed.length === 6) ++corners;
      else {
        assert.equal(fixed.length, 1);
        const axis: number = fixed[0]!;
        const free: number[] = row.filter((_, i: number): boolean => i !== axis);
        faces[2 * axis + row[axis]!]!.add(free.join(","));
      }
    }
    assert.equal(corners, 64);
    for (let axis: number = 0; axis < 6; ++axis) {
      assert.equal(faces[2 * axis]!.size, BODY_CONTROL_DESIGN.pairs);
      assert.deepEqual(faces[2 * axis], faces[2 * axis + 1]);
    }
  });

  it("takes its digits and corners from another design and refuses unaligned blocks", () => {
    const small = samplePhotoControls({ axes: 3, training: 16, validation: 8, pairs: 2 });
    assert.deepEqual([small.training.length, small.validation.length, small.boundary.length], [16, 8, 8 + 12]);
    // 30 points need five digits. Each aligned block fills every stratum once.
    for (const block of [small.training, small.validation])
      for (let axis: number = 0; axis < 3; ++axis)
        assert.equal(new Set(block.map((row) => Math.floor(row[axis]! * block.length))).size, block.length);
    assert.ok([...small.training, ...small.validation].every((row) =>
      row.every((x) => Number.isInteger(x * 32 - 0.5))));
    assert.throws(() => samplePhotoControls({ ...BODY_CONTROL_DESIGN, training: 100 }), /aligned/);
    assert.throws(() => samplePhotoControls({ ...BODY_CONTROL_DESIGN, axes: 7 }), /controls/);
  });
});
