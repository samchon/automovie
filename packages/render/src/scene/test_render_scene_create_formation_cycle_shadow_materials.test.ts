import { AutoMovieRenderFormationCycle } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { createFormationCycleLiteral } from "../../../../tooling/test-runner/src/support/render/createFormationCycleLiteral";

/**
 * `createFormationCycleShadowMaterials` gives a tier's cycle a depth and a
 * distance material whose program identity follows the palette material each
 * shadow draw stands for.
 *
 * Scenarios, over a palette [a, b, a] of two distinct materials:
 *
 * 1. Before any draw both projections share the key of identity 0,
 *    `automovie-formation-cycle:shadow-palette:0`.
 * 2. A draw for b selects identity 1 and asks the drawn material to update; a draw
 *    for a returns both keys to identity 0, the identity a keeps however often
 *    the palette repeats it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names depth and distance keys, native update on palette change and repeated palette identity.
 * @evidence contracts/development/testing.md#behavioral-verification Creates native shadow materials for a literal cycle and a palette of two repeated object identities. Simulates the native draw callbacks for each material and reads both program keys and the version change.
 * @evidence contracts/development/testing.md#independent-expectations Palette [a, b, a] assigns the same identity to every a and a distinct identity to b. Both shadow keys start at 0, change to 1 for b and return to 0 for a.
 */
export function test_render_scene_create_formation_cycle_shadow_materials(): void {
  const a: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  const b: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  const shadows: AutoMovieRenderFormationCycle.IShadowMaterials =
    AutoMovieRenderFormationCycle.createFormationCycleShadowMaterials(
      createFormationCycleLiteral(),
      [a, b, a],
    );
  function keys(): string[] {
    return [
      shadows.depth.customProgramCacheKey(),
      shadows.distance.customProgramCacheKey(),
    ];
  }
  const first: string = "automovie-formation-cycle:shadow-palette:0";
  TestValidator.equals("before any draw", keys(), [first, first]);
  const version: number = shadows.depth.version;
  shadows.beforeDraw(shadows.depth, b);
  const second: string = "automovie-formation-cycle:shadow-palette:1";
  TestValidator.equals(
    "a draw for b",
    [...keys(), shadows.depth.version],
    [second, second, version + 1],
  );
  shadows.beforeDraw(shadows.distance, a);
  TestValidator.equals("a draw for a", keys(), [first, first]);
  shadows.dispose();
  a.dispose();
  b.dispose();
}
