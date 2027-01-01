import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieGarmentCoverage } from "@automovie/interface";

import { garmentProjectionGrid } from "./garmentProjectionGrid";
import { prepareGarmentPlace } from "./prepareGarmentPlace";

/**
 * Project one cloth triangle along a skin face normal. The side of an edge
 * is the scalar triple product used by Möller and Trumbore (1997, pp. 22–24).
 * Use one dyadic grid for the six vertices and both metric distances.
 * Clip tilted panels to the standoff slab. Enclose each irrational cut
 * between adjacent grid planes so only their difference remains uncertain.
 *
 * Most cloth triangles lie beside the face or over all of it. Binary64 tells these by more
 * than its rounding, and only the others are cut on the grid.
 *
 * @returns Reads the nine coordinates of a cloth triangle, and its grid only for a cut. It
 *   gives null for one that covers nothing.
 */
export function garmentProjection(
  skin: readonly number[],
  range: IAutoMovieGarmentCoverage["standoff"],
): (cloth: readonly number[], grid: () => Grid) => IProjection | null {
  const place = prepareGarmentPlace(skin, range);
  let cut: ReturnType<typeof prepareCut> | undefined;
  return (cloth, grid) => {
    const placed: "none" | "all" | "unsure" = place(cloth);
    if (placed === "none") return null;
    if (placed === "all") return { planes: [] };
    cut ??= prepareCut(skin, range);
    return cut(grid());
  };
}

/** Cut a skin face by cloth triangles on their common grid. */
function prepareCut(
  skin: readonly number[],
  range: IAutoMovieGarmentCoverage["standoff"],
): (cloth: Grid) => IProjection | null {
  const grid: Grid = garmentProjectionGrid([
    ...skin,
    range.minimum,
    range.maximum,
  ]);
  const first: Point = point(grid, 0);
  const second: Point = point(grid, 3);
  const third: Point = point(grid, 6);
  const direction: Point = cross(
    subtract(second, first),
    subtract(third, first),
  );
  const square: bigint = dot(direction, direction);
  const lower: bigint = grid.values[9]! * grid.values[9]! * square;
  const upper: bigint = grid.values[10]! * grid.values[10]! * square;
  // Adjacent panels often use the same grid. Keep only the last nonzero
  // radicand and its bounds, so a zero cut leaves them available.
  let lastSquare = 0n;
  let lastFloor = 0n;
  let lastCeil = 0n;

  return function project(cloth: Grid): IProjection | null {
    // Use precisely the common exponent of this pair. A finer global grid
    // would change the two integer square roots bounding an irrational cut.
    const skinShift: bigint = cloth.exponent < grid.exponent
      ? BigInt(grid.exponent - cloth.exponent)
      : 0n;
    const clothShift: bigint = grid.exponent < cloth.exponent && cloth.exponent !== Infinity
      ? BigInt(cloth.exponent - grid.exponent)
      : 0n;
    const a: Point = shift(first, skinShift);
    const b: Point = shift(second, skinShift);
    const c: Point = shift(third, skinShift);
    // A normal has degree two in the grid scale. Squared heights have degree six.
    const normal: Point = shift(direction, 2n * skinShift);
    const low: bigint = lower << (6n * skinShift);
    const high: bigint = upper << (6n * skinShift);
    const panel: Point[] = [
      shift(point(cloth, 0), clothShift),
      shift(point(cloth, 3), clothShift),
      shift(point(cloth, 6), clothShift),
    ];
    // The cyclic edge determinants have the same orientation. Their
    // oriented weights at any point sum to the projected double area,
    // so the third plane is an exact remainder on this integer grid.
    const firstAxis = cross(normal, subtract(panel[1]!, panel[0]!));
    const sign = dot(firstAxis, subtract(panel[2]!, panel[0]!));
    if (sign === 0n) return null;
    const sum = sign > 0n ? sign : -sign;
    const planes: Point[] = [];
    for (let i: number = 0; i < 2; ++i) {
      const p: Point = panel[i]!;
      const inward: Point = i === 0 ? firstAxis : cross(normal, subtract(panel[2]!, p));
      const axis: Point = sign > 0n
        ? inward
        : [-inward[0], -inward[1], -inward[2]];
      const plane: Point = [
        dot(axis, subtract(a, p)),
        dot(axis, subtract(b, p)),
        dot(axis, subtract(c, p)),
      ];
      if (plane.every((value: bigint): boolean => value <= 0n)) return null;
      planes.push(plane);
    }
    const one = planes[0]!, two = planes[1]!;
    const last: Point = [
      sum - one[0] - two[0],
      sum - one[1] - two[1],
      sum - one[2] - two[2],
    ];
    if (last.every((value: bigint): boolean => value <= 0n)) return null;
    planes.push(last);
    const heights: bigint[] = [];
    let below: number = 0;
    let above: number = 0;
    for (const p of panel) {
      const distance: bigint = dot(normal, subtract(p, a));
      heights.push(distance);
      if (distance < 0n) ++below;
      else {
        const squared = distance * distance;
        if (squared < low) ++below;
        else if (squared > high) ++above;
      }
    }
    if (below === 3 || above === 3) return null;
    if (!below && !above) return { planes };
    // Each edge plane gives the unnormalized barycentric weight of the
    // opposite vertex. Interpolate signed height on that same denominator.
    function height(k: number): bigint {
      return planes[0]![k]! * heights[2]! +
        planes[1]![k]! * heights[0]! +
        planes[2]![k]! * heights[1]!;
    }
    const distances: Point = [height(0), height(1), height(2)];
    const possible = planes.slice();
    let uncertain = false;
    function clip(square: bigint, sign: bigint): void {
      if (square !== 0n && square !== lastSquare) {
        lastFloor = AutoMovieGeometryBinary64Operations.integerSqrt(square);
        lastCeil = lastFloor * lastFloor === square ? lastFloor : lastFloor + 1n;
        lastSquare = square;
      }
      const floor = square === 0n ? 0n : lastFloor;
      const ceil = square === 0n ? 0n : lastCeil;
      uncertain ||= floor !== ceil;
      function side(bound: bigint): Point {
        const base = bound * sum;
        return [
          sign * (distances[0] - base),
          sign * (distances[1] - base),
          sign * (distances[2] - base),
        ];
      }
      const inner = side(sign > 0n ? ceil : floor);
      planes.push(inner);
      possible.push(floor === ceil
        ? [inner[0], inner[1], inner[2]]
        : side(sign > 0n ? floor : ceil));
    }
    if (below) clip(low, 1n);
    if (above) clip(high, -1n);
    return uncertain ? { planes, possible } : { planes };
  };
}

type Grid = ReturnType<typeof garmentProjectionGrid>;
type Point = readonly [bigint, bigint, bigint];

interface IProjection {
  readonly planes: readonly Point[];
  readonly possible?: readonly Point[];
}

function point(grid: Grid, i: number): Point {
  return [grid.values[i]!, grid.values[i + 1]!, grid.values[i + 2]!];
}

function shift(point: Point, by: bigint): Point {
  return by === 0n ? point : [point[0] << by, point[1] << by, point[2] << by];
}

function subtract(a: Point, b: Point): Point {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross(a: Point, b: Point): Point {
  return [
    a[1] * b[2] - b[1] * a[2],
    a[2] * b[0] - b[2] * a[0],
    a[0] * b[1] - b[0] * a[1],
  ];
}
function dot(a: Point, b: Point): bigint {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
