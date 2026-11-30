import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { strict as assert } from "node:assert";

import { placeOverHeadPath } from "../../../../../packages/motions/src/dressing/internal/placeOverHeadPath";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** One degree of bracketing refined by 40 halvings, plus arithmetic rounding. */
const ANGLE_ROUNDING_DEGREES: number = 2e-12;

/** The radius and arc products each contribute rounding of a few ulps. */
const ARC_ROUNDING_METRES: number = 4 * Number.EPSILON;

/**
 * Check over-head terminal angle and continuous approach clearance.
 *
 * Scenarios:
 *
 * 1. A constant 10 mm gap admits the full 60 degree fall. A varying gap caps it at
 *    35.5 degrees, and a constant 9 mm gap admits no angle.
 * 2. Measure a quarter-circle arc around the worn axis and check the zero-angle
 *    result.
 * 3. Admit a safe sweep and a stationary threshold contact. Reject an 8 mm
 *    interior gap even though the distant samples clear 10 mm.
 * 4. Place two presentations on the same nape. A shoulder clearance limits how far
 *    the second loop's front may fall.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases give the angular boundary and identify the continuous gap missed by endpoints.
 * @evidence contracts/development/testing.md#behavioral-verification Explicit gaps exercise the angle and sweep routines. Two paths built on one receiving body are then sampled from presentation to wear.
 * @evidence contracts/development/testing.md#independent-expectations The line `45.5 - degrees` crosses 10 at 35.5 degrees. The quarter arc follows from a 0.3 m radius. The nape's bone and the hand gap's height define the wearing contacts independently of the path.
 */
export async function test_motions_dressing_place_over_head_fall(): Promise<void> {
  assert.equal(
    placeOverHeadPath.settledFall(60, () => 0.01),
    60,
  );
  function gap(degrees: number): number {
    return Math.min(0.025, 0.0455 - 0.001 * degrees);
  }
  const angle: number | undefined = placeOverHeadPath.settledFall(60, gap);
  assert(angle !== undefined && gap(angle) >= 0.01);
  assert(nclose(angle, 35.5, ANGLE_ROUNDING_DEGREES));
  assert.equal(
    placeOverHeadPath.settledFall(60, () => 0.009),
    undefined,
  );

  const front: IAutoMovieVector3 = { x: 0.17, y: 0.18, z: 0.24 };
  const wear: IAutoMovieVector3 = { x: -0.43, y: 0, z: 0 };
  // The in-plane radius is 0.3 m from the 3-4-5 triangle. The axial offset
  // does not turn, so a quarter circle travels 0.15 times pi metres.
  assert(
    nclose(
      placeOverHeadPath.fallArc(front, wear, 90),
      0.15 * Math.PI,
      ARC_ROUNDING_METRES,
    ),
  );
  assert.equal(placeOverHeadPath.fallArc(front, wear, 0), 0);

  // The distance to a plane can have a minimum at one quarter progress.
  // Its change is bounded by the 40 mm path length per unit progress.
  const travel: number = 0.04;
  const sweep =
    (offset: number) =>
    (progress: number): number =>
      offset + travel * Math.abs(progress - 0.25);
  assert(placeOverHeadPath.clearsSweep(sweep(0.012), travel, 0.01));
  assert(sweep(0.008)(0) > 0.01 && sweep(0.008)(0.5) > 0.01);
  assert(!placeOverHeadPath.clearsSweep(sweep(0.008), travel, 0.01));
  assert(placeOverHeadPath.clearsSweep(() => 0.01, 0, 0.01));

  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bones: ReturnType<typeof poseBones> = poseBones(body, {
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  });
  const napeSite = body.surfaces.regions.nape;
  const napeBone = bones.get(napeSite.bone)!;
  const nape: IAutoMovieVector3 = worldPoint(
    { position: napeBone.worldPosition, rotation: napeBone.worldRotation },
    napeSite.point,
  );
  const socket: IAutoMovieVector3 = { x: 0.03, y: 0.01, z: -0.1 };
  const pendant: IAutoMovieVector3 = { x: 0.03, y: 0.01, z: 0.24 };
  const placement: placeOverHeadPath.IPlacement = placeOverHeadPath.prepare({
    wear: socket,
    front: pendant,
    centre: { x: 0.03, y: -0.015, z: 0.08 },
    halfBreadth: 0.2,
    body,
    bones,
    clearance: 0.02,
  });
  const first: IAutoMovieRigidTransform = {
    position: { x: 0.45, y: 1.2, z: 0.25 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const second: IAutoMovieRigidTransform = {
    ...first,
    position: { ...first.position, y: 1.4 },
  };
  const free: placeOverHeadPath.IPath = placement.path(first);
  const limited: placeOverHeadPath.IPath = placement.path(second, {
    shoulders: (frame) => 0.01 + worldPoint(frame, pendant).y - (nape.y - 0.05),
  });
  const frontLimit: number = nape.y - 0.05;
  const freeEnd: IAutoMovieRigidTransform = free.at(1);
  const limitedEnd: IAutoMovieRigidTransform = limited.at(1);
  assert(vclose(limited.at(0).position, second.position, 1e-12));
  assert(vclose(worldPoint(limitedEnd, socket), nape, 1e-12));
  assert(nclose(worldPoint(limitedEnd, pendant).y, frontLimit, 1e-12));
  assert(vclose(free.at(0).position, first.position, 1e-12));
  assert(vclose(worldPoint(freeEnd, socket), nape, 1e-12));
  assert(worldPoint(freeEnd, pendant).y < frontLimit);
}

/** Place a contact declared in the item's local frame. */
function worldPoint(
  frame: IAutoMovieRigidTransform,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, local),
  );
}
