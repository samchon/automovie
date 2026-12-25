import type {
  IAutoMovieColor,
  IAutoMovieLightDistribution,
  IAutoMovieLightPattern,
  IAutoMovieLightPicture,
} from "@automovie/interface";
import * as THREE from "three";

import { LIGHT_PATTERN_EDGE } from "./LIGHT_PATTERN_EDGE";

/**
 * Write a light's pattern into its map: the distribution times the picture in the
 * direction of each texel, as `writeLightPattern` reads it.
 *
 * @param reach Half-angle that the light reaches, radians.
 */
export function fillLightPattern(
  texels: Uint16Array,
  { distribution, picture }: IAutoMovieLightPattern,
  reach: number,
): void {
  const one: number = THREE.DataUtils.toHalfFloat(1);
  for (let row: number = 0; row < LIGHT_PATTERN_EDGE; ++row)
    for (let column: number = 0; column < LIGHT_PATTERN_EDGE; ++column) {
      const x: number = (2 * column + 1) / LIGHT_PATTERN_EDGE - 1;
      const y: number = (2 * row + 1) / LIGHT_PATTERN_EDGE - 1;
      // The corners lie outside the disc; the filter at its rim still reads them.
      const polar: number = Math.min(Math.hypot(x, y) * reach, Math.PI);
      const turn: number = Math.atan2(y, x);
      const share: number =
        distribution === undefined ? 1 : readShare(distribution, polar, turn);
      const color: readonly [number, number, number] =
        picture === undefined ? [1, 1, 1] : readPicture(picture, polar, turn);
      const at: number = 4 * (row * LIGHT_PATTERN_EDGE + column);
      for (const [i, value] of color.entries())
        texels[at + i] = THREE.DataUtils.toHalfFloat(Math.min(share * value, 65504));
      texels[at + 3] = one;
    }
}

/** The share of the intensity in a direction, linear between the stated angles. */
function readShare(
  { polar, azimuth = [0], shares }: IAutoMovieLightDistribution,
  angle: number,
  turn: number,
): number {
  const degrees: number = THREE.MathUtils.radToDeg(angle);
  if (degrees > polar.at(-1)!) return 0;
  const around: number = (THREE.MathUtils.radToDeg(turn) + 360) % 360;
  // The rows form a circle: before the first comes the last, a turn earlier.
  const next: number = azimuth.findIndex((one: number): boolean => one > around);
  const after: number = next < 0 ? 0 : next;
  const before: number = (after + azimuth.length - 1) % azimuth.length;
  const span: number = (azimuth[after]! - azimuth[before]! + 360) % 360;
  const way: number = (around - azimuth[before]! + 360) % 360;
  const [low, high]: number[] = [before, after].map((row: number): number =>
    readRow(polar, shares[row] ?? [], degrees),
  );
  return span === 0 ? low! : low! + ((high! - low!) * way) / span;
}

function readRow(
  polar: readonly number[],
  row: readonly number[],
  degrees: number,
): number {
  const after: number = polar.findIndex((one: number): boolean => one >= degrees);
  if (after <= 0) return row[0] ?? 0;
  const [from, to]: [number, number] = [polar[after - 1]!, polar[after]!];
  const [low, high]: [number, number] = [row[after - 1] ?? 0, row[after] ?? 0];
  return low + ((high - low) * (degrees - from)) / (to - from);
}

/** The colour that the picture sends in a direction, black beyond its edge. */
function readPicture(
  { halfAngle, columns, colors }: IAutoMovieLightPicture,
  angle: number,
  turn: number,
): readonly [number, number, number] {
  if (angle >= Math.PI / 2) return [0, 0, 0];
  const rows: number = Math.ceil(colors.length / columns);
  // Pixels from the middle of the picture, whose pixels are square.
  const out: number =
    ((Math.tan(angle) / Math.tan(THREE.MathUtils.degToRad(halfAngle))) * rows) / 2;
  const x: number = columns / 2 + out * Math.cos(turn);
  const y: number = rows / 2 - out * Math.sin(turn);
  if (x < 0 || x > columns || y < 0 || y > rows) return [0, 0, 0];
  const sum: [number, number, number] = [0, 0, 0];
  const left: number = Math.floor(x - 0.5);
  const top: number = Math.floor(y - 0.5);
  for (const [column, across] of [[left, left + 1.5 - x], [left + 1, x - 0.5 - left]] as const)
    for (const [row, down] of [[top, top + 1.5 - y], [top + 1, y - 0.5 - top]] as const) {
      const color: IAutoMovieColor | undefined =
        colors[
          Math.min(Math.max(row, 0), rows - 1) * columns +
            Math.min(Math.max(column, 0), columns - 1)
        ];
      if (color === undefined) continue;
      sum[0] += across * down * color.r;
      sum[1] += across * down * color.g;
      sum[2] += across * down * color.b;
    }
  return sum;
}
