import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { installSoftShadows } from "./installSoftShadows";
import { withFilmSample } from "./withFilmSample";

test("tells every material the sample that is drawn, and takes it back when the drawing fails", (): void => {
  installSoftShadows();
  // three.js copies the uniforms of a program once for each material.
  const copies: readonly Float32Array[] = [THREE.ShaderLib.physical, THREE.ShaderLib.lambert, THREE.ShaderLib.shadow]
    .map(({ uniforms }): Float32Array => THREE.UniformsUtils.clone(uniforms).automovieFilmSample.value);
  const read = (): number[][] => copies.map((copy): number[] => [...copy]);
  assert.throws((): void => withFilmSample(3, 16, (): void => {
    assert.deepEqual(read(), [[3, 16], [3, 16], [3, 16]]);
    throw new Error("no picture");
  }), /no picture/u);
  assert.deepEqual(read(), [[0, 1], [0, 1], [0, 1]]);
});
