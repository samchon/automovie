import assert from "node:assert/strict";
import { test, vi } from "vitest";
import { AutoMovieRenderFormationClip } from "../../index";
import * as THREE from "three";

import { createFormationClipLiteral } from "../test/render/createFormationClipLiteral";

/**
 * `createFormationClipShadowMaterials` gives a tier's cycle a depth and a
 * distance material whose program identity follows the palette material each
 * shadow draw stands for.
 *
 * Scenarios, over a palette [a, b, a] of two distinct materials:
 *
 * 1. Before any draw both projections share the key of identity 0.
 * 2. A draw for b gives the drawn projection identity 1 and asks it to update; the
 *    other projection, which was not drawn, keeps identity 0.
 * 3. A draw for a with the state that b had shares the program of b and asks for
 *    nothing. Only when a brings another alpha test does the projection take the
 *    identity 0, which a keeps however often the palette repeats it.
 *
 */
test("creates shadow materials that follow the formation cycle", (): void => {
  const a: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  const b: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  const shadows: AutoMovieRenderFormationClip.IShadowMaterials =
    AutoMovieRenderFormationClip.createFormationClipShadowMaterials(
      createFormationClipLiteral(),
      [a, b, a],
    );
  function keys(): string[] {
    return [
      shadows.depth.customProgramCacheKey(),
      shadows.distance.customProgramCacheKey(),
    ];
  }
  const [first] = keys();
  assert.deepEqual(keys(), [first, first]);
  const version: number = shadows.depth.version;
  shadows.beforeDraw(shadows.depth, b);
  const [second] = keys();
  assert.notEqual(second, first);
  assert.deepEqual([...keys(), shadows.depth.version],
    [second, first, version + 1],
  );
  shadows.beforeDraw(shadows.depth, a);
  assert.deepEqual([...keys(), shadows.depth.version],
    [second, first, version + 1],
  );
  shadows.depth.alphaTest = 0.5;
  // Three itself raises the version when an alpha test begins.
  const tested: number = shadows.depth.version;
  shadows.beforeDraw(shadows.depth, a);
  assert.deepEqual([...keys(), shadows.depth.version],
    [first, first, tested + 1],
  );
  const reflectSpy = vi.spyOn(Reflect, "get");
  const mapSpy = vi.spyOn(Array.prototype, "map");
  try {
    for (let i: number = 0; i < 6; ++i) shadows.beforeDraw(shadows.depth, a);
    assert.equal(reflectSpy.mock.calls.length, 0);
    assert.equal(mapSpy.mock.calls.length, 0);
  } finally {
    reflectSpy.mockRestore();
    mapSpy.mockRestore();
  }
  shadows.dispose();
  a.dispose();
  b.dispose();
});
