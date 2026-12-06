import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IKey } from "./IKey";
import { resting } from "./resting";

const posture = { root: { x: 0, y: 0.9, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} } as IAutoMovieMotionHumanPosture;
const key = (time: number, at: IAutoMovieMotionHumanPosture = posture) => ({ time, posture: at }) as unknown as IKey;

test("writes one stationary posture, read at the first key, across a span between the same posture", () => {
  let calls: number = 0;
  const write = (_share: number, time: number): IAutoMovieMotionHumanPosture => ({ ...posture, yaw: time + ++calls });
  const interval = resting(key(2), key(3), write);
  const first = interval.write(0.3, 2.4);
  assert.equal(interval.write(0.9, 2.9), first);
  assert.equal(first.yaw, 3);
  assert.equal(calls, 1);
});

test("keeps the writer between different postures", () => {
  const write = (): IAutoMovieMotionHumanPosture => posture;
  assert.equal(resting(key(0), key(1, { ...posture }), write).write, write);
});
