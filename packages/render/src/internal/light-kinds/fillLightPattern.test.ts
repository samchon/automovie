import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";
import type { IAutoMovieColor, IAutoMovieLightPattern } from "@automovie/interface";

import { LIGHT_PATTERN_EDGE } from "./LIGHT_PATTERN_EDGE";
import { fillLightPattern } from "./fillLightPattern";

/** Colours of a map by the angle to the axis and the turn about it, in degrees. */
function map(pattern: IAutoMovieLightPattern, reach: number): (polar: number, turn: number) => number[] {
  const texels: Uint16Array = new Uint16Array(LIGHT_PATTERN_EDGE ** 2 * 4);
  fillLightPattern(texels, pattern, (reach * Math.PI) / 180);
  return (polar: number, turn: number): number[] => {
    const around: number = (turn * Math.PI) / 180;
    const [column, row]: number[] = [Math.cos(around), Math.sin(around)].map((side: number): number =>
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
    const polar: number = (Math.atan(Math.SQRT1_2) * 180) / Math.PI;
    const corners: readonly (readonly [number, readonly number[]])[] = [[135, [1, 0, 0]], [45, [0, 1, 0]], [225, [0, 0, 1]], [315, [1, 1, 1]]];
    for (const [turn, color] of corners) near(read(polar, turn), color, 0.05);
    near(read(48, 0), [0, 0, 0], 0);
  });

  test("produces bit-identical half-float texels to reference linear search across distributions and pictures", (): void => {
    function fillReference(
      texels: Uint16Array,
      { distribution, picture }: IAutoMovieLightPattern,
      reach: number,
    ): void {
      const one: number = THREE.DataUtils.toHalfFloat(1);
      for (let row: number = 0; row < LIGHT_PATTERN_EDGE; ++row) {
        for (let col: number = 0; col < LIGHT_PATTERN_EDGE; ++col) {
          const x: number = (2 * col + 1) / LIGHT_PATTERN_EDGE - 1;
          const y: number = (2 * row + 1) / LIGHT_PATTERN_EDGE - 1;
          const polar: number = Math.min(AutoMovieGeometryMath.hypot(x, y) * reach, Math.PI);
          const turn: number = AutoMovieGeometryMath.atan2(y, x);
          let share: number = 1;
          if (distribution !== undefined) {
            const degrees: number = THREE.MathUtils.radToDeg(polar);
            if (degrees > distribution.polar.at(-1)!) {
              share = 0;
            } else {
              const azimuth: readonly number[] = distribution.azimuth ?? [0];
              const around: number = (THREE.MathUtils.radToDeg(turn) + 360) % 360;
              const next: number = azimuth.findIndex((a: number): boolean => a > around);
              const after: number = next < 0 ? 0 : next;
              const before: number = (after + azimuth.length - 1) % azimuth.length;
              const span: number = (azimuth[after]! - azimuth[before]! + 360) % 360;
              const way: number = (around - azimuth[before]! + 360) % 360;
              const readRowRef = (rowIdx: number): number => {
                const values: readonly number[] = distribution.shares[rowIdx] ?? [];
                const idx: number = distribution.polar.findIndex((p: number): boolean => p >= degrees);
                if (idx <= 0) return values[0] ?? 0;
                const from: number = distribution.polar[idx - 1]!;
                const to: number = distribution.polar[idx]!;
                const low: number = values[idx - 1] ?? 0;
                const high: number = values[idx] ?? 0;
                return low + ((high - low) * (degrees - from)) / (to - from);
              };
              const low: number = readRowRef(before);
              const high: number = readRowRef(after);
              share = span === 0 ? low : low + ((high - low) * way) / span;
            }
          }
          let color: [number, number, number] = [1, 1, 1];
          if (picture !== undefined) {
            if (polar >= Math.PI / 2) {
              color = [0, 0, 0];
            } else {
              const rows: number = Math.ceil(picture.colors.length / picture.columns);
              const out: number =
                ((AutoMovieGeometryMath.tan(polar) / AutoMovieGeometryMath.tan((picture.halfAngle * Math.PI) / 180)) * rows) / 2;
              const px: number = picture.columns / 2 + out * AutoMovieGeometryMath.cos(turn);
              const py: number = rows / 2 - out * AutoMovieGeometryMath.sin(turn);
              if (px < 0 || px > picture.columns || py < 0 || py > rows) {
                color = [0, 0, 0];
              } else {
                const sum: [number, number, number] = [0, 0, 0];
                const left: number = Math.floor(px - 0.5);
                const top: number = Math.floor(py - 0.5);
                for (const [c, across] of [[left, left + 1.5 - px], [left + 1, px - 0.5 - left]] as const)
                  for (const [r, down] of [[top, top + 1.5 - py], [top + 1, py - 0.5 - top]] as const) {
                    const entry: IAutoMovieColor | undefined =
                      picture.colors[
                        Math.min(Math.max(r, 0), rows - 1) * picture.columns +
                          Math.min(Math.max(c, 0), picture.columns - 1)
                      ];
                    if (entry === undefined) continue;
                    sum[0] += across * down * entry.r;
                    sum[1] += across * down * entry.g;
                    sum[2] += across * down * entry.b;
                  }
                color = sum;
              }
            }
          }
          const at: number = 4 * (row * LIGHT_PATTERN_EDGE + col);
          texels[at] = THREE.DataUtils.toHalfFloat(Math.min(share * color[0], 65504));
          texels[at + 1] = THREE.DataUtils.toHalfFloat(Math.min(share * color[1], 65504));
          texels[at + 2] = THREE.DataUtils.toHalfFloat(Math.min(share * color[2], 65504));
          texels[at + 3] = one;
        }
      }
    }

    const palette: IAutoMovieColor[] = [
      { r: 1, g: 0.2, b: 0.1, a: null, hex: null },
      { r: 0.3, g: 0.9, b: 0.4, a: null, hex: null },
      { r: 0.2, g: 0.4, b: 1, a: null, hex: null },
      { r: 0.8, g: 0.8, b: 0.2, a: null, hex: null },
    ];
    const cases: readonly (readonly [IAutoMovieLightPattern, number])[] = [
      [{ distribution: { polar: [0, 30, 60, 120, 180], shares: [[1, 0.8, 0.5, 0.2, 0]] } }, Math.PI],
      [{ distribution: { polar: [0, 45, 90, 150], azimuth: [0, 60, 150, 270], shares: [[1, 0.7, 0.3, 0], [0.5, 1, 0.4, 0], [0.8, 0.2, 0.9, 0], [1.2, 0.6, 0.1, 0]] } }, Math.PI],
      [{ picture: { halfAngle: 40, columns: 2, colors: palette } }, Math.PI / 3],
      [
        {
          distribution: { polar: [0, 30, 60, 90], azimuth: [0, 120, 240], shares: [[1, 0.8, 0.3, 0], [0.6, 0.9, 0.2, 0], [0.9, 0.4, 0.5, 0]] },
          picture: { halfAngle: 35, columns: 2, colors: palette },
        },
        Math.PI / 2,
      ],
      // Negative zero preservation (-0 -> 0x8000) and degenerate empty polar parity (shares: [[1]] -> 1).
      [{ distribution: { polar: [180], shares: [[-0]] } }, Math.PI],
      [{ distribution: { polar: [], shares: [[1]] } }, Math.PI],
    ];
    const actual: Uint16Array = new Uint16Array(LIGHT_PATTERN_EDGE ** 2 * 4);
    const expected: Uint16Array = new Uint16Array(LIGHT_PATTERN_EDGE ** 2 * 4);
    for (const [spec, reach] of cases) {
      fillLightPattern(actual, spec, reach);
      fillReference(expected, spec, reach);
      assert.deepEqual(actual, expected);
    }
    // Verify negative zero explicitly emitted 0x8000 (not +0 = 0x0000).
    fillLightPattern(actual, { distribution: { polar: [180], shares: [[-0]] } }, Math.PI);
    assert.equal(actual[0], 0x8000);
    // Verify empty polar array emitted 1.0 (0x3c00), not 0.
    fillLightPattern(actual, { distribution: { polar: [], shares: [[1]] } }, Math.PI);
    assert.equal(actual[0], THREE.DataUtils.toHalfFloat(1));
  });
});
