import { AutoMovieArchetypeWall } from "../../../../archetypes/src/index";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanFrame as Frame,
  AutoMovieMotionHumanObject as MotionObject,
} from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../../test/src/features/internal/vclose";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * Keep the toe's coordinate along a stock wall's actual face.
 *
 * Scenarios:
 * 1. A wall faces back toward an elevated approach. The face point uses the
 *    displayed left toe's width coordinate, the along offset and sill height.
 * 2. Points above and beside the finite wall are refused.
 *
 */
export async function test_motions_authoring_frame_wall(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const wall: IAutoMovieMotionHumanProp = MotionObject.prop(
    "wall",
    AutoMovieArchetypeWall.create({
      kind: "low",
      height: 0.8,
      length: 2,
      thickness: 0.3,
    }),
    { at: { x: 0, y: 0.4, z: 2 }, yaw: 180, fixed: true },
  );
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      at: { x: 0, y: 0.4, z: 0 },
      props: [wall],
    },
  );
  const toe: IAutoMovieVector3 = Frame.prepareAt(context, {
    target: { type: "link", link: "leftToes" },
  })(0).position;
  const request: IAutoMovieMotionHumanFrame.IWallProps = {
    wall: "wall",
    side: "left",
    height: 0.5,
    along: 0.2,
    time: 0,
  };
  const result = AutoMovieMotionHumanRefusal.unwrap(
    Frame.wall(context, request),
  ).frame;
  assert.ok(
    nclose(result.position.x, toe.x - 0.2) && nclose(result.position.z, 1.85),
    "toe's coordinate on the front face",
  );
  assert.ok(
    nclose(result.position.y, 0.9, AutoMovieEngineFilmTolerance.REFINEMENT),
    "height above the planted floor",
  );
  assert.ok(
    vclose(axis(result, UP), { x: 0, y: 0, z: -1 }) &&
    vclose(axis(result, FORWARD), UP),
    "bearing frame faces out and up",
  );
  failure(
    "above the wall",
    Frame.wall(context, { ...request, height: 0.81 }),
    "reach",
    "height",
  );
  failure(
    "beside the wall",
    Frame.wall(context, { ...request, along: 2 }),
    "reach",
    "height",
  );
  failure(
    "absent wall",
    Frame.wall(context, { ...request, wall: "absent" }),
    "participant",
    "wall",
  );
}

/** Read a frame axis in the world for a direction assertion. */
function axis(frame: IAutoMovieRigidTransform, local: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.rotation, local);
}

/** Assert the reported reason class and blamed input. */
function failure(
  label: string,
  result: IAutoMovieMotionHumanFrame.IPlaceResult,
  kind: "participant" | "affordance" | "reach",
  name: string,
): void {
  assert.ok(!result.success && result.kind === kind && result.axis === name, label);
}
