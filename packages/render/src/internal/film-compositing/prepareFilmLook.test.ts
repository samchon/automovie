import { AutoMovieFilmLook } from "@automovie/film";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieFilmLook } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { FILM_LOOK_GLSL } from "./FILM_LOOK_GLSL";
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

  test("matches AutoMovieFilmLook.apply across stops, curves and all six tetrahedra of the packed GPU textures", (): void => {
    const size: number = 3;
    const latticeValues: number[] = [];
    for (let b: number = 0; b < size; ++b)
      for (let g: number = 0; g < size; ++g)
        for (let r: number = 0; r < size; ++r) {
          const rf: number = r / (size - 1);
          const gf: number = g / (size - 1);
          const bf: number = b / (size - 1);
          latticeValues.push(
            0.7 * rf + 0.2 * gf + 0.1 * bf + 0.05 * rf * gf,
            0.1 * rf + 0.8 * gf + 0.1 * bf + 0.04 * gf * bf,
            0.15 * rf + 0.15 * gf + 0.7 * bf + 0.03 * rf * bf,
          );
        }
    const look: IAutoMovieFilmLook = {
      input: { minimum: -4, maximum: 2 },
      curves: {
        size: 3,
        minimum: { r: 0.05, g: 0.1, b: 0.0 },
        maximum: { r: 0.95, g: 0.9, b: 1.0 },
        values: [0.02, 0.04, 0.06, 0.45, 0.55, 0.5, 0.96, 0.92, 0.98],
      },
      lattice: {
        size,
        minimum: { r: 0.0, g: 0.0, b: 0.0 },
        maximum: { r: 1.0, g: 1.0, b: 1.0 },
        values: latticeValues,
      },
    };
    assert.ok(FILM_LOOK_GLSL.includes("texelFetch(tLattice, cell + first, 0).rgb"));
    assert.ok(FILM_LOOK_GLSL.includes("texelFetch(tLattice, cell + 1 - last, 0).rgb"));
    const stage: IFilmResponseStage = createFilmResponseStage();
    try {
      prepareFilmLook(stage, look);
      const uniforms: Record<string, THREE.IUniform> = stage.final.uniforms;
      const curvesTex: THREE.DataTexture = uniforms.tCurves!.value as THREE.DataTexture;
      const curvesData: Float32Array = curvesTex.image.data as Float32Array;
      const curvesRow: number = curvesTex.image.width;
      const latticeTex: THREE.Data3DTexture = uniforms.tLattice!.value as THREE.Data3DTexture;
      const latticeData: Float32Array = latticeTex.image.data as Float32Array;
      const stops: THREE.Vector2 = uniforms.uLookStops!.value as THREE.Vector2;
      const cMin: THREE.Vector3 = uniforms.uCurvesMinimum!.value as THREE.Vector3;
      const cMax: THREE.Vector3 = uniforms.uCurvesMaximum!.value as THREE.Vector3;
      const lMin: THREE.Vector3 = uniforms.uLatticeMinimum!.value as THREE.Vector3;
      const lMax: THREE.Vector3 = uniforms.uLatticeMaximum!.value as THREE.Vector3;
      const readCurve = (index: number): [number, number, number] => {
        const at: number = 4 * (Math.floor(index / curvesRow) * curvesRow + (index % curvesRow));
        return [curvesData[at]!, curvesData[at + 1]!, curvesData[at + 2]!];
      };
      const readLattice = (rx: number, gy: number, bz: number): [number, number, number] => {
        const at: number = 4 * (rx + size * (gy + size * bz));
        return [latticeData[at]!, latticeData[at + 1]!, latticeData[at + 2]!];
      };
      const evalShader = (input: readonly [number, number, number]): [number, number, number] => {
        let c: [number, number, number] = [
          input[0] > 0 ? (AutoMovieGeometryMath.log(input[0]) / Math.LN2 - stops.x) / (stops.y - stops.x) : cMin.x,
          input[1] > 0 ? (AutoMovieGeometryMath.log(input[1]) / Math.LN2 - stops.x) / (stops.y - stops.x) : cMin.y,
          input[2] > 0 ? (AutoMovieGeometryMath.log(input[2]) / Math.LN2 - stops.x) / (stops.y - stops.x) : cMin.z,
        ];
        const cp: [number, number, number] = [
          Math.min(1, Math.max(0, (c[0] - cMin.x) / (cMax.x - cMin.x))) * (3 - 1),
          Math.min(1, Math.max(0, (c[1] - cMin.y) / (cMax.y - cMin.y))) * (3 - 1),
          Math.min(1, Math.max(0, (c[2] - cMin.z) / (cMax.z - cMin.z))) * (3 - 1),
        ];
        const cc: [number, number, number] = [
          Math.min(Math.floor(cp[0]), 1),
          Math.min(Math.floor(cp[1]), 1),
          Math.min(Math.floor(cp[2]), 1),
        ];
        c = [
          readCurve(cc[0])[0] + (cp[0] - cc[0]) * (readCurve(cc[0] + 1)[0] - readCurve(cc[0])[0]),
          readCurve(cc[1])[1] + (cp[1] - cc[1]) * (readCurve(cc[1] + 1)[1] - readCurve(cc[1])[1]),
          readCurve(cc[2])[2] + (cp[2] - cc[2]) * (readCurve(cc[2] + 1)[2] - readCurve(cc[2])[2]),
        ];
        const lp: [number, number, number] = [
          Math.min(1, Math.max(0, (c[0] - lMin.x) / (lMax.x - lMin.x))) * (size - 1),
          Math.min(1, Math.max(0, (c[1] - lMin.y) / (lMax.y - lMin.y))) * (size - 1),
          Math.min(1, Math.max(0, (c[2] - lMin.z) / (lMax.z - lMin.z))) * (size - 1),
        ];
        const cell: [number, number, number] = [
          Math.min(Math.floor(lp[0]), size - 2),
          Math.min(Math.floor(lp[1]), size - 2),
          Math.min(Math.floor(lp[2]), size - 2),
        ];
        const rest: [number, number, number] = [lp[0] - cell[0], lp[1] - cell[1], lp[2] - cell[2]];
        const first: [number, number, number] =
          rest[0] >= rest[1] && rest[0] >= rest[2]
            ? [1, 0, 0]
            : rest[1] >= rest[2]
              ? [0, 1, 0]
              : [0, 0, 1];
        const last: [number, number, number] =
          rest[2] <= rest[0] && rest[2] <= rest[1]
            ? [0, 0, 1]
            : rest[1] <= rest[0]
              ? [0, 1, 0]
              : [1, 0, 0];
        const most: number = Math.max(rest[0], rest[1], rest[2]);
        const least: number = Math.min(rest[0], rest[1], rest[2]);
        const middle: number = rest[0] + rest[1] + rest[2] - most - least;
        const p0 = readLattice(cell[0], cell[1], cell[2]);
        const p1 = readLattice(cell[0] + first[0], cell[1] + first[1], cell[2] + first[2]);
        const p2 = readLattice(cell[0] + 1 - last[0], cell[1] + 1 - last[1], cell[2] + 1 - last[2]);
        const p3 = readLattice(cell[0] + 1, cell[1] + 1, cell[2] + 1);
        return [
          (1 - most) * p0[0] + (most - middle) * p1[0] + (middle - least) * p2[0] + least * p3[0],
          (1 - most) * p0[1] + (most - middle) * p1[1] + (middle - least) * p2[1] + least * p3[1],
          (1 - most) * p0[2] + (most - middle) * p1[2] + (middle - least) * p2[2] + least * p3[2],
        ];
      };
      // Zero light plus 6 permutations covering all 6 tetrahedra of the lattice cell.
      const samples: readonly (readonly [number, number, number])[] = [
        [0, 0.25, 1.5],
        [0.12, 0.4, 1.8],
        [0.12, 1.8, 0.4],
        [0.4, 0.12, 1.8],
        [0.4, 1.8, 0.12],
        [1.8, 0.12, 0.4],
        [1.8, 0.4, 0.12],
      ];
      for (const sample of samples) {
        const cpu = AutoMovieFilmLook.apply(look, sample);
        const gpu = evalShader(sample);
        for (let k: number = 0; k < 3; ++k)
          assert.ok(Math.abs(cpu[k]! - gpu[k]!) < 1e-6, `${sample.join(",")} channel ${k}: ${cpu[k]} vs ${gpu[k]}`);
      }
    } finally {
      disposeFilmResponseStage(stage);
    }
  });
});
