import { AutoMovieEngineConstruction } from "@automovie/engine";
import type {
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshIncidence,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * `probeSolidMesh` finds a point inside a boundary walk's face, beside any of
 * its edges, not only its first.
 *
 * Walk: the counter-clockwise square (0,1), (1,1), (1,2), (0,2).
 *
 * Scenarios:
 *
 * 1. With no other constraint, the probe stands inside the square.
 * 2. With a sliver constraint from (0.25, 1 + 2^-52) to (0.75, 1 + 2^-52), one
 *    unit in the last place above the first edge (no double lies between them),
 *    no probe beside the first edge is admitted: the probe still stands inside
 *    the square, and not between the first edge and the sliver.
 * 3. On a periodic chart (period 2pi) whose winding walk includes two distinct
 *    vertices one ULP apart at pi and (2pi * 208) / 416, shifting that short
 *    edge by one period collapses its lifted endpoints to one binary64 point:
 *    clearance must still measure point distance without NaN and return a
 *    finite probe strictly on the walk's left side.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names an interior square probe, the nearly blocked first edge and the periodic collapsed-image edge, including the alternative-edge and finite-clearance requirements.
 * @evidence contracts/development/testing.md#behavioral-verification Queries the actual face-probe owner on open, sliver and periodic collapsed-image walks and checks the resulting point against each face side.
 * @evidence contracts/development/testing.md#independent-expectations No binary64 ordinate lies between 1 and its next value, and shifting pi and (2pi * 208) / 416 by +2pi collapses both to the same binary64 double; point-to-point distance remains finite so another edge admits a left-side probe.
 */
export function test_engine_geometry_solid_mesh_probe(): void {
  const square: [number, number][] = [
    [0, 1],
    [1, 1],
    [1, 2],
    [0, 2],
  ];
  const sliver: [number, number][] = [
    [0.25, 1 + 2 ** -52],
    [0.75, 1 + 2 ** -52],
  ];
  const cases: [string, [number, number][][]][] = [
    ["open square", []],
    ["sliver", [sliver]],
  ];
  for (const [name, extra] of cases) {
    const vertices: Map<number, [number, number]> = new Map();
    square.forEach(
      (p: [number, number], k: number): void => void vertices.set(k, p),
    );
    const edges: IAutoMovieSolidMeshConstraints.ISegment[] = square.map(
      (
        _: [number, number],
        k: number,
      ): IAutoMovieSolidMeshConstraints.ISegment => ({
        a: k,
        b: (k + 1) % 4,
        turn: 0,
      }),
    );
    for (const segment of extra) {
      const a: number = vertices.size;
      vertices.set(a, segment[0]!);
      vertices.set(a + 1, segment[1]!);
      edges.push({ a, b: a + 1, turn: 0 });
    }
    const walk: IAutoMovieSolidMeshIncidence.IWalk = {
      vertices: [0, 1, 2, 3],
      lifts: [0, 0, 0, 0],
      winding: 0,
    };
    const result: IAutoMovieResult<readonly [number, number]> =
      AutoMovieEngineConstruction.probeSolidMesh(
        vertices,
        edges,
        walk,
        undefined,
      );
    if (!result.success) throw new Error(`${name}: ${result.reason}`);
    const probe: readonly [number, number] = result.value;
    TestValidator.predicate(
      `${name} inside`,
      probe[0] > 0 && probe[0] < 1 && probe[1] > 1 && probe[1] < 2,
    );
    if (extra.length > 0)
      TestValidator.predicate(
        `${name} not between`,
        !(probe[1] <= 1 + 2 ** -52 && probe[0] >= 0.25 && probe[0] <= 0.75),
      );
  }

  const period: number = 2 * Math.PI;
  const nearPi: number = (period * 208) / 416;
  TestValidator.predicate("distinct before lift", nearPi !== Math.PI);
  TestValidator.predicate(
    "collapsed after +period lift",
    Math.PI + period === nearPi + period,
  );
  const ring: [number, number][] = [
    [28, 0],
    [28, Math.PI / 2],
    [28, Math.PI],
    [28, nearPi],
    [28, (3 * Math.PI) / 2],
  ];
  const periodicVertices: Map<number, [number, number]> = new Map(
    ring.map((p: [number, number], k: number): [number, [number, number]] => [
      k,
      p,
    ]),
  );
  const periodicEdges: IAutoMovieSolidMeshConstraints.ISegment[] = ring.map(
    (
      _: [number, number],
      k: number,
    ): IAutoMovieSolidMeshConstraints.ISegment => ({
      a: k,
      b: (k + 1) % ring.length,
      turn: k + 1 === ring.length ? 1 : 0,
    }),
  );
  const periodicWalk: IAutoMovieSolidMeshIncidence.IWalk = {
    vertices: ring.map((_: [number, number], k: number): number => k),
    lifts: ring.map((): number => 0),
    winding: 1,
  };
  const periodicResult: IAutoMovieResult<readonly [number, number]> =
    AutoMovieEngineConstruction.probeSolidMesh(
      periodicVertices,
      periodicEdges,
      periodicWalk,
      period,
    );
  if (!periodicResult.success)
    throw new Error(`periodic collapsed image: ${periodicResult.reason}`);
  TestValidator.predicate(
    "periodic collapsed image finite left probe",
    Number.isFinite(periodicResult.value[0]) &&
      Number.isFinite(periodicResult.value[1]) &&
      periodicResult.value[0] < 28,
  );
}
