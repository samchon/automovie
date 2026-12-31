import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarAreaOperations,
} from "@automovie/geometry";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieContourLoft64,
  IAutoMovieCubicBezierCurve64,
  IAutoMoviePlaneFrame,
  IAutoMovieVector2,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryLevel,
  IAutoMovieRecoveryLevelJoin,
} from "../contracts";

import { projectRecoveryPlanePoint } from "../mesh-measurement/projectRecoveryPlanePoint";
import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { readRecoveryMeshEdge } from "../mesh-topology/readRecoveryMeshEdge";
import type { IRecoveryLevelJoin } from "./IRecoveryLevelJoin";
import type { IRecoveryLevelRegion } from "./IRecoveryLevelRegion";
import type { IRecoveryLevelWall } from "./IRecoveryLevelWall";
import { locateRecoveryCubicPoint } from "./locateRecoveryCubicPoint";
import { matchRecoveryCubicSpans } from "./matchRecoveryCubicSpans";
import { prepareRecoveryCubicJet } from "./prepareRecoveryCubicJet";
import { traceRecoveryLevelRegions } from "./traceRecoveryLevelRegions";

/**
 * Join the walls below and above every height where a swept surface changes.
 *
 * The two cuts of a height lie in one plane. Where curves run together they
 * have the same coefficients, so the walls share the line, and its points become
 * one. The curves below, less those above, plus the border of the mesh in the
 * plane enclose its flat pieces. These are divided into triangles between the
 * points that the walls already have. So the joint has no gap and moves
 * nothing, and an open mesh keeps its border open.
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
  /** Surfaces through open curves. Omitted when they are not built. */
  walls?: readonly IRecoveryLevelWall[];
  /** The saved open curves of each section. */
  open: readonly (readonly IAutoMovieCubicBezierCurve64[])[];
  frame: IAutoMoviePlaneFrame;
  /** Largest distance of a border line from its curve, in the unit of the positions. */
  chordTolerance: number;
  /** The unit of the curves in that of the positions. */
  scale: number;
}): IRecoveryLevelJoin {
  const walls: readonly IRecoveryLevelWall[] = input.walls ?? [];
  const positions: number[] = Array.from(input.positions);
  const triangles: number[][] = [];
  function take(indices: ArrayLike<number>, offset: number): void {
    for (let i: number = 0; i < indices.length; i += 3)
      triangles.push([indices[i]! + offset, indices[i + 1]! + offset, indices[i + 2]! + offset]);
  }
  take(input.indices, 0);
  const wallStarts: number[] = [];
  for (const wall of walls) {
    wallStarts.push(triangles.length);
    take(wall.indices, positions.length / 3);
    for (let i: number = 0; i < wall.positions.length; i++)
      positions.push(wall.positions[i]!);
  }
  wallStarts.push(triangles.length);
  const known: Map<number, Map<number, Map<number, number[]>>> = new Map();
  for (let i: number = 0; i < positions.length / 3; i++) {
    const row: Map<number, Map<number, number[]>> = known.get(positions[3 * i]!) ??
      new Map();
    const cell: Map<number, number[]> = row.get(positions[3 * i + 1]!) ??
      new Map();
    const list: number[] = cell.get(positions[3 * i + 2]!) ?? [];
    list.push(i);
    cell.set(positions[3 * i + 2]!, list);
    row.set(positions[3 * i + 1]!, cell);
    known.set(positions[3 * i]!, row);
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
  /** The new points on a wall's border line, from its smaller point number to the larger. */
  const splits: Map<number, number[]> = new Map();
  const patches: number[][] = [];
  const joins: IAutoMovieRecoveryLevelJoin[] = [];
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
  const intervals = new Map<number, Map<number, number>>();
  for (const [i, { beforeMm, afterMm }] of input.loft.intervals.entries()) {
    let ends = intervals.get(beforeMm);
    if (!ends) intervals.set(beforeMm, ends = new Map());
    if (!ends.has(afterMm)) ends.set(afterMm, i);
  }
  const wallEnds = new Map<number, Map<number, IRecoveryLevelWall["ends"][number]>>();
  for (const wall of walls)
    for (const end of wall.ends) {
      let ends = wallEnds.get(end.section);
      if (!ends) wallEnds.set(end.section, ends = new Map());
      if (!ends.has(end.arc)) ends.set(end.arc, end);
    }
  for (const level of input.levels) {
    const at: number | undefined = bySection.get(level.beforeMm);
    const interval: number | undefined = intervals.get(level.beforeMm)?.get(
      level.afterMm,
    );
    if (at === undefined || interval === undefined) continue;
    // One point for one place of the plane, whichever wall it came from. A
    // curve that is divided from its other end rounds the same place differently.
    const places: Map<number, Map<number, number[]>> = new Map();
    function place(p: Readonly<AutoMovieVector3Tuple>): number {
      const same: number[] = known.get(p[0])?.get(p[1])?.get(p[2]) ?? [];
      const [x, y]: Readonly<AutoMovieVector2Tuple> = projectRecoveryPlanePoint(
        input.frame,
        [...p],
      );
      const column: number = Math.floor(x / rounding),
        row: number = Math.floor(y / rounding);
      let point: number | undefined;
      for (let i: number = -1; i <= 1 && point === undefined; i++)
        for (let j: number = -1; j <= 1 && point === undefined; j++)
          point = places.get(column + i)?.get(row + j)?.find((
            candidate: number,
          ): boolean => {
            const [u, v]: Readonly<AutoMovieVector2Tuple> = plane(candidate);
            return AutoMovieGeometryMath.hypot(u - x, v - y) <= rounding;
          });
      if (point === undefined) {
        point = same[0] ?? positions.push(...p) / 3 - 1;
        const cells: Map<number, number[]> = places.get(column) ?? new Map();
        cells.set(row, [...(cells.get(row) ?? []), point]);
        places.set(column, cells);
      }
      for (const other of same) if (other !== point) alias.set(other, point);
      return point;
    }
    const scaled = (
      p: Readonly<AutoMovieVector3Tuple>,
    ): AutoMovieVector3Tuple =>
      [p[0] * input.scale, p[1] * input.scale, p[2] * input.scale];
    const edgeLines = new Map<number, ILine[]>();
    for (
      const [group, incidence] of
      input.loft.intervals[interval]!.groups.entries()
    ) {
      if (!incidence.supported) continue;
      const first: number = patches.length;
      const piece: IAutoMovieRecoveryLevel.IPiece | undefined = level.pieces?.[group];
      let reason: string | null = null;
      // An open curve that goes on has one surface through this height.
      if (piece === undefined || !piece.continues || piece.before.length === 0) {
        const lines: ILine[] = [];
        edgeLines.clear();
        for (const [side, section, loops, arcs] of [
          [1, at, incidence.before, piece?.before ?? []],
          [-1, at + 1, incidence.after, piece?.after ?? []],
        ] as const) {
          for (const loop of loops) {
            const { curve, winding }: IAutoMovieContourLoft64.ISectionLoop = input.loft.sections[section]!.loops[loop]!;
            const drawn: readonly Readonly<AutoMovieVector3Tuple>[] | undefined =
              input.borders[firstBorder[section]! + loop];
            if (drawn === undefined)
              reason ??= "A closed curve at this height has no surface";
            else if (!draw(curve, winding, side, drawn, lines))
              reason ??=
                "A wall does not pass the joints of its curve at this height";
          }
          for (const arc of arcs) {
            const end = wallEnds.get(section)?.get(arc);
            if (end === undefined)
              reason ??= "An open curve at this height has no surface";
            else if (
              !draw(input.open[section]![arc]!, end.winding, side, end.points, lines)
            )
              reason ??=
                "A wall does not pass the joints of its curve at this height";
          }
        }
        for (const { curve, winding } of piece?.borders ??
          [])
          draw(curve, winding, 1, null, lines);
        const edges: [number, number][] = reason === null ? enclose(lines) : [];
        const balance: Map<number, number> = new Map();
        for (const [from, to] of edges) {
          balance.set(from, (balance.get(from) ?? 0) + 1);
          balance.set(to, (balance.get(to) ?? 0) - 1);
        }
        if ([...balance.values()].some((count: number): boolean => count !== 0))
          reason ??= "The lines at this height do not enclose its flat pieces";
        if (reason === null)
          for (const region of traceRecoveryLevelRegions(edges, plane)) {
            const flat: number[][] | string = fill(region);
            if (typeof flat === "string") reason = flat;
            else patches.push(...flat);
          }
      }
      joins.push({
        interval,
        group,
        firstTriangle: first,
        triangleCount: patches.length - first,
        reason,
      });
    }
    /**
     * Enter the spans of one curve into the lines of its group.
     *
     * @param side What the line counts in the border of the flat pieces.
     * @param drawn The points a wall has on the curve, or null without a wall.
     * @returns Whether the wall's points contain every joint of the curve.
     */
    function draw(
      curve: IAutoMovieCubicBezierCurve64,
      winding: 1 | -1,
      side: 1 | -1,
      drawn: readonly Readonly<AutoMovieVector3Tuple>[] | null,
      lines: ILine[],
    ): boolean {
      const spans: AutoMovieCubicBezierControls3[] = curve.spans.map(
        (
          span: AutoMovieCubicBezierControls3,
        ): AutoMovieCubicBezierControls3 => {
          const [a, b, c, d]: AutoMovieVector3Tuple[] = span.map(scaled);
          return winding > 0 ? [a!, b!, c!, d!] : [d!, c!, b!, a!];
        },
      );
      if (winding < 0) spans.reverse();
      const placed: number[] = (drawn ?? []).map(place);
      const points: number[] = placed.filter(
        (point: number, i: number): boolean =>
          point !== (i > 0 ? placed[i - 1] : curve.closed ? placed[placed.length - 1] : undefined),
      );
      // The points of a curve that runs backwards begin before its last joint.
      const start: number = place(spans[0]![0]);
      let cursor: number =
        points[0] === start
          ? 0
          : points[points.length - 1] === start
            ? points.length - 1
            : points.indexOf(start);
      if (drawn !== null && cursor < 0) return false;
      for (const controls of spans) {
        const from: number = place(controls[0]),
          to: number = place(controls[3]);
        const inner: number[] = [];
        if (drawn !== null)
          for (let steps: number = 0;; steps++) {
            cursor = curve.closed ? (cursor + 1) % points.length : cursor + 1;
            if (cursor >= points.length || steps > points.length) return false;
            if (points[cursor] === to) break;
            inner.push(points[cursor]!);
          }
        let along: 1 | -1 | 0 = 0;
        const key = keyRecoveryMeshEdge(from, to);
        const candidates = edgeLines.get(key);
        const line = candidates?.find((candidate: ILine): boolean => {
          along = matchRecoveryCubicSpans(candidate.controls, controls, rounding);
          return along !== 0;
        });
        if (line === undefined) {
          const added: ILine = {
            controls,
            from,
            to,
            count: side,
            runs: drawn === null ? [] : [inner],
          };
          lines.push(added);
          if (!candidates) edgeLines.set(key, [added]);
          else candidates.push(added);
        } else {
          line.count += side * along;
          if (drawn !== null)
            line.runs.push(along > 0 ? inner : inner.reverse());
        }
      }
      return true;
    }
    /** Give every line all points that lie on it, and list what remains of the border. */
    function enclose(lines: readonly ILine[]): [number, number][] {
      const counts: Map<number, number> = new Map();
      for (const { controls, from, to, count, runs } of lines) {
        const parameters: Map<number, number> = new Map();
        const jet: ReturnType<typeof prepareRecoveryCubicJet> | undefined =
          runs.length > 0 ? prepareRecoveryCubicJet(controls) : undefined;
        for (const run of runs) {
          let last: number = 0;
          for (const point of run) {
            last = parameters.get(point) ?? locateRecoveryCubicPoint(
              controls,
              [positions[3 * point]!, positions[3 * point + 1]!, positions[3 * point + 2]!],
              last,
              jet,
            );
            parameters.set(point, last);
          }
        }
        if (runs.length === 0) {
          const polygon = controls.map((p): AutoMovieVector3Tuple => [...p]);
          for (const t of divideCubic(controls, input.chordTolerance))
            parameters.set(place(AutoMovieGeometryBernsteinAlgebra64.value(polygon, t)), t);
        }
        parameters.delete(from);
        parameters.delete(to);
        const inner: number[] = [...parameters]
          .sort(([, a]: [number, number], [, b]: [number, number]): number => a - b)
          .map(([point]: [number, number]): number => point);
        const places: Map<number, number> = new Map(
          inner.map((point: number, i: number): [number, number] => [point, i]),
        );
        for (const run of runs) {
          let done: number = -1;
          for (const [i, point] of [...run, to].entries()) {
            const reached: number = i === run.length
              ? inner.length
              : places.get(point)!;
            const added: number[] = inner.slice(done + 1, reached);
            const previous: number = i === 0 ? from : run[i - 1]!;
            if (added.length > 0)
              splits.set(keyRecoveryMeshEdge(previous, point), previous < point ? added : added.reverse());
            done = reached;
          }
        }
        if (count === 0) continue;
        const all: number[] = [from, ...inner, to];
        for (let i: number = 1; i < all.length; i++) {
          const key: number = keyRecoveryMeshEdge(all[i - 1]!, all[i]!);
          counts.set(
            key,
            (counts.get(key) ?? 0) + (all[i - 1]! < all[i]! ? count : -count),
          );
        }
      }
      return [...counts].flatMap(
        ([key, count]: [number, number]): [number, number][] => {
          const [low, high]: [number, number] = readRecoveryMeshEdge(key);
          if (low === high) return [];
          return Array.from(
            { length: Math.abs(count) },
            (): [number, number] => (count > 0 ? [low, high] : [high, low]),
          );
        },
      );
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
  /** Divide a wall's triangle where its border lines got new points. */
  function divide(corners: number[]): number[][] {
    for (let k: number = 0; k < 3; k++) {
      const a: number = corners[k]!,
        b: number = corners[(k + 1) % 3]!,
        apex: number = corners[(k + 2) % 3]!;
      const added: readonly number[] | undefined = splits.get(
        keyRecoveryMeshEdge(a, b),
      );
      if (added === undefined) continue;
      const line: number[] = [a, ...(a < b ? added : [...added].reverse()), b];
      return line.slice(1).flatMap((point: number, i: number): number[][] =>
        divide([line[i]!, point, apex]),
      );
    }
    return [corners];
  }
  const starts: number[] = [];
  const drawn: number[][] = [];
  function emit(list: readonly number[][]): void {
    for (const corners of list) {
      starts.push(drawn.length);
      drawn.push(
        ...divide(corners.map((point: number): number => alias.get(point) ?? point)),
      );
    }
  }
  const own: number = input.indices.length / 3;
  emit(triangles.slice(0, own));
  const flat: number = drawn.length;
  drawn.push(...patches);
  emit(triangles.slice(own));
  starts.push(drawn.length);
  const startOf = (triangle: number): number => (triangle === own
    ? flat
    : starts[triangle]!);
  const kept: Map<number, number> = new Map();
  const compact: number[] = [];
  const indices: number[] = drawn.flat().map((point: number): number => {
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
      firstTriangle: startOf(firstTriangle),
      triangleCount: startOf(firstTriangle + triangleCount) - startOf(firstTriangle),
    })),
    walls: walls.map((_: IRecoveryLevelWall, i: number) => ({
      firstTriangle: starts[wallStarts[i]!]!,
      triangleCount: starts[wallStarts[i + 1]!]! - starts[wallStarts[i]!]!,
    })),
    joins: joins.map(
      (join: IAutoMovieRecoveryLevelJoin): IAutoMovieRecoveryLevelJoin => ({
        ...join,
        firstTriangle: join.firstTriangle + flat,
      }),
    ),
  };
}

/** Even parameters between the ends of a cubic whose chords stay within a tolerance. */
function divideCubic(
  controls: AutoMovieCubicBezierControls3,
  tolerance: number,
): number[] {
  const bend: number = Math.max(
    ...[0, 1].map((k: number): number =>
      AutoMovieGeometryMath.norm([0, 1, 2].map((axis: number): number =>
        controls[k]![axis]! - 2 * controls[k + 1]![axis]! + controls[k + 2]![axis]!,
      )),
    ),
  );
  // The second derivative is at most six times this, and a chord over a step h
  // misses the curve by at most h * h / 8 of it.
  const steps: number = Math.max(
    1,
    Math.ceil(Math.sqrt((6 * bend) / (8 * tolerance))),
  );
  return Array.from(
    { length: steps - 1 },
    (_: unknown, i: number): number => (i + 1) / steps,
  );
}

/** One cubic line in the plane of a height. */
interface ILine {
  controls: AutoMovieCubicBezierControls3;
  from: number;
  to: number;
  /** How often it borders the flat pieces along its direction. */
  count: number;
  /** For each wall on it, the wall's points between the ends, in its direction. */
  runs: number[][];
}
