import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanSurfacePatchTarget } from "./prepareHumanSurfacePatchTarget";

const WORLD_TARGET: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: {
    position: { x: 0, y: 1, z: 0.5 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

describe("prepareHumanSurfacePatchTarget", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});

  test("unwraps a zero offset on a frame target and wraps a non-zero offset", () => {
    assert.equal(
      prepareHumanSurfacePatchTarget(context, {
        of: WORLD_TARGET,
        placement: { type: "offset", up: 0, out: 0 },
      }),
      WORLD_TARGET,
    );
    assert.deepEqual(
      prepareHumanSurfacePatchTarget(context, {
        of: WORLD_TARGET,
        placement: { type: "offset", up: 0.03, out: -0.02 },
      }),
      {
        type: "surfacePatch",
        of: WORLD_TARGET,
        placement: { type: "offset", up: 0.03, out: -0.02 },
      },
    );
  });

  test("refuses negative radii on the named or default axis and collapses zero-radius nearest", () => {
    assert.throws(
      () =>
        prepareHumanSurfacePatchTarget(context, {
          of: WORLD_TARGET,
          placement: { type: "nearest", radius: -0.01, toward: WORLD_TARGET },
          axis: "patch.radius",
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "patch.radius",
    );
    assert.equal(
      prepareHumanSurfacePatchTarget(context, {
        of: WORLD_TARGET,
        placement: { type: "nearest", radius: 0, toward: WORLD_TARGET },
      }),
      WORLD_TARGET,
    );
    assert.deepEqual(
      prepareHumanSurfacePatchTarget(context, {
        of: WORLD_TARGET,
        placement: { type: "nearest", radius: 0.05, toward: WORLD_TARGET },
      }),
      {
        type: "surfacePatch",
        of: WORLD_TARGET,
        placement: { type: "nearest", radius: 0.05, toward: WORLD_TARGET },
      },
    );
  });

  test("resolves a seeded placement into a reproducible offset inside the radius disc", () => {
    const drawn = prepareHumanSurfacePatchTarget(context, {
      of: WORLD_TARGET,
      placement: { type: "seeded", radius: 0.08, series: "hit-patch" },
    });
    assert.equal(drawn.type, "surfacePatch");
    if (drawn.type !== "surfacePatch" || drawn.placement.type !== "offset") return;
    assert.ok(Math.hypot(drawn.placement.up, drawn.placement.out) <= 0.08 + 1e-12);
    assert.deepEqual(
      prepareHumanSurfacePatchTarget(context, {
        of: WORLD_TARGET,
        placement: { type: "seeded", radius: 0.08, series: "hit-patch" },
      }),
      drawn,
    );
  });
});
