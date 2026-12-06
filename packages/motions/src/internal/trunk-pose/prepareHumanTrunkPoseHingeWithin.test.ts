import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanTrunkPoseHingeWithin } from "./prepareHumanTrunkPoseHingeWithin";

describe("prepareHumanTrunkPoseHingeWithin", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry.posture;
  const hinge = prepareHumanTrunkPoseHingeWithin(body, ["right"], "actor", "target")(entry);

  test("needs zero hip hinge when the wrist lies directly within arm reach of the standing shoulder", () => {
    const angle = hinge([
      {
        side: "right",
        point: { x: -0.2, y: body.measure.shoulderHeight - 0.1, z: 0.35 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    ]);
    assert.equal(Math.abs(angle), 0);
  });

  test("computes a strictly positive hinge for a low forward target and refuses an unreachable one", () => {
    const low = hinge([
      {
        side: "right",
        point: { x: -0.2, y: 0.45, z: 0.55 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    ]);
    assert.ok(low > 0 && low <= 120, `low=${low}`);

    assert.throws(
      () =>
        hinge([
          {
            side: "right",
            point: { x: 0, y: 0.2, z: 4.0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        ]),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "reach" &&
        error.axis === "target",
    );
  });
});
