import {
  AutoMovieArchetypeDeck,
  AutoMovieArchetypeWall,
} from "../../../../archetypes/src/index";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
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
import { vclose } from "../../../../../test/src/features/internal/vclose";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * Read a heel beyond a low wall and across a gap onto an elevated deck.
 *
 * Scenarios:
 * 1. The stock wall's far collider extent determines the default floor
 *    landing. A rotated approach measures along its own heading.
 * 2. Across a gap, the stock landing deck sets the height and near edge.
 *    Exact foot room is admitted. A larger clearance and an absent deck fail.
 *
 */
export async function test_motions_authoring_frame_beyond(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const wall: IAutoMovieMotionHumanProp = MotionObject.prop(
    "wall",
    AutoMovieArchetypeWall.create({
      kind: "low",
      height: 0.8,
      length: 2,
      thickness: 0.3,
    }),
    { at: { x: 2, y: 0, z: 0 }, yaw: 90, fixed: true },
  );
  const approach: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { yaw: 90, props: [wall] },
  );
  const ground = AutoMovieMotionHumanRefusal.unwrap(
    Frame.beyond(approach, { obstacle: "wall" }),
  ).frame;
  assert.ok(
    vclose(ground.position, { x: 2.25, y: 0, z: 0 }) &&
    vclose(axis(ground, FORWARD), { x: 1, y: 0, z: 0 }),
    "floor landing beyond the far face",
  );
  const deck = AutoMovieArchetypeDeck.create({ length: 2, beam: 1.4 });
  const from: IAutoMovieMotionHumanProp = MotionObject.prop("from", deck, {
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    fixed: true,
  });
  const to: IAutoMovieMotionHumanProp = MotionObject.prop("to", deck, {
    at: { x: 0, y: 0.5, z: 3 },
    yaw: 0,
    fixed: true,
  });
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [from, to] },
  );
  const request: IAutoMovieMotionHumanFrame.IBeyondProps = {
    obstacle: "from",
    landing: "to",
  };
  const gap = AutoMovieMotionHumanRefusal.unwrap(
    Frame.beyond(context, request),
  ).frame;
  assert.ok(
    vclose(gap.position, { x: 0, y: 0.5, z: 2.1 }) &&
    vclose(axis(gap, UP), UP),
    "elevated landing beyond the near edge",
  );
  const clearance: number = 2 - body.measure.footLength;
  const edge = AutoMovieMotionHumanRefusal.unwrap(
    Frame.beyond(context, { ...request, clearance }),
  ).frame;
  assert.ok(
    vclose(edge.position, { x: 0, y: 0.5, z: 4 - body.measure.footLength }),
    "one foot length fits at the far edge",
  );
  failure(
    "past the deck's available room",
    Frame.beyond(context, { ...request, clearance: clearance + 0.01 }),
    "reach",
    "clearance",
  );
  failure(
    "absent landing",
    Frame.beyond(context, { ...request, landing: "missing" }),
    "participant",
    "landing",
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
