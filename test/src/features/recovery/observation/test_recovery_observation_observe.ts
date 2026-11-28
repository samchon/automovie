import type { IAutoMovieRecoverySourceLineage } from "@automovie/interface";
import { AutoMovieRecoveryObservation } from "@automovie/recovery";
import { TestValidator } from "@nestia/e2e";

/**
 * Acquisition lineage preserves original face ordinals without entering
 * source-free geometry.
 *
 * Scenarios:
 *
 * 1. An interior tetrahedron cut identifies the three original side faces and its
 *    published closed curve.
 * 2. An open triangle identifies its published open report, while exhausted
 *    fitting reports a failed contour.
 * 3. A lineage observer leaves the observation and the source arrays unchanged.
 * 4. A thrown callback fails the whole operation; callback-triggered and prior
 *    cancellation publish no value.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names closed and open contour lineage, refusal and callback effects.
 * @evidence contracts/development/testing.md#behavioral-verification Observes a tetrahedron and a triangle with lineage callbacks, contrasts source-free outputs, and exercises cancellation and failing callbacks.
 * @evidence contracts/development/testing.md#independent-expectations The tetrahedron cut intersects three authored side faces and the triangle contributes one original face. Those known IDs determine expected lineage.
 */
export function test_recovery_observation_observe(): void {
  const input: Parameters<typeof AutoMovieRecoveryObservation.observeMesh>[0] =
    {
      verticesMm: [
        [0, 0, 0],
        [3, 0, 0],
        [0, 0, 3],
        [0, 3, 0],
      ],
      triangles: [
        [0, 3, 1],
        [0, 2, 3],
        [0, 1, 2],
        [1, 3, 2],
      ],
      axis: [0, 1, 0],
      reference: [1, 0, 0],
      stepMm: 1,
      toleranceMm: 0.01,
      chordToleranceMm: 0.01,
      maxSections: 32,
      maxSpans: 32,
      exactCoordinateAliases: false,
      sourceOrientationSign: 1,
      cornerDegrees: 45,
    };
  const before: string = JSON.stringify(input);
  const baseline: ReturnType<typeof AutoMovieRecoveryObservation.observeMesh> =
    AutoMovieRecoveryObservation.observeMesh(input);
  const records: IAutoMovieRecoverySourceLineage[] = [];
  const observed: ReturnType<typeof AutoMovieRecoveryObservation.observeMesh> =
    AutoMovieRecoveryObservation.observeMesh(input, {
      onSourceLineage: (record: IAutoMovieRecoverySourceLineage): void => {
        records.push({
          ...record,
          sourceTriangleIds: [...record.sourceTriangleIds],
        });
      },
    });
  if (
    ((!baseline.success || baseline.type !== "complete") &&
      (!baseline.success || baseline.type !== "partial")) ||
    ((!observed.success || observed.type !== "complete") &&
      (!observed.success || observed.type !== "partial"))
  )
    throw new Error(
      "Generic tetrahedron observation must publish coefficients",
    );
  TestValidator.equals(
    "observer leaves source-free result unchanged",
    JSON.stringify(observed.value),
    JSON.stringify(baseline.value),
  );
  TestValidator.equals(
    "source arrays remain unchanged",
    JSON.stringify(input),
    before,
  );
  const interior: IAutoMovieRecoverySourceLineage[] = records.filter(
    (record: IAutoMovieRecoverySourceLineage): boolean =>
      record.coordinateMm > 0 && record.coordinateMm < 3,
  );
  TestValidator.predicate("interior cuts deliver lineage", interior.length > 0);
  for (const record of interior) {
    TestValidator.equals(
      "original side ordinals survive",
      [...record.sourceTriangleIds].sort(
        (a: number, b: number): number => a - b,
      ),
      [0, 1, 3],
    );
    TestValidator.equals(
      "interior cut is closed",
      record.publication.success
        ? record.publication.type
        : record.publication.type,
      "closed",
    );
    if (!record.publication.success || record.publication.type !== "closed")
      throw new Error("Closed tetrahedron cut expected");
    const section: (typeof observed.value.loft.sections)[number] | undefined =
      observed.value.loft.sections.find(
        (candidate: (typeof observed.value.loft.sections)[number]): boolean =>
          candidate.coordinateMm === record.coordinateMm,
      );
    TestValidator.equals(
      "lineage names its published curve",
      section?.loops[record.publication.loopIndex]?.curve.name,
      record.publication.curveName,
    );
  }
  const open: Parameters<typeof AutoMovieRecoveryObservation.observeMesh>[0] = {
    ...input,
    verticesMm: [
      [0, 0, 0],
      [3, 0, 0],
      [0, 3, 0],
    ],
    triangles: [[0, 1, 2]],
  };
  const openRecords: IAutoMovieRecoverySourceLineage[] = [];
  const opened: ReturnType<typeof AutoMovieRecoveryObservation.observeMesh> =
    AutoMovieRecoveryObservation.observeMesh(open, {
      onSourceLineage: (record: IAutoMovieRecoverySourceLineage): void => {
        openRecords.push(record);
      },
    });
  if (
    (!opened.success || opened.type !== "complete") &&
    (!opened.success || opened.type !== "partial")
  )
    throw new Error("Open triangle must retain its partial observation");
  TestValidator.predicate(
    "open contours deliver lineage",
    openRecords.some(
      (record: IAutoMovieRecoverySourceLineage): boolean =>
        record.publication.success && record.publication.type === "open",
    ),
  );
  for (const record of openRecords) {
    if (!record.publication.success || record.publication.type !== "open")
      continue;
    TestValidator.equals(
      "open source face ordinal",
      record.sourceTriangleIds,
      [0],
    );
    const report: (typeof opened.value.reports)[number] | undefined =
      opened.value.reports.find(
        (candidate: (typeof opened.value.reports)[number]): boolean =>
          candidate.coordinateMm === record.coordinateMm,
      );
    TestValidator.equals(
      "lineage names its open report",
      report?.open[record.publication.reportIndex]?.curve.name,
      record.publication.curveName,
    );
  }
  const failedRecords: IAutoMovieRecoverySourceLineage[] = [];
  AutoMovieRecoveryObservation.observeMesh(
    { ...input, maxSpans: 1 },
    {
      onSourceLineage: (record: IAutoMovieRecoverySourceLineage): void => {
        failedRecords.push(record);
      },
    },
  );
  TestValidator.predicate(
    "local fitting failure retains lineage",
    failedRecords.some(
      (record: IAutoMovieRecoverySourceLineage): boolean =>
        !record.publication.success &&
        record.publication.type === "failed" &&
        record.publication.diagnostic.length > 0,
    ),
  );
  let delivered: number = 0;
  const failed: ReturnType<typeof AutoMovieRecoveryObservation.observeMesh> =
    AutoMovieRecoveryObservation.observeMesh(input, {
      onSourceLineage: (): void => {
        delivered++;
        throw new Error("lineage observer failed");
      },
    });
  TestValidator.equals(
    "callback exception fails observation",
    failed.success ? failed.type : failed.type,
    "failed",
  );
  TestValidator.equals(
    "observer exception remains visible",
    failed.diagnostics,
    ["lineage observer failed"],
  );
  TestValidator.equals("failed callback stops delivery", delivered, 1);
  TestValidator.predicate(
    "failed observer publishes no value",
    (!failed.success || failed.type !== "complete") &&
      (!failed.success || failed.type !== "partial"),
  );
  const during: AbortController = new AbortController();
  const cancelled: ReturnType<typeof AutoMovieRecoveryObservation.observeMesh> =
    AutoMovieRecoveryObservation.observeMesh(input, {
      cancelled: (): boolean => during.signal.aborted,
      onSourceLineage: (): void => {
        delivered++;
        during.abort();
      },
    });
  TestValidator.equals(
    "callback abort cancels observation",
    cancelled.success ? cancelled.type : cancelled.type,
    "cancelled",
  );
  TestValidator.equals("abort stops further delivery", delivered, 2);
  TestValidator.predicate(
    "cancelled observation publishes no value",
    (!cancelled.success || cancelled.type !== "complete") &&
      (!cancelled.success || cancelled.type !== "partial"),
  );
  const preaborted: ReturnType<
    typeof AutoMovieRecoveryObservation.observeMesh
  > = AutoMovieRecoveryObservation.observeMesh(input, {
    cancelled: (): boolean => during.signal.aborted,
    onSourceLineage: (): void => {
      delivered++;
    },
  });
  TestValidator.equals(
    "pre-abort preserves cancellation",
    preaborted.success ? preaborted.type : preaborted.type,
    "cancelled",
  );
  TestValidator.equals("pre-abort delivers no lineage", delivered, 2);
}
