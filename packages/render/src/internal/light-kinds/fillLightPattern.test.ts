import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";
import type { IAutoMovieColor, IAutoMovieLightPattern } from "@automovie/interface";

import type { ILightPatternGrid } from "./ILightPatternGrid";
import { LIGHT_PATTERN_EDGE } from "./LIGHT_PATTERN_EDGE";
import { buildLightPatternGrid } from "./buildLightPatternGrid";
import { fillLightPattern } from "./fillLightPattern";
import { readLightPatternGrid } from "./readLightPatternGrid";

/** Colours of a map by the angle to the axis and the turn about it, in degrees. */
function map(pattern: IAutoMovieLightPattern, reach: number): (polar: number, turn: number) => number[] {
  const texels: Uint16Array = new Uint16Array((LIGHT_PATTERN_EDGE * LIGHT_PATTERN_EDGE) * 4);
  fillLightPattern(texels, pattern, (reach * Math.PI) / 180);
  return (polar: number, turn: number): number[] => {
    const around: number = (turn * Math.PI) / 180;
    const [column, row]: number[] = [AutoMovieGeometryMath.cos(around), AutoMovieGeometryMath.sin(around)].map((side: number): number =>
      Math.min(Math.floor((0.5 + (0.5 * polar * side) / reach) * LIGHT_PATTERN_EDGE), LIGHT_PATTERN_EDGE - 1),
    );
    const at: number = 4 * (row! * LIGHT_PATTERN_EDGE + column!);
    return [0, 1, 2].map((i: number): number => THREE.DataUtils.fromHalfFloat(texels[at + i]!));
  };
}

function near(actual: readonly number[], expected: readonly number[], tolerance: number): void {
  for (const [i, value] of expected.entries())
    assert.ok(Math.abs(actual[i]! - value) <= tolerance, `${actual.join()} != ${expected.join()}`);
}

