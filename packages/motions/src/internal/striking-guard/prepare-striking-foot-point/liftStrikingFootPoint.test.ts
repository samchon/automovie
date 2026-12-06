import type { IAutoMovieQuaternion } from "@automovie/interface";

import { liftStrikingFootPoint } from "./liftStrikingFootPoint";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

const FLAT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const POINTED: IAutoMovieQuaternion = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };

/** A toe height read: 0.05 m flat, 0.12 m pointed. */
const toe = (attitude: IAutoMovieQuaternion): number => (attitude === POINTED ? 0.12 : 0.05);

test("takes the new attitude and lifts the ankle so the toe stays clear", () => {
  const lifted = liftStrikingFootPoint({ ankle: { x: 1, y: 0.08, z: 2 }, rotation: FLAT }, POINTED, toe);
  assert.equal(lifted.rotation, POINTED);
  // Leaving an attitude whose toe reads higher raises the ankle by the difference.
  const raised = liftStrikingFootPoint({ ankle: { x: 1, y: 0.08, z: 2 }, rotation: POINTED }, FLAT, toe);
  assert.deepEqual(raised.ankle, { x: 1, y: 0.08 + (0.12 - 0.05), z: 2 });
  // Leaving one whose toe reads lower never lowers it.
  assert.deepEqual(lifted.ankle, { x: 1, y: 0.08, z: 2 });
});
