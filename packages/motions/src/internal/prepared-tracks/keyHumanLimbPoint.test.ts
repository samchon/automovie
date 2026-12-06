import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import { keyHumanLimbPoint } from "./keyHumanLimbPoint";

const POINT: IAutoMovieVector3 = { x: 0.3, y: 1.2, z: 0.4 };

/** A limb key of a type, with optional velocities. */
function key(type: IHumanLimbKey["type"], extra: Pick<IHumanLimbKey, "velocity" | "after"> = {}): IHumanLimbKey {
  return {
    type,
    time: 0.5,
    goal: { point: POINT, bend: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    pose: { skeleton: "humanoid", root: null, joints: [] },
    ...extra,
  };
}

test("keys a stop or pass at the goal point", () => {
  for (const type of ["stop", "pass"] as const)
    assert.deepEqual(keyHumanLimbPoint(key(type)), { type, time: 0.5, value: POINT });
});

test("keys a velocity key without a velocity as a pass", () => {
  assert.deepEqual(keyHumanLimbPoint(key("velocity")), { type: "pass", time: 0.5, value: POINT });
});

test("carries the in and out velocities of a velocity key", () => {
  const velocity: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const after: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  assert.deepEqual(keyHumanLimbPoint(key("velocity", { velocity })), {
    type: "velocity",
    time: 0.5,
    value: POINT,
    velocity,
  });
  assert.deepEqual(keyHumanLimbPoint(key("velocity", { velocity, after })), {
    type: "velocity",
    time: 0.5,
    value: POINT,
    velocity,
    after,
  });
});