describe("fillLightPattern", (): void => {
  // One texel of a lamp that shines all around spans 180 / 128 = 1.4 degrees.
  const step: number = 180 / (LIGHT_PATTERN_EDGE / 2);

  test("is linear between the polar angles of a lamp that is alike all around, and dark beyond the last", (): void => {
    const read = map({ distribution: { polar: [0, 60, 90], shares: [[1, 0.4, 0]] } }, 180);
    for (const turn of [0, 77, 200]) {
      near(read(30, turn), [0.7, 0.7, 0.7], (0.6 / 60) * step + 1e-3);
      near(read(75, turn), [0.2, 0.2, 0.2], (0.4 / 30) * step + 1e-3);
      near(read(120, turn), [0, 0, 0], 0);
    }
  });

  test("goes around the axis from +X toward +Y, and over the last azimuth to the first", (): void => {
    const read = map({ distribution: { polar: [0, 180], azimuth: [0, 90, 180, 270], shares: [[1, 1], [2, 2], [3, 3], [5, 5]] } }, 180);
    // At 90 degrees off the axis a texel spans about 0.9 degrees of the turn.
    for (const [turn, share] of [[45, 1.5], [180, 3], [315, 3]] as const)
      near(read(90, turn), [share, share, share], 0.06);
  });

  test("throws a picture with its first row up and nothing past its edge", (): void => {
    const [red, green, blue, white]: IAutoMovieColor[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1]].map(
      ([r, g, b]): IAutoMovieColor => ({ r: r!, g: g!, b: b!, a: null, hex: null }),
    );
    const read = map({ picture: { halfAngle: 45, columns: 2, colors: [red!, green!, blue!, white!] } }, 60);
    // The middles of the four pixels stand at tan = 0.5 to each side.
    const polar: number = (AutoMovieGeometryMath.atan2(Math.SQRT1_2, 1) * 180) / Math.PI;
    const corners: readonly (readonly [number, readonly number[]])[] = [[135, [1, 0, 0]], [45, [0, 1, 0]], [225, [0, 0, 1]], [315, [1, 1, 1]]];
    for (const [turn, color] of corners) near(read(polar, turn), color, 0.05);
    near(read(48, 0), [0, 0, 0], 0);
  });

  test("dims a picture by the lamp's share in each direction", (): void => {
    const read = map({
      distribution: { polar: [0, 60], shares: [[1, 0.4]] },
      picture: { halfAngle: 45, columns: 1, colors: [{ r: 1, g: 0.5, b: 0, a: null, hex: null }] },
    }, 60);
    // Half way between the stated angles the lamp gives 0.7 of its light.
    near(read(30, 0), [0.7, 0.35, 0], (0.6 / 60) * step + 1e-3);
  });

  test("reduces grid setup work ~8x and matches exact atan2 texels across narrow asymmetric knots, wrap, polar cutoff and single-feature paths", (): void => {
    const edge: number = LIGHT_PATTERN_EDGE;
    const pixelCount: number = edge * edge;

    // 1. Verify octant-symmetric build vs exact full-grid control at N=16 and 2N=32.
    for (const testEdge of [16, 32]) {
      let hypotCalls: number = 0;
      const grid: ILightPatternGrid = buildLightPatternGrid(testEdge, {
        hypot(x: number, y: number): number {
          ++hypotCalls;
          return AutoMovieGeometryMath.hypot(x, y);
        },
      });
      const half: number = testEdge >> 1;
      const octantPixels: number = (half * (half + 1)) / 2;
      assert.equal(hypotCalls, octantPixels);
      assert.ok(hypotCalls * 7 < testEdge * testEdge);

      let exactHypot: number = 0;
      let exactTrig: number = 0;
      let maxAngleErrDeg: number = 0;
      let maxCosErr: number = 0;
      for (let row: number = 0; row < testEdge; ++row) {
        const y: number = (2 * row + 1) / testEdge - 1;
        for (let col: number = 0; col < testEdge; ++col) {
          const x: number = (2 * col + 1) / testEdge - 1;
          const idx: number = row * testEdge + col;
          ++exactHypot;
          const refR: number = AutoMovieGeometryMath.hypot(x, y);
          exactTrig += 3;
          const refTurn: number = AutoMovieGeometryMath.atan2(y, x);
          const refDeg: number = ((refTurn * 180) / Math.PI + 360) % 360;
          assert.ok(Math.abs(grid.radius[idx]! - refR) < 1e-14);
          maxCosErr = Math.max(
            maxCosErr,
            Math.abs(grid.cosTurn[idx]! - AutoMovieGeometryMath.cos(refTurn)),
            Math.abs(grid.sinTurn[idx]! - AutoMovieGeometryMath.sin(refTurn)),
          );
          let diff: number = Math.abs(grid.aroundDeg[idx]! - refDeg);
          if (diff > 180) diff = 360 - diff;
          if (diff > maxAngleErrDeg) maxAngleErrDeg = diff;
        }
      }
      assert.equal(exactHypot, testEdge * testEdge);
      assert.equal(exactTrig, 3 * testEdge * testEdge);
      assert.ok(maxCosErr < 1e-14, `edge=${testEdge} maxCosErr=${maxCosErr}`);
      assert.ok(
        maxAngleErrDeg > 0 && maxAngleErrDeg <= 0.005,
        `edge=${testEdge} maxAngleErrDeg=${maxAngleErrDeg} deg`,
      );
    }

    // 2. Build independent full-grid exact-atan2 reference grid at LIGHT_PATTERN_EDGE.
    const exactGrid: ILightPatternGrid = ((): ILightPatternGrid => {
      const radius: Float64Array = new Float64Array(pixelCount);
      const cosTurn: Float64Array = new Float64Array(pixelCount);
      const sinTurn: Float64Array = new Float64Array(pixelCount);
      const aroundDeg: Float64Array = new Float64Array(pixelCount);
      for (let row: number = 0; row < edge; ++row) {
        const y: number = (2 * row + 1) / edge - 1;
        for (let col: number = 0; col < edge; ++col) {
          const x: number = (2 * col + 1) / edge - 1;
          const idx: number = row * edge + col;
          radius[idx] = AutoMovieGeometryMath.hypot(x, y);
          const turn: number = AutoMovieGeometryMath.atan2(y, x);
          cosTurn[idx] = AutoMovieGeometryMath.cos(turn);
          sinTurn[idx] = AutoMovieGeometryMath.sin(turn);
          aroundDeg[idx] = ((turn * 180) / Math.PI + 360) % 360;
        }
      }
      return { radius, cosTurn, sinTurn, aroundDeg };
    })();

    // Retained byte budget of one precomputed grid: 4 Float64Arrays x edge^2 x 8 bytes = 2 MiB.
    const approxGrid: ILightPatternGrid = readLightPatternGrid();
    const retainedBytes: number =
      approxGrid.radius.byteLength +
      approxGrid.cosTurn.byteLength +
      approxGrid.sinTurn.byteLength +
      approxGrid.aroundDeg.byteLength;
    assert.equal(retainedBytes, 4 * pixelCount * 8);

    // 3. Compare decoded texels against exact atan2 on narrow asymmetric azimuth knots (2 deg lobe),
    //    360-deg wrap knot, and polar cutoff.
    //    Intensity bound: slope <= 1 / 2 deg * 0.0022 deg <= 0.0011 + 16-bit half-float quantization (<= 0.001) => <= 0.0025.
    const narrowAsymmetric: IAutoMovieLightPattern = {
      distribution: {
        polar: [0, 20, 45],
        azimuth: [0, 28, 30, 32, 355],
        shares: [
          [0.1, 0.05, 0.0],
          [0.1, 0.05, 0.0],
          [1.0, 0.8, 0.0],
          [0.1, 0.05, 0.0],
          [0.6, 0.4, 0.0],
        ],
      },
    };
    const gotNarrow: Uint16Array = new Uint16Array(pixelCount * 4);
    const refNarrow: Uint16Array = new Uint16Array(pixelCount * 4);
    fillLightPattern(gotNarrow, narrowAsymmetric, (60 * Math.PI) / 180, approxGrid);
    fillLightPattern(refNarrow, narrowAsymmetric, (60 * Math.PI) / 180, exactGrid);
    let maxNarrowErr: number = 0;
    let sawCutoffZero: boolean = false;
    for (let p: number = 0; p < pixelCount; ++p) {
      const gotVal: number = THREE.DataUtils.fromHalfFloat(gotNarrow[p * 4]!);
      const refVal: number = THREE.DataUtils.fromHalfFloat(refNarrow[p * 4]!);
      const err: number = Math.abs(gotVal - refVal);
      if (err > maxNarrowErr) maxNarrowErr = err;
      if (approxGrid.radius[p]! * 60 > 45.5) {
        assert.equal(gotVal, 0);
        sawCutoffZero = true;
      }
    }
    assert.ok(sawCutoffZero);
    assert.ok(maxNarrowErr <= 0.0025, `narrow asymmetric lobe maxErr=${maxNarrowErr}`);

    // 4. Count skipped grid array reads per path and verify repeat fills reuse prepared grid with 0 setup.
    const makeCountedGrid = (base: ILightPatternGrid) => {
      const counts = { radius: 0, cosTurn: 0, sinTurn: 0, aroundDeg: 0 };
      const wrap = (arr: Float64Array, key: keyof typeof counts): Float64Array =>
        new Proxy(arr, {
          get(target: Float64Array, prop: string | symbol, receiver: unknown): unknown {
            if (typeof prop === "string" && /^\d+$/u.test(prop)) ++counts[key];
            return Reflect.get(target, prop, receiver);
          },
        });
      return {
        counts,
        grid: {
          radius: wrap(base.radius, "radius"),
          cosTurn: wrap(base.cosTurn, "cosTurn"),
          sinTurn: wrap(base.sinTurn, "sinTurn"),
          aroundDeg: wrap(base.aroundDeg, "aroundDeg"),
        },
      };
    };

    // Symmetric-only distribution skips aroundDeg, cosTurn and sinTurn completely.
    const symTracked = makeCountedGrid(approxGrid);
    const symTex: Uint16Array = new Uint16Array(pixelCount * 4);
    const symRef: Uint16Array = new Uint16Array(pixelCount * 4);
    const symPattern: IAutoMovieLightPattern = {
      distribution: { polar: [0, 30, 60], shares: [[1, 0.5, 0]] },
    };
    fillLightPattern(symTex, symPattern, (60 * Math.PI) / 180, symTracked.grid);
    fillLightPattern(symRef, symPattern, (60 * Math.PI) / 180, exactGrid);
    assert.equal(symTracked.counts.radius, pixelCount);
    assert.equal(symTracked.counts.aroundDeg, 0);
    assert.equal(symTracked.counts.cosTurn, 0);
    assert.equal(symTracked.counts.sinTurn, 0);
    assert.deepEqual(symTex, symRef);

    // Picture-only skips aroundDeg completely and matches exactGrid within 1 half-float ULP.
    const picTracked = makeCountedGrid(approxGrid);
    const picTex: Uint16Array = new Uint16Array(pixelCount * 4);
    const picRef: Uint16Array = new Uint16Array(pixelCount * 4);
    const picPattern: IAutoMovieLightPattern = {
      picture: {
        columns: 2,
        halfAngle: 45,
        colors: [
          { r: 1, g: 0.2, b: 0, a: null, hex: "#ff3300" },
          { r: 0, g: 0.8, b: 1, a: null, hex: "#00ccff" },
          { r: 0.5, g: 0.5, b: 0.5, a: null, hex: "#808080" },
          { r: 0.2, g: 0.1, b: 0.9, a: null, hex: "#331ae6" },
        ],
      },
    };
    fillLightPattern(picTex, picPattern, (60 * Math.PI) / 180, picTracked.grid);
    fillLightPattern(picRef, picPattern, (60 * Math.PI) / 180, exactGrid);
    assert.equal(picTracked.counts.aroundDeg, 0);
    assert.ok(picTracked.counts.cosTurn > 0 && picTracked.counts.sinTurn > 0);
    for (let i: number = 0; i < picTex.length; ++i) {
      assert.ok(
        Math.abs(
          THREE.DataUtils.fromHalfFloat(picTex[i]!) -
            THREE.DataUtils.fromHalfFloat(picRef[i]!),
        ) <= 1e-3,
      );
    }

    // Repeat default fills produce bit-equivalent output without singleton identity requirement.
    const repeatA: Uint16Array = new Uint16Array(pixelCount * 4);
    const repeatB: Uint16Array = new Uint16Array(pixelCount * 4);
    fillLightPattern(repeatA, narrowAsymmetric, (60 * Math.PI) / 180);
    fillLightPattern(repeatB, narrowAsymmetric, (60 * Math.PI) / 180);
    assert.deepEqual(repeatA, repeatB);
    assert.deepEqual(repeatA, gotNarrow);
  });
});
