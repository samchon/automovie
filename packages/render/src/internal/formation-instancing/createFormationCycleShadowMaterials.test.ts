import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieRenderFormationCycle } from "../../index";
import * as THREE from "three";

import { createFormationCycleLiteral } from "../test/render/createFormationCycleLiteral";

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
 */
test("creates shadow materials that follow the formation cycle", (): void => {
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
  assert.deepEqual(keys(), [first, first]);
  const version: number = shadows.depth.version;
  shadows.beforeDraw(shadows.depth, b);
  const second: string = "automovie-formation-cycle:shadow-palette:1";
  assert.deepEqual([...keys(), shadows.depth.version],
    [second, second, version + 1],
  );
  shadows.beforeDraw(shadows.distance, a);
  assert.deepEqual(keys(), [first, first]);
  shadows.dispose();
  a.dispose();
  b.dispose();
});
