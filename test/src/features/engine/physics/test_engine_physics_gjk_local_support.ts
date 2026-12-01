import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * `AutoMovieEnginePhysics.physicalShapeGjkSupport` reads a placed shape's
 * support in its own frame, and the witness query on two such supports gives
 * the shapes' distance.
 *
 * Scenarios:
 *
 * 1. A unit box (half extents 0.5 m) at the origin supports direction (1, 1, 1)
 *    at its corner (0.5, 0.5, 0.5).
 * 2. Two unit boxes 3 m apart along X stand 2 m apart.
 * 3. Both boxes turned 30 degrees about Y as one rigid body keep that distance.
 * 4. A capsule of radius 0.1 and half length 0.4 along Y supports +Y at its
 *    top, 0.5 m up.
 */
export function test_engine_physics_gjk_local_support(): void {
  const box: IAutoMoviePhysicalShape = {
    id: "box",
    kind: "box",
    halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  } as IAutoMoviePhysicalShape;
  function at(x: number, turn: IAutoMovieQuaternion): IAutoMovieRigidTransform {
    return {
      position: AutoMovieEngineQuaternion.rotateVector(turn, { x, y: 0, z: 0 }),
      rotation: turn,
    };
  }
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

  // 1.
  const corner = AutoMovieEnginePhysics.physicalShapeGjkSupport(
    at(0, identity),
    box,
  )({ x: 1, y: 1, z: 1 });
  TestValidator.predicate(
    "a box supports a diagonal at its corner",
    corner.x === 0.5 && corner.y === 0.5 && corner.z === 0.5,
  );

  // 2. and 3.
  function apart(turn: IAutoMovieQuaternion): number {
    return AutoMovieEnginePhysics.physicalShapeGjkWitness(
      AutoMovieEnginePhysics.physicalShapeGjkSupport(at(0, turn), box),
      AutoMovieEnginePhysics.physicalShapeGjkSupport(at(3, turn), box),
      1e-9,
    ).distance;
  }
  TestValidator.predicate(
    "two unit boxes 3 m apart stand 2 m apart, turned or not",
    Math.abs(apart(identity) - 2) <= 1e-9 &&
      Math.abs(
        apart(AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 30)) -
          2,
      ) <= 1e-9,
  );

  // 4.
  const capsule: IAutoMoviePhysicalShape = {
    id: "capsule",
    kind: "capsule",
    radius: 0.1,
    halfLength: 0.4,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  } as IAutoMoviePhysicalShape;
  const top = AutoMovieEnginePhysics.physicalShapeGjkSupport(
    at(0, identity),
    capsule,
  )({ x: 0, y: 1, z: 0 });
  TestValidator.predicate(
    "a capsule supports +Y at its top",
    Math.abs(top.y - 0.5) <= 1e-12 && top.x === 0 && top.z === 0,
  );
}
