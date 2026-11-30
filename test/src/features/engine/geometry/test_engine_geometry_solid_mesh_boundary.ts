import {
  AutoMovieEngineConstruction,
  AutoMovieEngineSolidMeshConstraints,
} from "@automovie/engine";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieSolidMeshIncidence,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/predicates";

/**
 * A narrow turn in a periodic boundary keeps the original covered edges.
 *
 * Scenarios:
 *
 * 1. A five-corner boundary across the phase seam has a collinear or nearly
 *    collinear station subdivision. At unit, minute and huge station scales,
 *    three triangles fill it with positive areas and preserve the edge lifts.
 * 2. A walk declaring the same global edge on two different relative covers is
 *    refused before its triangles can project to one indexed edge.
 * 3. Two constraints cross only after lifting across the phase seam. They are
 *    refused without the intersection's shared vertex and split around it when
 *    it is supplied.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the seam subdivision, the preserved lifts and the invalid cover case.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the supplied polygon occurrences through the public boundary triangulator and reads the returned triangle covers and refusal.
 * @evidence contracts/development/testing.md#independent-expectations The lifted polygon's twice-area divided by the station scale is four less the rise. The diagonal from phase seven to nine intersects the horizontal phase-eight edge at station one.
 */
export function test_engine_geometry_solid_mesh_boundary(): void {
  const period: number = 8;
  const walk: IAutoMovieSolidMeshIncidence.IWalk = {
    vertices: [0, 1, 2, 3, 4],
    lifts: [0, 0, 0, 1, 1],
    winding: 0,
  };
  const slope: number = 2 ** -44;
  for (const [rise, scale] of [
    [0, 1],
    [slope, 1],
    [slope, 2 ** -1008],
    [slope, 2 ** 520],
  ] as const) {
    const label: string = `rise ${rise}, scale ${scale}`;
    const chart: Map<number, AutoMovieVector2Tuple> = new Map([
      [0, [0, 7]],
      [1, [scale, 7]],
      [2, [2 * scale, 7 + rise]],
      [3, [2 * scale, 0]],
      [4, [0, 0]],
    ]);
    const result = AutoMovieEngineConstruction.triangulateSolidBoundary(
      chart,
      walk,
      period,
      true,
    );
    if (!result.success) throw new Error(result.reason);
    TestValidator.equals(`three triangles at ${label}`, result.value.length, 3);
    let total: number = 0;
    const uses: Map<string, number> = new Map();
    for (const triangle of result.value) {
      const [a, b, c] = triangle.vertices.map(
        (id, index): AutoMovieVector2Tuple => {
          const point: AutoMovieVector2Tuple = chart.get(id)!;
          return [point[0], point[1] + triangle.lifts[index]! * period];
        },
      );
      const twiceArea: number =
        (b![0] - a![0]) * (c![1] - a![1]) - (b![1] - a![1]) * (c![0] - a![0]);
      TestValidator.predicate(`positive area at ${label}`, twiceArea > 0);
      total += twiceArea;
      for (let i: number = 0; i < 3; ++i) {
        const j: number = (i + 1) % 3;
        const key: string = `${triangle.vertices[i]}/${triangle.vertices[j]}/${triangle.lifts[j]! - triangle.lifts[i]!}`;
        uses.set(key, (uses.get(key) ?? 0) + 1);
      }
    }
    TestValidator.predicate(
      `polygon filled at ${label}`,
      nclose(total / scale, 4 - rise, 8 * Number.EPSILON),
    );
    for (let i: number = 0; i < walk.vertices.length; ++i) {
      const j: number = (i + 1) % walk.vertices.length;
      const key: string = `${walk.vertices[i]}/${walk.vertices[j]}/${walk.lifts[j]! - walk.lifts[i]!}`;
      TestValidator.equals(`boundary ${key} at ${label}`, uses.get(key), 1);
    }
  }

  const aliased = AutoMovieEngineConstruction.triangulateSolidBoundary(
    new Map<number, AutoMovieVector2Tuple>([
      [0, [0, 0]],
      [1, [1, 0]],
      [2, [1, 1]],
    ]),
    { vertices: [0, 1, 2, 0, 1, 2], lifts: [0, 0, 0, 1, 0, 1], winding: 0 },
    period,
    true,
  );
  TestValidator.predicate(
    "a global edge cannot represent both native cover edges",
    !aliased.success &&
      aliased.reason ===
        "kept boundary projects distinct cover edges onto the same global pair",
  );

  const crossed: Map<number, AutoMovieVector2Tuple> = new Map([
    [0, [0, 7]],
    [1, [2, 1]],
    [2, [0, 0]],
    [3, [2, 0]],
  ]);
  const constraints = [
    { a: 0, b: 1, turn: 1 },
    { a: 2, b: 3, turn: 0 },
  ];
  const missing = AutoMovieEngineSolidMeshConstraints.split(
    crossed,
    constraints,
    period,
  );
  TestValidator.predicate(
    "the lifted crossing requires a shared vertex",
    !missing.success &&
      missing.reason ===
        "subconstraints 0 and 1 cross without a supplied shared vertex",
  );
  crossed.set(4, [1, 0]);
  const shared = AutoMovieEngineSolidMeshConstraints.split(
    crossed,
    constraints,
    period,
  );
  if (!shared.success) throw new Error(shared.reason);
  TestValidator.equals(
    "both pieces keep the crossing's authoritative lift",
    shared.value,
    [
      { a: 0, b: 4, turn: 1, sources: [0] },
      { a: 1, b: 4, turn: 0, sources: [0] },
      { a: 2, b: 4, turn: 0, sources: [1] },
      { a: 3, b: 4, turn: 0, sources: [1] },
    ],
  );
}
