import { AutoMovieGeometryPlanarAreaOperations } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieContourLoft64,
  IAutoMoviePlaneFrame,
  IAutoMovieRecoveryLevel,
  IAutoMovieRecoveryLevelJoin,
  IAutoMovieVector2,
} from "@automovie/interface";

import { projectRecoveryPlanePoint } from "../mesh-measurement/projectRecoveryPlanePoint";
import type { IRecoveryLevelJoin } from "./IRecoveryLevelJoin";
import type { IRecoveryLevelRegion } from "./IRecoveryLevelRegion";
import { traceRecoveryLevelRegions } from "./traceRecoveryLevelRegions";

/**
 * Join the walls below and above every height where a swept surface changes.
 *
 * The two cuts of a height lie in one plane. Where they run together, the walls
 * share the line, and its points become one. What is left of both encloses flat
 * pieces of the plane, which are divided into triangles between the points that
 * the walls already have. So the joint has no gap and moves nothing.
 *
 * @param input The surface between the heights with the borders it has drawn,
 *   in the order of the sections.
 */
export function joinRecoveryLevels(input: {
  loft: Pick<IAutoMovieContourLoft64, "sections" | "intervals">;
  levels: readonly IAutoMovieRecoveryLevel[];
  positions: ArrayLike<number>;
  indices: ArrayLike<number>;
  ranges: readonly { firstTriangle: number; triangleCount: number }[];
  borders: readonly (readonly Readonly<AutoMovieVector3Tuple>[])[];
  frame: IAutoMoviePlaneFrame;
  /** Largest distance of a border line from its curve, in the unit of the positions. */
  chordTolerance: number;
}): IRecoveryLevelJoin {
  const positions: number[] = Array.from(input.positions);
  const triangles: ITriangle[] = Array.from(
    { length: input.indices.length / 3 },
    (_: unknown, i: number): ITriangle => ({
      corners: [
        input.indices[3 * i]!,
        input.indices[3 * i + 1]!,
        input.indices[3 * i + 2]!,
      ],
      pieces: [],
    }),
  );
  const known: Map<string, number[]> = new Map();
  for (let i: number = 0; i < positions.length / 3; i++) {
    const key: string = positions.slice(3 * i, 3 * i + 3).join(",");
    const list: number[] | undefined = known.get(key);
    if (list === undefined) known.set(key, [i]);
    else list.push(i);
  }
  // A point of a cubic comes from three rounds of three means, each rounding its
  // coordinates, on both sides and again in the change of unit.
  const rounding: number =
    32 *
      Number.EPSILON *
      positions.reduce((far: number, x: number): number => Math.max(far, Math.abs(x)), 0);
  const firstBorder: number[] = [];
  let borders: number = 0;
  for (const section of input.loft.sections) {
    firstBorder.push(borders);
    borders += section.loops.length;
  }
  const alias: Map<number, number> = new Map();
  const patches: number[][] = [];
  const joins: IAutoMovieRecoveryLevelJoin[] = [];
  let emitted: number = 0;
  const bySection: Map<number, number> = new Map(
    input.loft.sections.map(({ coordinateMm }, i: number): [number, number] => [
      coordinateMm,
      i,
    ]),
  );
  function plane(point: number): Readonly<AutoMovieVector2Tuple> {
    return projectRecoveryPlanePoint(input.frame, [
      positions[3 * point]!,
      positions[3 * point + 1]!,
      positions[3 * point + 2]!,
    ]);
  }
  for (const level of input.levels) {
    const at: number | undefined = bySection.get(level.beforeMm);
    const interval: number = input.loft.intervals.findIndex(
      ({ beforeMm, afterMm }: IAutoMovieContourLoft64.IInterval): boolean =>
        beforeMm === level.beforeMm && afterMm === level.afterMm,
    );
    if (at === undefined || interval < 0) continue;
    // One point for one place of the plane, whichever wall it came from. A
    // curve that is divided from its other end rounds the same place differently.
    const places: Map<string, number[]> = new Map();
    function place(p: Readonly<AutoMovieVector3Tuple>): number {
      const same: number[] = known.get(p.join(",")) ?? [];
      const [x, y]: Readonly<AutoMovieVector2Tuple> = projectRecoveryPlanePoint(
        input.frame,
        [...p],
      );
      const column: number = Math.floor(x / rounding),
        row: number = Math.floor(y / rounding);
      let point: number | undefined;
      for (let i: number = -1; i <= 1 && point === undefined; i++)
        for (let j: number = -1; j <= 1 && point === undefined; j++)
          point = places.get(`${column + i}:${row + j}`)?.find((
            candidate: number,
          ): boolean => {
            const [u, v]: Readonly<AutoMovieVector2Tuple> = plane(candidate);
            return Math.hypot(u - x, v - y) <= rounding;
          });
      if (point === undefined) {
        point = same[0] ?? positions.push(...p) / 3 - 1;
        const key: string = `${column}:${row}`;
        places.set(key, [...(places.get(key) ?? []), point]);
      }
      for (const other of same) if (other !== point) alias.set(other, point);
      return point;
    }
    for (
      const [group, incidence] of
      input.loft.intervals[interval]!.groups.entries()
    ) {
      if (!incidence.supported) continue;
      const below: number[][] = incidence.before.map((loop: number): number[] =>
        input.borders[firstBorder[at]! + loop]!.map(place),
      ),
        above: number[][] = incidence.after.map((loop: number): number[] =>
          input.borders[firstBorder[at + 1]! + loop]!.map(place),
        );
      const splits: Map<string, number[]> = new Map();
      conform(below, above, splits);
      conform(above, below, splits);
      if (splits.size > 0) divide(splits);
      const open: Map<string, [number, number][]> = new Map();
      for (const ring of below)
        for (const [i, from] of ring.entries()) {
          const to: number = ring[(i + 1) % ring.length]!;
          const key: string = `${from}:${to}`;
          const list: [number, number][] | undefined = open.get(key);
          if (list === undefined) open.set(key, [[from, to]]);
          else list.push([from, to]);
        }
      const lines: [number, number][] = [];
      for (const ring of above)
        for (const [i, from] of ring.entries()) {
          const to: number = ring[(i + 1) % ring.length]!;
          // The wall above has the same line on its other side.
          if (open.get(`${from}:${to}`)?.pop() === undefined)
            lines.push([to, from]);
        }
      for (const list of open.values()) lines.push(...list);
      const first: number = emitted;
      let reason: string | null = null;
      for (const region of traceRecoveryLevelRegions(lines, plane)) {
        const flat: number[][] | string = fill(region);
        if (typeof flat === "string") reason = flat;
        else {
          patches.push(...flat);
          emitted += flat.length;
        }
      }
      joins.push({
        interval,
        group,
        firstTriangle: first,
        triangleCount: emitted - first,
        reason,
      });
    }
  }
  function fill(region: IRecoveryLevelRegion): number[][] | string {
    const point = (p: number): IAutoMovieVector2 => {
      const [x, y]: Readonly<AutoMovieVector2Tuple> = plane(p);
      return { x, y };
    };
    const cut: ReturnType<typeof AutoMovieGeometryPlanarAreaOperations.triangulateRegion> =
      AutoMovieGeometryPlanarAreaOperations.triangulateRegion(
        region.outer.map(point),
        region.holes.map((hole: number[]): IAutoMovieVector2[] =>
          hole.map(point),
        ),
        "flat piece",
      );
    if (!cut.success)
      return cut.errors.map(({ reason }): string => reason).join("; ");
    const source: number[] = [region.outer, ...region.holes].flat();
    const corners: number[] = cut.value.triangles.map(
      (i: number): number => source[cut.value.sourceIndices[i]!]!,
    );
    return Array.from(
      { length: corners.length / 3 },
      (_: unknown, i: number): number[] => {
        const [a, b, c]: number[] = corners.slice(3 * i, 3 * i + 3);
        return region.upward ? [a!, b!, c!] : [a!, c!, b!];
      },
    );
  }
  /** Give the borders of one side the points that the other side has on a shared line. */
  function conform(
    rings: number[][],
    others: readonly number[][],
    splits: Map<string, number[]>,
  ): void {
    const steps: Map<number, [number[], number][]> = new Map();
    for (const other of others)
      for (const [i, point] of other.entries()) {
        const list: [number[], number][] | undefined = steps.get(point);
        if (list === undefined) steps.set(point, [[other, i]]);
        else list.push([other, i]);
      }
    for (const [r, ring] of rings.entries())
      rings[r] = ring.flatMap((from: number, i: number): number[] => {
        const to: number = ring[(i + 1) % ring.length]!;
        for (const [other, start] of steps.get(from) ?? []) {
          const inner: number[] = [];
          for (let k: number = 1; k <= other.length; k++) {
            const point: number = other[(start + k) % other.length]!;
            if (point === to) {
              if (inner.length === 0) return [from];
              splits.set(`${from}:${to}`, inner);
              return [from, ...inner];
            }
            if (!near(from, to, point)) break;
            inner.push(point);
          }
        }
        return [from];
      });
  }
  function near(from: number, to: number, point: number): boolean {
    const a: Readonly<AutoMovieVector2Tuple> = plane(from),
      b: Readonly<AutoMovieVector2Tuple> = plane(to),
      p: Readonly<AutoMovieVector2Tuple> = plane(point);
    const x: number = b[0] - a[0],
      y: number = b[1] - a[1],
      square: number = x * x + y * y;
    const along: number = Math.max(
      0,
      Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / square),
    );
    return Math.hypot(p[0] - a[0] - along * x, p[1] - a[1] - along * y) <=
      input.chordTolerance;
  }
  /** Divide the wall's triangles where their border line got new points. */
  function divide(splits: ReadonlyMap<string, readonly number[]>): void {
    for (const triangle of triangles)
      for (
        const corners of
        triangle.pieces.length > 0 ? [...triangle.pieces] : [triangle.corners]
      ) {
        const own: number[] = corners.map(
          (i: number): number => alias.get(i) ?? i,
        );
        for (let k: number = 0; k < 3; k++) {
          const a: number = own[k]!,
            b: number = own[(k + 1) % 3]!,
            apex: number = own[(k + 2) % 3]!;
          const forward: readonly number[] | undefined = splits.get(
            `${a}:${b}`,
          ),
            backward: readonly number[] | undefined = splits.get(`${b}:${a}`);
          const inner: readonly number[] | undefined = forward ??
            (backward === undefined ? undefined : [...backward].reverse());
          if (inner === undefined) continue;
          const line: number[] = [a, ...inner, b];
          const rest: number[][] = triangle.pieces.filter(
            (piece: number[]): boolean => piece !== corners,
          );
          triangle.pieces = [
            ...rest,
            ...line.slice(1).map((point: number, i: number): number[] => [line[i]!, point, apex]),
          ];
          break;
        }
      }
  }
  const starts: number[] = [];
  const drawn: number[][] = [];
  for (const { corners, pieces } of triangles) {
    starts.push(drawn.length);
    drawn.push(...(pieces.length > 0 ? pieces : [corners]));
  }
  starts.push(drawn.length);
  const walls: number = drawn.length;
  drawn.push(...patches);
  const kept: Map<number, number> = new Map();
  const compact: number[] = [];
  const indices: number[] = drawn.flat().map((i: number): number => {
    const point: number = alias.get(i) ?? i;
    const old: number | undefined = kept.get(point);
    if (old !== undefined) return old;
    const next: number = compact.push(positions[3 * point]!, positions[3 * point + 1]!, positions[3 * point + 2]!) / 3 - 1;
    kept.set(point, next);
    return next;
  });
  return {
    positions: compact,
    indices,
    ranges: input.ranges.map(({ firstTriangle, triangleCount }) => ({
      firstTriangle: starts[firstTriangle]!,
      triangleCount: starts[firstTriangle + triangleCount]! - starts[firstTriangle]!,
    })),
    joins: joins.map(
      (join: IAutoMovieRecoveryLevelJoin): IAutoMovieRecoveryLevelJoin => ({
        ...join,
        firstTriangle: join.firstTriangle + walls,
      }),
    ),
  };
}

interface ITriangle {
  corners: number[];
  /** What took its place after its border line got new points. */
  pieces: number[][];
}
