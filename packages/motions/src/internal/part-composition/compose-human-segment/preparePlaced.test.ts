import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanBody } from "../../../body/AutoMovieMotionHumanBody";
import { preparePlaced } from "./preparePlaced";

test("preparePlaced", async (t) => {
  const body = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.9, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { head: [5, 0, 0] },
    limbs: {},
  };
  function writer(
    placed: IAutoMovieMotionHumanPreparedPosture["placed"],
  ): IAutoMovieMotionHumanPreparedTrack {
    return {
      type: "posture",
      name: "stand",
      slot: 0,
      over: false,
      channels: [],
      driven: [],
      start: 0,
      end: 2,
      read: (): never => {
        throw new Error("placing reads no posture");
      },
      ...(placed === undefined ? {} : { placed }),
    };
  }

  await t.test("writes each placed pose last, on the action's own clock", () => {
    const seconds: number[] = [];
    const write = preparePlaced({ context: { body }, offset: 1 }, [
      writer((t: number, pose: IAutoMoviePose): IAutoMoviePose => {
        seconds.push(t);
        assert.equal(pose.root!.translation.y, 0.9);
        return {
          skeleton: pose.skeleton,
          root: null,
          joints: [{ bone: "head", flexion: 12, abduction: null, twist: null }],
        };
      }),
      writer(() => undefined),
    ], body)!;
    const shown = write(1.25, posture);
    assert.deepEqual(seconds, [0.25]);
    assert.deepEqual(shown.joints.head, [12, 0, 0]);
    assert.deepEqual(shown.root, posture.root);
  });

  await t.test("writes nothing without a placed pose", () => {
    assert.equal(
      preparePlaced({ context: { body }, offset: 1 }, [writer(undefined)], body),
      undefined,
    );
  });

  await t.test("writes nothing on a body narrowed from the action's own", () => {
    const narrowed = AutoMovieMotionHumanBody.narrow(body, {
      head: {
        flexion: { minimum: -10, maximum: 10 },
        abduction: { minimum: -10, maximum: 10 },
        twist: { minimum: -10, maximum: 10 },
      },
    });
    assert.equal(
      preparePlaced(
        { context: { body }, offset: 1 },
        [writer(() => ({ skeleton: "human", root: null, joints: [] }))],
        narrowed,
      ),
      undefined,
    );
  });
});
