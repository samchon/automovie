import type { IAutoMovieFilmLook } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IFilmResponseStage } from "./IFilmResponseStage";
import { createFilmResponseStage } from "./createFilmResponseStage";
import { disposeFilmResponseStage } from "./disposeFilmResponseStage";
import { prepareFilmLook } from "./prepareFilmLook";

const LOOK: IAutoMovieFilmLook = {
  input: { minimum: -8, maximum: 4 },
  curves: { size: 1500, values: Array.from({ length: 4500 }, (_: unknown, at: number): number => at) },
  lattice: { size: 2, maximum: { r: 2, g: 3, b: 4 }, values: Array.from({ length: 24 }, (_: unknown, at: number): number => at) },
};

describe("prepareFilmLook", (): void => {
  test("takes the size and the stops of the table of each cut", (): void => {
    const stage = createFilmResponseStage();
    const table: IAutoMovieFilmLook = { curves: { size: 2, values: [0, 0, 0, 1, 1, 1] }, input: { minimum: -126, maximum: -122 } };
    try {
      const read = [table, LOOK, table].map((look) => {
        prepareFilmLook(stage, look);
        const { uLook, uCurves, uLookStops } = stage.final.uniforms;
        return [uLook!.value, uCurves!.value, ...(uLookStops!.value as THREE.Vector2)];
      });
      assert.deepEqual(read, [[2, 2, -126, -122], [2, 1500, -8, 4], [2, 2, -126, -122]]);
    } finally {
      disposeFilmResponseStage(stage);
    }
  });

  test("holds each table with its entries in order and its range beside it", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    const uniforms: Record<string, THREE.IUniform> = stage.final.uniforms;
    prepareFilmLook(stage, LOOK);
    assert.deepEqual([uniforms.uLook!.value, uniforms.uCurves!.value, uniforms.uLattice!.value], [2, 1500, 2]);
    assert.deepEqual((uniforms.uLookStops!.value as THREE.Vector2).toArray(), [-8, 4]);
    assert.deepEqual((uniforms.uLatticeMaximum!.value as THREE.Vector3).toArray(), [2, 3, 4]);
    const curves: THREE.DataTexture = uniforms.tCurves!.value as THREE.DataTexture;
    assert.deepEqual([curves.image.width, curves.image.height], [1024, 2]);
    assert.deepEqual(Array.from((curves.image.data as Float32Array).subarray(4 * 1499, 4 * 1499 + 3)), [4497, 4498, 4499]);
    const lattice: THREE.Data3DTexture = uniforms.tLattice!.value as THREE.Data3DTexture;
    assert.deepEqual(Array.from((lattice.image.data as Float32Array).subarray(28, 31)), [21, 22, 23]);
    assert.equal(lattice.magFilter, THREE.NearestFilter);
  });

  test("keeps the textures while the look stays and releases them with another look or the stage", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    prepareFilmLook(stage, LOOK);
    const held: THREE.Data3DTexture = stage.look!.lattice!;
    let released: number = 0;
    held.addEventListener("dispose", (): void => void ++released);
    prepareFilmLook(stage, undefined);
    assert.equal(stage.final.uniforms.uLook!.value, 0);
    prepareFilmLook(stage, LOOK);
    assert.equal(stage.look!.lattice, held);
    prepareFilmLook(stage, { input: "picture", curves: { size: 2, values: [0, 0, 0, 1, 1, 1] } });
    assert.equal(released, 1);
    assert.deepEqual([stage.final.uniforms.uLook!.value, stage.final.uniforms.uLattice!.value], [1, 0]);
    disposeFilmResponseStage(stage);
    assert.equal(stage.look, null);
  });

  test("refuses a look with a fault", (): void => {
    assert.throws((): void => prepareFilmLook(createFilmResponseStage(), { input: "picture" }), /neither/);
  });
});
