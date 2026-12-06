import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanBindBone,
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanSkeleton,
} from "@automovie/interface";
import { AutoMovieRenderHumanPolygon } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import type * as THREE from "three";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import type { IMotionHumanPerson } from "../../../../tooling/test-runner/src/support/people/IMotionHumanPerson";
import { MOTION_HUMAN_PEOPLE } from "../../../../tooling/test-runner/src/support/people/MOTION_HUMAN_PEOPLE";

/**
 * A chest compression flattens the polygon man's chest front to back about
 * its back, and nothing else moves.
 *
 * On the m-average body at rest, with a 0.05 m compression:
 *
 * 1. Each chest group scales by `(D - c) / D` along the registered frame's +X
 *    (the body's forward) and moves `c / 2` back, `D` the chest ring's
 *    diameter, so the chest's back `x - D / 2` stays and its front comes in
 *    from `x + D / 2` to `x + D / 2 - c`.
 * 2. Every other group keeps unit scale at its placement.
 * 3. A pose without a compression restores the chest to unit scale at its
 *    placement.
 *
 * Positions compare within 1e-12 m, the round-off of a few additions on
 * metre-scale values.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the flattening, the fixed back, the still groups and the restoration.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the real polygon drawing from a prepared body's display and reads its bound groups after `setPose`.
 * @evidence contracts/development/testing.md#independent-expectations The chest's depth is its ring's diameter from the rest bones; a scale about the joint plus a shift of half the compression keeps the back at `x - D / 2` and puts the front at `x + D / 2 - c`.
 */
export function test_render_human_polygon_compression(): void {
  const person: IMotionHumanPerson = MOTION_HUMAN_PEOPLE["m-average"];
  const body: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(person.params, {
      mass: person.mass,
      id: "m-average",
    });
  const rest: Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed"> =
    AutoMovieHumanCanonicalBody.display(body);
  const drawing: AutoMovieRenderHumanPolygon.IDrawing =
    AutoMovieRenderHumanPolygon.build(rest);
  try {
    const chest: IAutoMovieHumanBindBone = rest.bones.find(
      (bone: IAutoMovieHumanBindBone): boolean => bone.bone === "chest",
    )!;
    const placed: IAutoMovieHumanBonePlacement = rest.posed.find(
      (p: IAutoMovieHumanBonePlacement): boolean => p.bone === "chest",
    )!;
    const depth: number = 2 * chest.radius;
    const c: number = 0.05;
    const x: number = placed.position[0];
    const groups: readonly THREE.Object3D[] = drawing.bindings.get("chest")!;

    // 1. The chest flattens about its back.
    drawing.setPose({ posed: rest.posed, compression: c });
    TestValidator.predicate(
      "each chest group keeps its back and brings its front in by the compression",
      groups.length > 0 &&
        groups.every((group: THREE.Object3D): boolean => {
          const scale: number = group.scale.x;
          const back: number = group.position.x - (scale * depth) / 2;
          const front: number = group.position.x + (scale * depth) / 2;
          return (
            nclose(scale, (depth - c) / depth, 1e-12) &&
            group.scale.y === 1 &&
            group.scale.z === 1 &&
            nclose(back, x - depth / 2, 1e-12) &&
            nclose(front, x + depth / 2 - c, 1e-12)
          );
        }),
    );

    // 2. Nothing else moves.
    const still: boolean = [...drawing.bindings].every(
      ([bone, targets]: [string, readonly THREE.Object3D[]]): boolean =>
        bone === "chest" ||
        targets.every(
          (group: THREE.Object3D): boolean =>
            group.scale.x === 1 && group.scale.y === 1 && group.scale.z === 1,
        ),
    );
    TestValidator.predicate("every other group keeps unit scale", still);

    // 3. Restored.
    drawing.setPose({ posed: rest.posed });
    TestValidator.predicate(
      "a pose without a compression restores the chest",
      groups.every(
        (group: THREE.Object3D): boolean =>
          group.scale.x === 1 && nclose(group.position.x, x, 1e-12),
      ),
    );
  } finally {
    drawing.dispose();
  }
}
