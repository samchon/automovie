import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IPhotoSilhouette } from "../../../photo/runtime/structures/IPhotoSilhouette";
import type { IPhotoSilhouetteExtent } from "../../../photo/runtime/structures/IPhotoSilhouetteExtent";
import { readPhotoSilhouetteExtent } from "./readPhotoSilhouetteExtent";

/** A mask from rows of cells, each covering 3 photo rows and 1 column. */
function mask(rows: number[][]): IPhotoSilhouette {
  return {
    width: rows[0]!.length,
    height: rows.length,
    scaleX: 1,
    scaleY: 3,
    probabilities: new Float32Array(rows.flat()),
  };
}

describe("readPhotoSilhouetteExtent", () => {
  it("takes the highest top and lowest bottom over columns", () => {
    const extent: IPhotoSilhouetteExtent | null = readPhotoSilhouetteExtent(
      mask([
        [0, 0],
        [1, 0],
        [1, 0.75],
        [0, 0.25],
      ]),
    );
    // Column 0 rises 0 → 1 between row centres 0.5 and 1.5: edge 1, photo
    // centre 2.5. Column 1 rises 0 → 0.75 between 1.5 and 2.5, two thirds of
    // the way: edge 2.1667, lower. Column 0 falls 1 → 0 between 2.5 and 3.5:
    // edge 3, photo centre 8.5; column 1 falls 0.75 → 0.25 halfway, also 3.
    assert.ok(extent !== null);
    assert.ok(Math.abs(extent.top! - 2.5) < 1e-12);
    assert.ok(Math.abs(extent.bottom! - 8.5) < 1e-12);
  });

  it("leaves a side touching the photo's edge unobserved", () => {
    assert.deepEqual(readPhotoSilhouetteExtent(mask([[0, 1], [1, 1]])), {
      top: null,
      bottom: null,
    });
    const extent: IPhotoSilhouetteExtent | null = readPhotoSilhouetteExtent(
      mask([[1], [0]]),
    );
    assert.equal(extent?.top, null);
    assert.ok(Math.abs(extent!.bottom! - 2.5) < 1e-12);
  });

  it("finds no extent without foreground", () => {
    assert.equal(readPhotoSilhouetteExtent(mask([[0.49, 0], [0, 0.1]])), null);
  });
});
