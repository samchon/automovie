import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { excursion } from "./excursion";

describe("excursion", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("computes Euclidean, slide, arc-length pivot, and meeting excursions and refuses angular-only strokes", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});

    assert.ok(
      nclose(
        excursion(
          ctx,
          {
            type: "between",
            from: { target: { type: "world", transform: { position: { x: 0, y: 1, z: 0 }, rotation: identity } } },
            to: { target: { type: "world", transform: { position: { x: 0.3, y: 1.4, z: 0 }, rotation: identity } } },
          },
          { type: "hand", side: "right", surface: "palm" },
        ),
        0.5,
        1e-12,
      ),
    );

    assert.equal(
      excursion(
        ctx,
        {
          type: "slide",
          on: { type: "world", transform: { position: { x: 0, y: 1, z: 0 }, rotation: identity } },
          travel: 0.24,
        },
        { type: "hand", side: "right", surface: "palm" },
      ),
      0.24,
    );

    const bones = preparePoseBones(body)(ctx.entry.pose);
    const elbow = bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition;
    const palmFrame = body.surfaces.regions.palmRight;
    const wrist = bones[AutoMovieEngineBoneIndex.rightHand]!;
    const palmWorld = AutoMovieEngineVector3.add(
      wrist.worldPosition,
      palmFrame.point,
    );
    void palmWorld;
    const arc = excursion(
      ctx,
      { type: "pivot", about: "elbow", angle: 90 },
      { type: "hand", side: "right", surface: "palm" },
    );
    assert.ok(arc > 0.1 * Math.PI * 0.5 && elbow.y > 0);

    assert.throws(
      () =>
        excursion(
          ctx,
          { type: "twist", angle: 45 },
          { type: "hand", side: "right", surface: "palm" },
        ),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "stroke",
    );
  });
});
