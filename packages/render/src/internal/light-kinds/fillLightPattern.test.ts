import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";
import type { IAutoMovieColor, IAutoMovieLightPattern } from "@automovie/interface";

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

  test("reuses precomputed grid polar radius and azimuth trig tables across fills within 0.5 deg policy", (): void => {
    const gridA = readLightPatternGrid();
    const gridB = readLightPatternGrid();
    assert.strictEqual(gridA, gridB);
    assert.equal(gridA.radius.length, LIGHT_PATTERN_EDGE * LIGHT_PATTERN_EDGE);

    // Verify octant-symmetric build reduces hypot calls ~8x and uses 0 atan2/cos/sin at N=16 and 2N=32.
    for (const edge of [16, 32]) {
      let hypotCalls: number = 0;
      const grid = buildLightPatternGrid(edge, {
        hypot(x: number, y: number): number {
          ++hypotCalls;
          return AutoMovieGeometryMath.hypot(x, y);
        },
      });
      const half: number = edge >> 1;
      const octantPixels: number = (half * (half + 1)) / 2;
      assert.equal(hypotCalls, octantPixels, `edge=${edge} hypotCalls=${hypotCalls} vs full ${edge * edge}`);
      assert.ok(hypotCalls * 7 < edge * edge);

      let maxAngleErrDeg: number = 0;
      let maxCosErr: number = 0;
      for (let row: number = 0; row < edge; ++row) {
        const y: number = (2 * row + 1) / edge - 1;
        for (let col: number = 0; col < edge; ++col) {
          const x: number = (2 * col + 1) / edge - 1;
          const idx: number = row * edge + col;
          const refR: number = AutoMovieGeometryMath.hypot(x, y);
          const refTurn: number = AutoMovieGeometryMath.atan2(y, x);
          const refDeg: number = ((refTurn * 180) / Math.PI + 360) % 360;
          assert.ok(Math.abs(grid.radius[idx]! - refR) < 1e-14);
          maxCosErr = Math.max(
            maxCosErr,
            Math.abs(grid.cosTurn[idx]! - AutoMovieGeometryMath.cos(refTurn)),
            Math.abs(grid.sinTurn[idx]! - AutoMovieGeometryMath.sin(refTurn)),
          );
          // Shortest angular error modulo 360 deg.
          let diff: number = Math.abs(grid.aroundDeg[idx]! - refDeg);
          if (diff > 180) diff = 360 - diff;
          if (diff > maxAngleErrDeg) maxAngleErrDeg = diff;
        }
      }
      assert.ok(maxCosErr < 1e-14, `edge=${edge} maxCosErr=${maxCosErr}`);
      assert.ok(
        maxAngleErrDeg > 0 && maxAngleErrDeg <= 0.5,
        `edge=${edge} maxAngleErrDeg=${maxAngleErrDeg} deg`,
      );
    }

    const texels: Uint16Array = new Uint16Array(LIGHT_PATTERN_EDGE * LIGHT_PATTERN_EDGE * 4);
    const full: IAutoMovieLightPattern = {
      distribution: { polar: [0, 90, 180], azimuth: [0, 90, 180, 270], shares: [[1, 0.5, 0], [0.8, 0.4, 0], [0.6, 0.3, 0], [0.9, 0.45, 0]] },
      picture: { halfAngle: 45, columns: 1, colors: [{ r: 1, g: 0.5, b: 0.25, a: null, hex: null }] },
    };
    fillLightPattern(texels, full, Math.PI / 3);
    const first: Uint16Array = Uint16Array.from(texels);
    fillLightPattern(texels, full, Math.PI / 3);
    assert.deepEqual(texels, first);
  });
});
