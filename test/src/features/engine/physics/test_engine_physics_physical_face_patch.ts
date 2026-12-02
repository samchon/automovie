import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/** A bounded face preserves its vertex merge threshold and empty outline. */
export function test_engine_physics_physical_face_patch(): void {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const face = AutoMovieEnginePhysics.preparePhysicalShapeFaceContact(frame, [
    { x: -1, y: 0, z: -1 },
    { x: 1, y: 0, z: -1 },
    { x: 1, y: 0, z: 1 },
    { x: -1, y: 0, z: 1 },
  ]);
  const pose: IAutoMovieRigidTransform = {
    ...frame,
    position: { x: 0, y: 0.25, z: 0 },
  };
  const halfAtMerge: number = 32 * Number.EPSILON;
  function slab(halfWidth: number): ReturnType<typeof face> {
    return face({
      id: "slab",
      kind: "box",
      material: "wood",
      transform: frame,
      halfExtents: { x: halfWidth, y: 0.125, z: 0.25 },
    });
  }
  const atMerge = slab(halfAtMerge)(pose);
  const aboveMerge = slab(halfAtMerge * (1 + Number.EPSILON))(pose);
  TestValidator.predicate(
    "a width of 64 eps merges each pair, while the next width retains four corners",
    atMerge?.clearance === 0.125 && atMerge.patch?.length === 2 &&
      aboveMerge?.clearance === 0.125 && aboveMerge.patch?.length === 4 &&
      aboveMerge.point.x === 0 && aboveMerge.point.z === 0,
  );
  TestValidator.predicate(
    "the squared comparison preserves clearly separated and coincident pairs",
    slab(halfAtMerge / 2)(pose)?.patch?.length === 2 &&
      slab(halfAtMerge * 2)(pose)?.patch?.length === 4,
  );
  TestValidator.predicate(
    "the same slab outside the bounded face has no witness",
    slab(0.25)({ ...pose, position: { x: 2, y: 0.25, z: 0 } }) === undefined,
  );
}
