import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanLimbGoalClear } from "../../../../../packages/motions/src/posture/internal/humanLimbGoalClear";
import { nclose } from "../../internal/nclose";

/**
 * A limb goal's clearance grows the colliders it keeps the arm clear of, so
 * the planner's own gap holds that much farther out.
 *
 * With a clearance of 0.05 m:
 *
 * 1. A goal without a clearance returns its sets by identity.
 * 2. A sphere's distance to probes around it falls by exactly 0.05 m.
 * 3. A box's and a hull's distance to the same probes falls by at least
 *    0.05 m: the grown shape contains the shape's sum with a 0.05 m ball.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the identity, the exact sphere and the containing box and hull.
 * @evidence contracts/development/testing.md#behavioral-verification Grows a goal's colliders through the helper and measures them with the engine's pair distance.
 * @evidence contracts/development/testing.md#independent-expectations A ball's sum with a ball is the radii's sum, and containment is read as a distance falling by at least the clearance.
 */
export function test_motions_authoring_clearance_grown(): void {
  const identity = AutoMovieEngineQuaternion.identity();
  const at: IAutoMovieRigidTransform = {
    position: { x: 0, y: 1, z: 0 },
    rotation: identity,
  };
  const local: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: identity,
  };
  const shapes: IAutoMoviePhysicalShape[] = [
    { id: "s", material: "m", transform: local, kind: "sphere", radius: 0.1 },
    {
      id: "b",
      material: "m",
      transform: local,
      kind: "box",
      halfExtents: { x: 0.2, y: 0.1, z: 0.05 },
    },
    {
      id: "h",
      material: "m",
      transform: local,
      kind: "hull",
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0.3, y: 0, z: 0 },
        { x: 0, y: 0.2, z: 0 },
        { x: 0, y: 0, z: 0.1 },
      ],
    },
  ];
  const placed: IAutoMovieMotionHumanColliders.IPlaced = {
    bone: "chest",
    pose: at,
    shapes,
  };
  const bare: IAutoMovieHumanLimbGoal = {
    point: { x: 0, y: 0, z: 0 },
    bend: { x: 0, y: 0, z: 0 },
    clear: [placed],
  };
  TestValidator.predicate(
    "a goal without clearance returns its set by identity",
    humanLimbGoalClear.clear(bare) === bare.clear,
  );
  const grown = humanLimbGoalClear.clear({ ...bare, clearance: 0.05 })[0]!;
  const probe: IAutoMoviePhysicalShape = {
    id: "p",
    material: "m",
    transform: local,
    kind: "sphere",
    radius: 0.001,
  };
  const probes = [
    { x: 0.6, y: 1, z: 0 },
    { x: 0, y: 1.5, z: 0 },
    { x: 0.3, y: 1.3, z: 0.4 },
    { x: -0.4, y: 0.7, z: -0.3 },
  ];
  function distance(shape: IAutoMoviePhysicalShape, p: (typeof probes)[number]): number {
    return AutoMovieEnginePhysics.physicalShapePairDistance(
      at,
      shape,
      { position: p, rotation: identity },
      probe,
    );
  }
  TestValidator.predicate(
    "a sphere's distance falls by exactly the clearance",
    probes.every((p) => nclose(distance(shapes[0]!, p) - distance(grown.shapes[0]!, p), 0.05)),
  );
  TestValidator.predicate(
    "a box's and a hull's distance falls by at least the clearance",
    [1, 2].every((i) =>
      probes.every(
        (p) => distance(shapes[i]!, p) - distance(grown.shapes[i]!, p) >= 0.05 - 1e-9,
      ),
    ),
  );
}
