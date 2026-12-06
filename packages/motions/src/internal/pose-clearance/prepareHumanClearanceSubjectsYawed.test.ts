import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanClearanceSubjectsYawed } from "./prepareHumanClearanceSubjectsYawed";

test("turns about +Y by the degrees", () => {
  const yawed: (degrees: number) => IAutoMovieQuaternion = prepareHumanClearanceSubjectsYawed();
  const q: IAutoMovieQuaternion = yawed(90);
  assert.equal(q.x, 0);
  assert.equal(q.z, 0);
  assert.ok(Math.abs(q.y - Math.SQRT1_2) <= 1e-15 && Math.abs(q.w - Math.SQRT1_2) <= 1e-15);
  assert.deepEqual(yawed(0), { x: 0, y: 0, z: 0, w: 1 });
});
