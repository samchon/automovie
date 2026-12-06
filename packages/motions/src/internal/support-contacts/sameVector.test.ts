import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameVector } from "./sameVector";

describe("sameVector", (): void => {
  const a: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };

  test("matches two absent vectors, and no absent one with a present one", (): void => {
    assert.equal(sameVector(undefined, undefined), true);
    assert.equal(sameVector(a, undefined), false);
    assert.equal(sameVector(undefined, a), false);
  });

  test("matches equal components exactly, not within a tolerance", (): void => {
    assert.equal(sameVector(a, { x: 1, y: 2, z: 3 }), true);
    assert.equal(sameVector(a, { x: 1, y: 2, z: 3 + 1e-15 }), false);
    assert.equal(sameVector(a, { x: 1, y: 2.5, z: 3 }), false);
  });
});
