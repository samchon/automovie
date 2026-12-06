import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../../test/src/support/motions/preparedMotion";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanLaunchBeneath } from "./prepareHumanLaunchBeneath";

describe("prepareHumanLaunchBeneath", () => {
  test("copies only the launching arm and hand entry joints when an inherited carrying grip ends at a future launch, and returns undefined otherwise", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const baseContext: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { holds: { right: "ball" } },
    );
    const context: IAutoMovieMotionHumanActionContext = {
      ...baseContext,
      entry: {
        ...baseContext.entry,
        pose: {
          ...baseContext.entry.pose,
          joints: [
            { bone: "rightUpperArm", flexion: 25, abduction: -10, twist: 5 },
            { bone: "rightIndexProximal", flexion: 45, abduction: 0, twist: 0 },
            { bone: "leftUpperArm", flexion: 30, abduction: 0, twist: 0 },
            { bone: "spine", flexion: 12, abduction: 0, twist: 0 },
          ],
        },
      },
    };
    const baseMotion: IAutoMovieMotionHumanPrepared = preparedMotion.of([]);
    const motion: IAutoMovieMotionHumanPrepared = {
      ...baseMotion,
      contacts: [
        {
          part: "rightHand",
          kind: "grip",
          support: { kind: "prop", subject: "ball", carries: true },
          start: 0,
          end: 0.5,
        },
      ],
      launches: [
        {
          prop: "ball",
          time: 0.5,
          point: { x: 0.2, y: 1.3, z: 0.4 },
          touching: ["right"],
          velocity: { x: 0, y: 3, z: 4 },
        },
      ],
    };

    const active: IAutoMovieMotionHumanPosture | undefined =
      prepareHumanLaunchBeneath({
        context,
        entryTime: 2.25,
        offset: 2.0,
        motion,
      });
    assert.ok(active !== undefined);
    assert.deepEqual(active.joints.rightUpperArm, [25, -10, 5]);
    assert.deepEqual(active.joints.rightIndexProximal, [45, 0, 0]);
    assert.equal(active.joints.leftUpperArm, undefined);
    assert.equal(active.joints.spine, undefined);

    assert.equal(
      prepareHumanLaunchBeneath({
        context,
        entryTime: 2.5,
        offset: 2.0,
        motion,
      }),
      undefined,
    );
    assert.equal(
      prepareHumanLaunchBeneath({
        context,
        entryTime: 2.25,
        offset: 2.0,
        motion: baseMotion,
      }),
      undefined,
    );
  });
});
