import { AutoMovieArchetypeDoor } from "../../../../archetypes/src/index";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionObstacleAperture,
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

const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * Read the stock door aperture on each side of a staged wall.
 *
 * Scenarios:
 * 1. The sill's height and clear dimensions come from the door. An approach
 *    from each side swaps the sill frames and reverses their heading.
 * 2. Missing obstacles, unknown ids and ambiguous names return typed failures.
 *
 */
export async function test_motions_authoring_frame_doorway(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const stock = AutoMovieArchetypeDoor.create();
  const aperture: IAutoMovieMotionObstacleAperture = MotionObject.prepareApertures(stock)(
    {
      at: { x: 0, y: 0.15, z: 2 },
      yaw: 0,
      fixed: true,
    },
  )[0]!;
  const obstacle: IAutoMovieMotionHumanObstacle = {
    subject: "entry",
    footprint: [
      { x: -2, y: 0, z: 1.8 },
      { x: 2, y: 0, z: 1.8 },
      { x: 2, y: 0, z: 2.2 },
      { x: -2, y: 0, z: 2.2 },
    ],
    bottom: 0,
    top: 3,
    apertures: [aperture],
  };
  function approach(z: number): IAutoMovieMotionHumanActionContext {
    return {
      ...motionActionContext(body, {}, { at: { x: 0, y: 0, z } }),
      obstacles: () => [obstacle],
    };
  }
  const fromNear: IAutoMovieMotionHumanActionContext = approach(0);
  const a = AutoMovieMotionHumanRefusal.unwrap(
    Frame.doorway(fromNear, { obstacle: "entry" }),
  );
  const b = AutoMovieMotionHumanRefusal.unwrap(
    Frame.doorway(approach(4), { obstacle: "entry" }),
  );
  assert.ok(
    nclose(a.width, aperture.width) &&
    nclose(a.height, aperture.height) &&
    vclose(a.near.position, { x: aperture.at.x, y: 0.15, z: 1.8 }) &&
    vclose(a.far.position, { x: aperture.at.x, y: 0.15, z: 2.2 }),
    "opening dimensions and elevated sill",
  );
  assert.ok(
    vclose(b.near.position, a.far.position) &&
    vclose(b.far.position, a.near.position) &&
    vclose(axis(a.near, FORWARD), FORWARD) &&
    vclose(axis(b.far, FORWARD), { x: 0, y: 0, z: -1 }),
    "reverse approach swaps near and far",
  );
  const ambiguous: IAutoMovieMotionHumanActionContext = {
    ...fromNear,
    obstacles: () => [
      { ...obstacle, apertures: [aperture, { ...aperture, id: "side" }] },
    ],
  };
  const found = AutoMovieMotionHumanRefusal.unwrap(
    Frame.doorway(ambiguous, {
      obstacle: "entry",
      aperture: "side",
    }),
  );
  assert.ok(vclose(found.near.position, a.near.position), "name disambiguates");
  failure(
    "absent obstacle",
    Frame.doorway(fromNear, { obstacle: "missing" }),
    "participant",
    "obstacle",
  );
  failure(
    "absent aperture",
    Frame.doorway(fromNear, { obstacle: "entry", aperture: "missing" }),
    "affordance",
    "aperture",
  );
  failure(
    "ambiguous aperture",
    Frame.doorway(ambiguous, { obstacle: "entry" }),
    "affordance",
    "aperture",
  );
}

/** Read a frame axis in the world for a direction assertion. */
function axis(frame: IAutoMovieRigidTransform, local: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.rotation, local);
}

/** Assert the reported reason class and blamed input. */
function failure(
  label: string,
  result: IAutoMovieMotionHumanFrame.IDoorwayResult,
  kind: "participant" | "affordance" | "reach",
  name: string,
): void {
  assert.ok(!result.success && result.kind === kind && result.axis === name, label);
}
