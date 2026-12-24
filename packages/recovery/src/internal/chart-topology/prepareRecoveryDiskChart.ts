import type {
  AutoMovieRecoveryRefusalCode,
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryDirectedEdgeIncidence,
  IAutoMovieRecoveryDiskBoundaryPreparation,
  IAutoMovieRecoveryDiskChart,
  IAutoMovieRecoveryObservedMeshTopology,
} from "@automovie/interface";

import {
  prepareRecoveryDiskBoundary,
} from "../chart-boundaries/prepareRecoveryDiskBoundary";
import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import type { IRecoveryChartFaceMeasurement } from "./IRecoveryChartFaceMeasurement";
import { inspectRecoveryFeatureChartTopology } from "./inspectRecoveryFeatureChartTopology";
import { measureRecoveryChartFace } from "./measureRecoveryChartFace";

/**
 * Divides the border of one oriented triangle disk into four sides.
 *
 * The largest boundary turn that reaches `cornerDegrees` anchors the chart;
 * ties break by physical key, then by the whole cyclic key-word context, and
 * indistinguishable contexts fail. Without such a turn the smallest key
 * anchors it. Repeated physical keys require exactly equal coordinates, and
 * private occurrences keep distinct ordinals, paired cut edges and their
 * observations included. The other three corners lie a quarter of the
 * perimeter apart: the largest turn that reaches `cornerDegrees` within an
 * eighth of the perimeter of that place, or the place itself. Such a quarter
 * observation subdivides only the unique incident boundary triangle. Sides run bottom, right, top, left, with top
 * and left reversed so UV increases. Piecewise-linear geometry is preserved in
 * real arithmetic; binary64 interpolation and global source embedding are not
 * certified. Keys, triangles and corner diagnostics stay private fitting
 * observations; partial boundary-arc authority and publication to fields or
 * consumers belong to other stages.
 *
 * @param input The disk's vertices in millimetres, its triangles, one
 *   physical key per vertex and the corner threshold in degrees; the arrays
 *   are only read.
 * @returns The four sides and the subdivided observations, in millimetres in
 *   the input frame.
 * @throws A refusal with its code for fewer than three vertices, no
 *   triangles, a missing key, a threshold outside (0, 180), invalid incidence,
 *   links or orientation, and a subdivision that is not representable.
 */
