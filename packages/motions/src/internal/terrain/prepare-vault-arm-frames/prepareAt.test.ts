import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareAt } from "./prepareAt";

test("reads three coordinates from the offset on in each sample", () => {
  const at: (sample: readonly number[]) => IAutoMovieVector3 = prepareAt(2);
  assert.deepEqual(at([9, 9, 1, 2, 3, 9]), { x: 1, y: 2, z: 3 });
  assert.deepEqual(at([0, 0, -1, 0.5, 4]), { x: -1, y: 0.5, z: 4 });
});
