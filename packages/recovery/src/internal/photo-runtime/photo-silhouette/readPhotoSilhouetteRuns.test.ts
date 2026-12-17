import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IPhotoSilhouette } from "../../../photo/runtime/structures/IPhotoSilhouette";
import type { IPhotoSilhouetteRun } from "../../../photo/runtime/structures/IPhotoSilhouetteRun";
import { readPhotoSilhouetteRuns } from "./readPhotoSilhouetteRuns";

/** A one-row mask whose cells cover 2 × 2 photo pixels each. */
function row(values: number[]): IPhotoSilhouette {
  return {
    width: values.length,
    height: 1,
    scaleX: 2,
    scaleY: 2,
    probabilities: new Float32Array(values),
  };
}

function near(actual: IPhotoSilhouetteRun[], expected: IPhotoSilhouetteRun[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((run: IPhotoSilhouetteRun, i: number): void => {
    for (const side of ["left", "right"] as const) {
      const a: number | null = run[side];
      const e: number | null = expected[i]![side];
      if (e === null) assert.equal(a, null);
      else assert.ok(a !== null && Math.abs(a - e) < 1e-12, `${side} ${a} vs ${e}`);
    }
  });
}

describe("readPhotoSilhouetteRuns", () => {
  it("places symmetric edges midway between cell centres", () => {
    // Foreground cells 1 and 2 cover photo edges 2 to 6. With p falling
    // 1 → 0 between centres, each crossing sits at the shared cell edge:
    // photo edges 2 and 6, pixel centres 1.5 and 5.5.
    near(readPhotoSilhouetteRuns(row([0, 1, 1, 0]), 0), [{ left: 1.5, right: 5.5 }]);
  });

  it("interpolates asymmetric crossings and leaves photo sides unobserved", () => {
    // The probabilities are dyadic, so float32 stores them exactly. Between
    // centres at mask edges 0.5 and 1.5, p goes 1 → 0.375: it reaches 0.5
    // after 0.5 / 0.625 = 0.8 of the way, mask edge 1.3, photo edge 2.6,
    // centre 2.1. Then 0.375 → 0.875 crosses a quarter of the way, mask edge
    // 1.75, photo centre 3, and that run reaches the right side.
    near(readPhotoSilhouetteRuns(row([1, 0.375, 0.875, 1]), 1), [
      { left: null, right: 2.1 },
      { left: 3, right: null },
    ]);
  });

  it("counts a cell at exactly one half as foreground", () => {
    // 0 → 0.5 reaches the threshold at the far centre, mask edge 1.5, photo
    // centre 2.5; 0.5 → 0 leaves it at the near centre, mask edge 1.5 too.
    near(readPhotoSilhouetteRuns(row([0, 0.5, 0]), 0), [{ left: 2.5, right: 2.5 }]);
  });

  it("returns nothing off the photo or on an empty row", () => {
    const mask: IPhotoSilhouette = row([0, 1, 0]);
    // The single mask row covers photo rows 0 and 1, centres −0.5 ≤ y < 1.5.
    assert.deepEqual(readPhotoSilhouetteRuns(mask, -0.6), []);
    assert.deepEqual(readPhotoSilhouetteRuns(mask, 1.5), []);
    assert.equal(readPhotoSilhouetteRuns(mask, 1.4).length, 1);
    assert.deepEqual(readPhotoSilhouetteRuns(row([0, 0.4, 0]), 0), []);
  });
});
