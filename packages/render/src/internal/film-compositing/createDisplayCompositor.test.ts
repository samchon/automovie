import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDisplayCompositor } from "./createDisplayCompositor";
import type { IDisplayCompositor } from "./IDisplayCompositor";

describe("createDisplayCompositor", (): void => {
  test("opens three display copies at the extent and a quad mixing the two sources", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(8, 4);
    assert.deepEqual([compositor.width, compositor.height], [8, 4]);
    for (const copy of [...compositor.sources, compositor.backing])
      assert.deepEqual([copy.image.width, copy.image.height], [8, 4]);
    assert.notEqual(compositor.sources[0], compositor.sources[1]);
    const uniforms: Record<string, THREE.IUniform> = compositor.material.uniforms;
    assert.equal(uniforms.outgoing?.value, compositor.sources[0]);
    assert.equal(uniforms.incoming?.value, compositor.sources[1]);
    assert.equal(compositor.material.toneMapped, false);
    assert.equal(compositor.material.blending, THREE.NoBlending);
    const [quad] = compositor.scene.children;
    assert.ok(quad instanceof THREE.Mesh);
    assert.equal(quad.geometry, compositor.geometry);
    assert.equal(quad.material, compositor.material);
    assert.deepEqual([compositor.disposed, compositor.disposalFailure, compositor.resizing], [false, undefined, undefined]);
  });

  test("refuses an extent that is not positive", (): void => {
    for (const [width, height] of [[0, 4], [8, -1]] as const)
      assert.throws(() => createDisplayCompositor(width, height), /positive integer drawing-buffer dimensions/);
  });
});
