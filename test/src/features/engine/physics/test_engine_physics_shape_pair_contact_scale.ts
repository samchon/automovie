import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose, vclose } from "../../internal/predicates";

/**
 * The same box contact has the same relative depth after a binary scale change.
 *
 * Scenarios:
 *
 * 1. Overlap unequal boxes at metre scale and at a scale smaller than the EPA
 *    tolerance formerly imposed by its one-metre floor. The depth comes from
 *    the least overlap axis and the witnesses lie on its opposing faces.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the scale, signed depth and surface witnesses being tested.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public box-pair contact with scaled world poses and dimensions.
 * @evidence contracts/development/testing.md#independent-expectations The three axes require translations of 4, 2.5 and 1.75 scale units to separate the boxes. The closest faces are the upper face of A and lower face of B.
 */
export function test_engine_physics_shape_pair_contact_scale(): void {
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  for (const size of [1, 2 ** -37]) {
    const first: IAutoMoviePhysicalShape.IBox = {
      kind: "box",
      id: "first",
      material: "solid",
      transform: origin,
      halfExtents: { x: 3 * size, y: 2 * size, z: size },
    };
    const second: IAutoMoviePhysicalShape.IBox = {
      ...first,
      id: "second",
      halfExtents: { x: 2 * size, y: size, z: size },
    };
    const contact: IAutoMoviePhysicalShapePairContact =
      AutoMovieEnginePhysics.shapePairContact(
        origin,
        first,
        { ...origin, position: { x: size, y: size / 2, z: size / 4 } },
        second,
      );
    const tolerance: number = size * 1e-12;
    TestValidator.predicate(
      `depth and face witnesses at scale ${size}`,
      nclose(contact.distance, -1.75 * size, tolerance) &&
        vclose(contact.normal, { x: 0, y: 0, z: 1 }, 1e-12) &&
        nclose(contact.pointA.z, size, tolerance) &&
        nclose(contact.pointB.z, -0.75 * size, tolerance),
    );
  }
}