export function prepareRecoveryDiskChart(
  input: IAutoMovieRecoveryDiskChart.IInput,
): IAutoMovieRecoveryDiskChart.IResult {
  function fail(reason: string, code: AutoMovieRecoveryRefusalCode): never {
    throw new RecoveryRefusal(code, `Unsupported disk chart: ${reason}`);
  }
  const count: number = input.verticesMm.length;
  if (
    count < 3 ||
    !input.triangles.length ||
    input.vertexKeys.length !== count ||
    input.vertexKeys.some((key: string): boolean => !key.length) ||
    input.cornerDegrees <= 0 ||
    input.cornerDegrees >= 180
  )
    fail(
      "positions, physical keys and a corner threshold in (0,180) are required",
      "invalid-input",
    );
  const physicalPositions: Map<
    string,
    Readonly<AutoMovieVector3Tuple>
  > = new Map();
  function admitPhysicalKey(
    key: string,
    point: Readonly<AutoMovieVector3Tuple>,
  ): void {
    const previous: Readonly<AutoMovieVector3Tuple> | undefined =
      physicalPositions.get(key);
    if (
      previous &&
      !previous.every((x: number, k: number): boolean => x === point[k])
    )
      fail("one physical key has conflicting coordinates", "conflict");
    physicalPositions.set(key, point);
  }
  input.vertexKeys.forEach((key: string, id: number): void =>
    admitPhysicalKey(key, input.verticesMm[id]!),
  );
  const boundary: Set<number> = new Set(input.boundaryCycle);
  if (
    input.boundaryCycle.length < 3 ||
    boundary.size !== input.boundaryCycle.length ||
    input.boundaryCycle.some((id: number): boolean => id < 0 || id >= count)
  )
    fail("one unrepeated complete boundary cycle is required", "invalid-input");
  function normal(
    vertices: readonly Readonly<AutoMovieVector3Tuple>[],
    triangle: readonly [number, number, number],
  ): [number, number, number] {
    const { normal: n, length }: IRecoveryChartFaceMeasurement =
      measureRecoveryChartFace(vertices, triangle, fail);
    return [n[0] / length, n[1] / length, n[2] / length];
  }
  const { edges, cycles, components, normals }: IAutoMovieRecoveryObservedMeshTopology =
    inspectRecoveryFeatureChartTopology(fail)(
      input.verticesMm,
      input.triangles,
    );
  if (components.length !== 1)
    fail("source faces are not one edge-connected disk", "not-connected");
  if (
    cycles.length !== 1 ||
    cycles[0]!.length !== input.boundaryCycle.length ||
    count - edges.size + input.triangles.length !== 1
  )
    fail(
      "the complete topology is not a one-boundary genus-zero disk",
      "topology",
    );
  for (let i: number = 0; i < input.boundaryCycle.length; i++) {
    const a: number = input.boundaryCycle[i]!,
      b: number = input.boundaryCycle[(i + 1) % input.boundaryCycle.length]!,
      rows: IAutoMovieRecoveryDirectedEdgeIncidence[] | undefined = edges.get(
        keyRecoveryMeshEdge(a, b),
      );
    if (rows?.length !== 1 || rows[0]!.a !== a || rows[0]!.b !== b)
      fail(
        "the supplied boundary disagrees with coherent source triangle incidence",
        "invalid-input",
      );
  }
  const {
    turns,
    features,
    anchor,
    cycle,
    units,
    total,
    scaled,
    perimeterMm,
  }: IAutoMovieRecoveryDiskBoundaryPreparation.IResult =
    prepareRecoveryDiskBoundary(input, fail);
  const verticesMm: Readonly<AutoMovieVector3Tuple>[] = input.verticesMm.map(
    (p: Readonly<AutoMovieVector3Tuple>): Readonly<AutoMovieVector3Tuple> => [
      ...p,
    ],
  ),
    vertexKeys: string[] = [...input.vertexKeys];
  const insertedBoundaryVertices: IAutoMovieRecoveryDiskChart.IResult["insertedBoundaryVertices"] =
      [],
    cuts: Map<number, IRecoveryDiskChartCutsEntryItem[]> = new Map();
  function ratio(numerator: bigint, denominator: bigint): number {
    const num: IAutoMovieRecoveryDiskBoundaryPreparation.IResultScaledResult =
        scaled(numerator),
      den: IAutoMovieRecoveryDiskBoundaryPreparation.IResultScaledResult =
        scaled(denominator);
    return (num.mantissa / den.mantissa) * 2 ** (num.shift - den.shift);
  }
  // Arc lengths are counted in quarters of the exact unit, so a quarter of the
  // perimeter is `total`.
  const starts: bigint[] = [0n];
  for (const unit of units) starts.push(starts.at(-1)! + 4n * unit);
  const corners: number[] = [cycle[0]!],
    places: bigint[] = [0n];
  let prefix: bigint = 0n,
    edge: number = 0;
  for (let quarter: number = 1; quarter < 4; quarter++) {
    const target: bigint = BigInt(quarter) * total;
    let turned: number = -1;
    for (const feature of features) {
      const at: number = (feature - anchor + cycle.length) % cycle.length,
        away: bigint = 2n * (starts[at]! - target);
      if (away <= -total || away >= total) continue;
      if (
        turned < 0 ||
        turns[feature]! > turns[(turned + anchor) % cycle.length]!
      )
        turned = at;
    }
    if (turned >= 0) {
      corners.push(cycle[turned]!);
      places.push(starts[turned]!);
      continue;
    }
    places.push(target);
    while (4n * (prefix + units[edge]!) < target) {
      prefix += units[edge]!;
      edge++;
    }
    const a: number = cycle[edge]!,
      b: number = cycle[(edge + 1) % cycle.length]!;
    if (target === 4n * prefix) {
      corners.push(a);
      continue;
    }
    if (target === 4n * (prefix + units[edge]!)) {
      corners.push(b);
      continue;
    }
    const offset: bigint = target - 4n * prefix,
      denominator: bigint = 4n * units[edge]!,
      forward: boolean = input.vertexKeys[a]! < input.vertexKeys[b]!;
    const first: number = forward ? a : b,
      last: number = forward ? b : a,
      numerator: bigint = forward ? offset : denominator - offset;
    const fraction: number = ratio(numerator, denominator);
    if (fraction <= 0 || fraction >= 1)
      fail("an interior boundary quarter is not representable", "collapsed");
    const key: string = `disk-boundary:${JSON.stringify([input.vertexKeys[first], input.vertexKeys[last]])}:${fraction}`;
    const from: Readonly<AutoMovieVector3Tuple> = input.verticesMm[first]!,
      to: Readonly<AutoMovieVector3Tuple> = input.verticesMm[last]!;
    const point: Readonly<AutoMovieVector3Tuple> = [
      from[0] + fraction * (to[0] - from[0]),
      from[1] + fraction * (to[1] - from[1]),
      from[2] + fraction * (to[2] - from[2]),
    ];
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      point.some((value: number): boolean => Math.abs(value) === Infinity) ||
      [first, last].some((id: number): boolean =>
        point.every(
          (x: number, k: number): boolean => x === input.verticesMm[id]![k],
        ),
      )
    )
      fail("a new boundary observation collapses to an endpoint", "collapsed");
    admitPhysicalKey(key, point);
    const id: number = verticesMm.length;
    verticesMm.push(point);
    vertexKeys.push(key);
    corners.push(id);
    insertedBoundaryVertices.push({
      id,
      key,
      edgeKeys: [input.vertexKeys[first]!, input.vertexKeys[last]!],
      fractionFromFirst: fraction,
      pointMm: point,
    });
    const word: number = keyRecoveryMeshEdge(a, b),
      rows: IRecoveryDiskChartRow[] = cuts.get(word) ?? [];
    rows.push({ id, offset });
    cuts.set(word, rows);
  }
  const triangles: [number, number, number][] = [];
  input.triangles.forEach(
    (triangle: readonly [number, number, number], face: number): void => {
      const children: [number, number, number][] = [[...triangle]];
      for (let k: number = 0; k < 3; k++) {
        const a: number = triangle[k]!,
          b: number = triangle[(k + 1) % 3]!,
          rows: IRecoveryDiskChartRowsRow[] | undefined = cuts.get(
            keyRecoveryMeshEdge(a, b),
          );
        if (!rows) continue;
        if (edges.get(keyRecoveryMeshEdge(a, b))!.length !== 1)
          fail(
            "a proposed subdivision is not on a unique boundary face",
            "internal",
          );
        const child: number = children.findIndex(
          (item: [number, number, number]): boolean =>
            item.some(
              (id: number, i: number): boolean =>
                id === a && item[(i + 1) % 3] === b,
            ),
        );
        if (child < 0)
          fail(
            "the original boundary segment lost its incident private triangle",
            "internal",
          );
        const current: [number, number, number] = children[child]!,
          at: number = current.indexOf(a),
          opposite: number = current[(at + 2) % 3]!;
        const path: number[] = [
          a,
          ...rows
            .sort((x: { offset: bigint }, y: { offset: bigint }): number =>
              x.offset < y.offset ? -1 : x.offset > y.offset ? 1 : 0,
            )
            .map((row: { id: number }): number => row.id),
          b,
        ];
        children.splice(
          child,
          1,
          ...path
            .slice(1)
            .map((id: number, i: number): [number, number, number] => [
              path[i]!,
              id,
              opposite,
            ]),
        );
      }
      for (const child of children) {
        const n: Readonly<AutoMovieVector3Tuple> = normal(verticesMm, child);
        if (
          n.reduce(
            (sum: number, value: number, k: number): number =>
              sum + value * normals[face]![k]!,
            0,
          ) <= 0
        )
          fail(
            "a subdivided private triangle changed coherent winding",
            "collapsed",
          );
        triangles.push(child);
      }
    },
  );
  const expanded: number[] = [];
  for (let i: number = 0; i < cycle.length; i++) {
    const a: number = cycle[i]!,
      b: number = cycle[(i + 1) % cycle.length]!;
    expanded.push(
      a,
      ...(cuts.get(keyRecoveryMeshEdge(a, b)) ?? []).map(
        (row: { id: number }): number => row.id,
      ),
    );
  }
  const indices: number[] = corners.map((id: number): number =>
    expanded.indexOf(id),
  );
  if (
    new Set(corners).size !== 4 ||
    indices.some(
      (value: number, i: number): boolean =>
        value < 0 || (i > 0 && value <= indices[i - 1]!),
    )
  )
    fail("four ordered distinct chart corners were not established", "collapsed");
  const sides: [number[], number[], number[], number[]] = [
    expanded.slice(indices[0], indices[1]! + 1),
    expanded.slice(indices[1], indices[2]! + 1),
    expanded.slice(indices[2], indices[3]! + 1).reverse(),
    [...expanded.slice(indices[3]), expanded[0]!].reverse(),
  ];
  function lengthMm(side: number): number {
    return (
      perimeterMm *
      ratio((places[side + 1] ?? 4n * total) - places[side]!, 4n * total)
    );
  }
  return {
    verticesMm,
    triangles,
    vertexKeys,
    sides,
    insertedBoundaryVertices,
    cornerRule: {
      anchorKey: input.vertexKeys[cycle[0]!]!,
      anchorTurningDegrees: turns[anchor]!,
      featureThresholdDegrees: input.cornerDegrees,
      selection: features.length
        ? "maximum-qualified-turn-then-key"
        : "minimum-key-without-qualified-turn",
      quarterLengthsMm: [lengthMm(0), lengthMm(1), lengthMm(2), lengthMm(3)],
      perimeterMm,
    },
  };
}

interface IRecoveryDiskChartCutsEntryItem {
  id: number;
  offset: bigint;
}

interface IRecoveryDiskChartRow {
  id: number;
  offset: bigint;
}

interface IRecoveryDiskChartRowsRow {
  id: number;
  offset: bigint;
}
