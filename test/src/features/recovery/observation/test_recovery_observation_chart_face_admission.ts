import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryDiskChart,
} from "@automovie/interface";
import {
  AutoMovieRecoveryObservation,
  AutoMovieRecoveryShape,
} from "@automovie/recovery";
import { TestValidator } from "@nestia/e2e";

import { nclose, throwsError } from "../../internal/predicates";

/**
 * Checks face admission in inferred- and supplied-boundary Recovery charts.
 *
 * Scenarios:
 *
 * 1. A 3-4-5 triangle gives one ordered cycle and area six square millimetres.
 * 2. Out-of-range and repeated vertex addresses are refused before source lookup.
 * 3. A supplied square keeps its four sides and exposes the disk's distinct
 *    refusal diagnostics for a collapsed triangle and an invalid address.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the reference triangle and contrasts a collapsed face with an invalid address.
 * @evidence contracts/development/testing.md#behavioral-verification Calls multi-boundary and feature topology admission on the same triangle. A square exercises disk chart sides. The test reads measured area, winding and refusal diagnostics.
 * @evidence contracts/development/testing.md#independent-expectations The 3-4 right triangle has area six and positive z winding. A square perimeter divides at the existing four corners. Index 3 lies outside three vertices, and three collinear vertices span no area.
 */
export function test_recovery_observation_chart_face_admission(): void {
  function fail(reason: string): never {
    throw new Error(reason);
  }
  function edge(a: number, b: number): string {
    return a < b ? `${a}:${b}` : `${b}:${a}`;
  }
  const feature = AutoMovieRecoveryObservation.inspectFeatureChartTopology(
    fail,
    edge,
  );
  const inputs: AutoMovieVector3Tuple[] = [
    [0, 0, 0],
    [4, 0, 0],
    [0, 3, 0],
  ];
  const triangle: [number, number, number][] = [[0, 1, 2]];
  const validMulti = AutoMovieRecoveryShape.analyzeMultiBoundarySurface(
    inputs,
    triangle,
    fail,
    edge,
  );
  const validFeature = feature(inputs, triangle);
  TestValidator.equals("multi-boundary cycle", validMulti.cycles, [[0, 1, 2]]);
  TestValidator.equals("feature cycle", validFeature.cycles, [[0, 1, 2]]);
  TestValidator.predicate(
    "six square millimetres with positive z winding",
    nclose(validMulti.areaMm2, 6) &&
      nclose(validFeature.areas[0]!, 6) &&
      nclose(validFeature.normals[0]![2], 1),
  );
  const disk: IAutoMovieRecoveryDiskChart.IInput = {
    verticesMm: [
      [0, 0, 0],
      [4, 0, 0],
      [4, 4, 0],
      [0, 4, 0],
    ],
    triangles: [
      [0, 1, 2],
      [0, 2, 3],
    ],
    vertexKeys: ["a", "b", "c", "d"],
    boundaryCycle: [0, 1, 2, 3],
    cornerDegrees: 45,
  };
  const validDisk: IAutoMovieRecoveryDiskChart.IResult =
    AutoMovieRecoveryObservation.prepareDiskChart(disk);
  TestValidator.equals(
    "supplied disk retains its four sides",
    validDisk.sides,
    [
      [0, 1],
      [1, 2],
      [3, 2],
      [0, 3],
    ],
  );
  TestValidator.predicate(
    "sixteen-millimetre disk perimeter",
    nclose(validDisk.cornerRule.perimeterMm, 16),
  );

  const outside: [number, number, number][] = [[0, 1, 3]];
  const repeated: [number, number, number][] = [[0, 1, 1]];
  const malformed: [string, () => unknown, string][] = [
    [
      "multi outside index",
      (): unknown =>
        AutoMovieRecoveryShape.analyzeMultiBoundarySurface(
          inputs,
          outside,
          fail,
          edge,
        ),
      "triangle addresses are invalid",
    ],
    [
      "feature outside index",
      (): unknown => feature(inputs, outside),
      "triangle addresses are invalid",
    ],
    [
      "multi repeated index",
      (): unknown =>
        AutoMovieRecoveryShape.analyzeMultiBoundarySurface(
          inputs,
          repeated,
          fail,
          edge,
        ),
      "triangle addresses are invalid",
    ],
    [
      "feature repeated index",
      (): unknown => feature(inputs, repeated),
      "triangle addresses are invalid",
    ],
  ];
  TestValidator.equals(
    "both chart routes refuse each invalid face address at admission",
    malformed
      .filter(([, call, reason]) => !throwsError(call, reason))
      .map(([name]) => name),
    [],
  );
  TestValidator.predicate(
    "disk keeps its own geometry and address diagnostics",
    throwsError(
      (): unknown =>
        AutoMovieRecoveryObservation.prepareDiskChart({
          ...disk,
          verticesMm: [
            [0, 0, 0],
            [4, 0, 0],
            [8, 0, 0],
            [0, 4, 0],
          ],
        }),
      "Unsupported disk chart: a private triangle is degenerate",
    ) &&
      throwsError(
        (): unknown =>
          AutoMovieRecoveryObservation.prepareDiskChart({
            ...disk,
            triangles: [
              [0, 1, 4],
              [0, 2, 3],
            ],
          }),
        "Unsupported disk chart: private triangle addresses are invalid",
      ),
  );
}
