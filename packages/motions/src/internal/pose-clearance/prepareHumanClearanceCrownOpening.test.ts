import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanClearanceCrownOpening } from "./prepareHumanClearanceCrownOpening";

test("requires no duck when the authored top clears every crown sample", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const fraction: (second: number) => number = prepareHumanClearanceCrownOpening({
    body,
    position: { x: 0, y: 0, z: 0 },
    out: { x: 0, y: 0, z: 1 },
    top: 10,
    outside: 0.1,
    end: 4,
    samples: 4,
    lead: 0.5,
    read: () => uprightAt(-1),
    bow: () => assert.fail("no bow is needed below the ceiling"),
    refuse: () => assert.fail("no crown sample reaches the ceiling"),
  });

  assert.deepEqual([-1, 0, 2, 4, 5].map(fraction), [0, 0, 0, 0, 0]);
});

test("refuses at the first blocked sample inside the opening", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const seconds: number[] = [];
  const blocked = new Error("blocked crown");

  assert.throws(
    () => prepareHumanClearanceCrownOpening({
      body,
      position: { x: 0, y: 0, z: 0 },
      out: { x: 0, y: 0, z: 1 },
      top: -1,
      outside: 0.1,
      end: 4,
      samples: 4,
      lead: 0.5,
      read: (second: number): IAutoMovieMotionHumanPosture => {
        seconds.push(second);
        return uprightAt(second < 2 ? 2 : -1);
      },
      bow: (posture: IAutoMovieMotionHumanPosture) => () => posture,
      refuse: (second: number, excess: number): never => {
        assert.equal(second, 2);
        assert.ok(excess > 1);
        throw blocked;
      },
    }),
    (error: unknown): boolean => error === blocked,
  );
  assert.deepEqual(seconds, [0, 1, 2]);
});

function uprightAt(z: number): IAutoMovieMotionHumanPosture {
  return {
    root: { x: 0, y: 0, z },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
}
