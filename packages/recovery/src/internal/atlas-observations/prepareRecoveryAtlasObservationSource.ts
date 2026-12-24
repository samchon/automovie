import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryAtlasObservationInput,
  IAutoMovieRecoveryAtlasObservationSource,
  IAutoMovieRecoveryEventRegion,
  IAutoMovieRecoveryScalarIndex,
  IAutoMovieRecoveryScalarIntervalsSelection,
} from "@automovie/interface";

import { createRecoveryEventRegion } from "../event-regions/createRecoveryEventRegion";
import {
  selectRecoveryScalarIntervals,
} from "../profile-fitting/selectRecoveryScalarIntervals";
import { createRecoveryScalarIndex } from "../scalar-intervals/createRecoveryScalarIndex";
import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";

/**
 * Prepare the scalar frame and interval index for an immutable registered
 * millimetre mesh.
 */
export function prepareRecoveryAtlasObservationSource(
  input: IAutoMovieRecoveryAtlasObservationInput,
): IAutoMovieRecoveryAtlasObservationSource.IResult {
  if (
    !input.topologyDomain ||
    input.maxIntervals < 1 ||
    input.maxCharts < 1 ||
    input.levelsMm.length < 2 ||
    input.levelsMm.some(
      (level: number, i: number): boolean =>
        i > 0 && level <= input.levelsMm[i - 1]!,
    )
  )
    throw new Error(
      "Increasing automatic levels and positive observation budgets are required",
    );
  if (
    ![
      input.maxSpans,
      input.maxPatchesPerChart,
      input.maxIterations,
      input.tessellation.maxCells,
    ].every((value: number): boolean => value > 0) ||
    input.tessellation.maxVertices < 3 ||
    input.toleranceMm <= 0 ||
    input.tessellation.toleranceMm * METRES_PER_MILLIMETRE <= 0
  )
    throw new Error(
      "Positive fit and realization budgets are required before source observation",
    );
  const order: readonly number[] =
    input.intervalOrder ??
    Array.from(
      { length: input.levelsMm.length - 1 },
      (_: unknown, i: number): number => i,
    );
  const selection: IAutoMovieRecoveryScalarIntervalsSelection.IResult =
    selectRecoveryScalarIntervals(input.levelsMm, order, input.scalarWindowMm);
  const norm: number = Math.hypot(...input.axis);
  if (norm <= 0) throw new Error("A sweep direction is required");
  const heights: number[] = input.verticesMm.map(
    (point: Readonly<AutoMovieVector3Tuple>): number =>
      point.reduce(
        (sum: number, x: number, k: number): number =>
          sum + (x * input.axis[k]!) / norm,
        0,
      ),
  );
  const canon: Int32Array = Int32Array.from(
    input.verticesMm,
    (_: Readonly<AutoMovieVector3Tuple>, i: number): number => i,
  ),
    aliases: Map<string, number> = new Map();
  if (input.exactCoordinateAliases)
    input.verticesMm.forEach(
      (point: Readonly<AutoMovieVector3Tuple>, i: number): void => {
        const key: string = point.join(":");
        if (aliases.has(key)) canon[i] = aliases.get(key)!;
        else aliases.set(key, i);
      },
    );
  const region: (
    query: IAutoMovieRecoveryEventRegion.IQuery,
  ) => IAutoMovieRecoveryEventRegion.IResult = createRecoveryEventRegion({
    verticesMm: input.verticesMm,
    triangles: input.triangles,
    canon,
    heights,
    incidence: input.exactCoordinateAliases ? "canonical" : "raw",
  });
  const index: IAutoMovieRecoveryScalarIndex.ICreateResult = createRecoveryScalarIndex(
    input.triangles,
    heights,
  );

  return { order, selection, heights, region, index };
}
