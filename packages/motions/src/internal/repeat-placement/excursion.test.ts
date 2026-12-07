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

    const palm = { type: "hand" as const, side: "right" as const, surface: "palm" as const };
    assert.ok(
      nclose(
        excursion(
          ctx,
          {
            type: "between",
            from: { effector: palm, target: { type: "world", transform: { position: { x: 0, y: 1, z: 0 }, rotation: identity } } },
            to: { effector: palm, target: { type: "world", transform: { position: { x: 0.3, y: 1.4, z: 0 }, rotation: identity } } },
          },
          palm,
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
          goal: { type: "world", transform: { position: { x: 0, y: 1, z: 0 }, rotation: identity } },
          along: { x: 1, y: 0, z: 0 },
          travel: 0.24,
        },
        palm,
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
      {
        type: "pivot",
        goal: { type: "world", transform: { position: { x: 0, y: 1, z: 0.4 }, rotation: identity } },
        about: "elbow",
        angle: 90,
      },
      palm,
    );
    assert.ok(arc > 0.1 * Math.PI * 0.5 && elbow.y > 0);

    assert.throws(
      () =>
        excursion(
          ctx,
          { type: "twist", effector: palm, angle: 45 },
          palm,
        ),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "stroke",
    );
  });
});
