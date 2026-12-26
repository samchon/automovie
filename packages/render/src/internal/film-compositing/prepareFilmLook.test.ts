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
  test("the final program keeps the dark end of an admitted stop table addressable across cuts", (): void => {
    const stage = createFilmResponseStage();
    const curves = { size: 2, values: [0, 0, 0, 1, 1, 1] };
    try {
      const table = { curves, input: { minimum: -126, maximum: -122 } };
      const observed: number[] = [];
      for (const look of [table, LOOK, table]) {
        prepareFilmLook(stage, look);
        const uniforms = stage.final.uniforms;
        const stops: THREE.Vector2 = uniforms.uLookStops!.value;
        assert.equal(uniforms.uLook!.value, 2);
        assert.equal(uniforms.uCurves!.value, look.curves!.size);
        assert.deepEqual(stops.toArray(), look === table ? [-126, -122] : [-8, 4]);
        // A positive clamp inside log2 makes all stops below it unreachable.
        // Check the delivered program and uniforms, without starting a GPU.
        const source = stage.final.fragmentShader;
        const body = source.slice(source.indexOf("vec3 applyLook"), source.indexOf("if (uCurves"));
        assert.match(body, /uLookStops/u);
        const floor = /log2\s*\(\s*max\s*\(\s*c\s*,\s*vec3\(\s*([\d.e+-]+)/u.exec(body);
        // The binary32 word 0x00800000 is the smallest positive normal, at -126 stops.
        const first = look === table ? new Float32Array(Uint32Array.of(0x0080_0000).buffer)[0]! : 1 / 256;
        const minimum = floor ? Math.fround(Number(floor[1])) : 0;
        observed.push(Math.max(first, minimum) / first);
      }
      assert.deepEqual(observed, [1, 1, 1]);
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
