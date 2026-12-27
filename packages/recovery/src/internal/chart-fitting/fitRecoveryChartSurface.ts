import type {
  AutoMovieVector3Tuple,
  IAutoMoviePolylineFit,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartMap,
  IAutoMovieRecoveryChartSurface,
  IAutoMovieRecoveryError,
} from "../contracts";

import { fitRecoveryChartPath } from "../chart-boundaries/fitRecoveryChartPath";
import { parameterizeRecoveryChart } from "../chart-topology/parameterizeRecoveryChart";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { relocateRecoveryPath } from "../operation-results/relocateRecoveryPath";
import { settleRecoveryInput } from "../operation-settings/settleRecoveryInput";
import { RecoveryTensorSide } from "../tensor-sides/RecoveryTensorSide";
import { deriveRecoveryMapTolerance } from "./deriveRecoveryMapTolerance";
import { fitRecoveryChartLeaf } from "./fitRecoveryChartLeaf";

/**
 * Fit one observed orientable disk with four ordered boundary paths in
 * millimetres. Paths include shared endpoint indices, in bottom, right, top
 * and left order with increasing chart parameters. Supply a complete shared
 * boundary authority or let the owner fit each path. Report numerical fit and
 * map qualifications independently. Charts that share a boundary meet in it;
 * their directions across it are not matched.
 */
export function fitRecoveryChartSurface(
  input: IAutoMovieRecoveryChartSurface.IFitInput,
): IAutoMovieResult<IAutoMovieRecoveryChartSurface.IFitResult, IAutoMovieRecoveryError, IAutoMovieRecoveryChartSurface.IFitResult | null> {
  return settleRecoveryInput(
    input,
    [
      "toleranceMm",
      "maxSpans",
      "cornerDegrees",
      "maxPatches",
      "maxIterations",
      "maxObservationRows",
      "maxRefinements",
      "physicalGradientLengthMm",
    ],
    fit,
  );
}

function fit(
  input: IAutoMovieRecoveryChartSurface.IFitInput,
): IAutoMovieResult<IAutoMovieRecoveryChartSurface.IFitResult, IAutoMovieRecoveryError, IAutoMovieRecoveryChartSurface.IFitResult | null> {
  function refuse(
    path: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      path,
      value,
      "A four-sided chart with complete boundary registration.",
      reason,
      "Correct the named boundary registration.",
    );
  }
  const curves: IAutoMoviePolylineFit[] = [],
    registrations: number[][] = [],
    partitions: number[][] = [];
  for (let side: number = 0; side < 4; side++) {
    const ids: readonly number[] = input.sides[side]!;
    if (
      ids.length < 2 ||
      ids.some(
        (id: number): boolean => id < 0 || id >= input.verticesMm.length,
      )
    )
      return refuse(`$input.sides[${side}]`, ids, "Four nonempty private boundary paths are required");
    if (input.boundaries) {
      if (input.boundaries.length !== 4)
        return refuse(
          "$input.boundaries", input.boundaries.length,
          "A shared authority must supply all four chart boundaries",
        );
      const boundary: NonNullable<typeof input.boundaries>[number] =
        input.boundaries[side]!;
      if (
        boundary.parameters.length !== ids.length ||
        boundary.knots.length !== boundary.fit.curve.spans.length + 1
      )
        return refuse(
          `$input.boundaries[${side}]`, boundary,
          "Shared boundary registration does not address every private observation",
        );
      curves.push(boundary.fit);
      registrations.push([...boundary.parameters]);
      partitions.push([...boundary.knots]);
      continue;
    }
    const fitted: ReturnType<typeof fitRecoveryChartPath> = fitRecoveryChartPath(
      {
        name: `${input.name}.boundary.${side}`,
        pointsMm: ids.map(
          (id: number): Readonly<AutoMovieVector3Tuple> => input.verticesMm[id]!,
        ),
        toleranceMm: input.toleranceMm,
        cornerDegrees: input.cornerDegrees,
        maxSpans: input.maxSpans,
      },
    );
    if (!fitted.success)
      return {
        ...fitted,
        errors: fitted.errors.map((
          finding,
        ): IAutoMovieRecoveryError.IAdmission | IAutoMovieRecoveryError.IUndecided => ({
          ...finding,
          path: relocateRecoveryPath(finding.path, { "$input.pointsMm": `$input.sides[${side}]` }),
        })),
      };
    curves.push(fitted.value.fit);
    registrations.push(fitted.value.parameters);
    partitions.push(fitted.value.knots);
  }
  const fixed: Map<number, IFitFixedEntry> = new Map();
  for (const side of RecoveryTensorSide.ALL)
    for (const [i, vertex] of input.sides[side].entries()) {
      const value: number = registrations[side]![i]!,
        pair: [number, number] = RecoveryTensorSide.point(side, value);
      const previous: IFitPrevious | undefined = fixed.get(vertex);
      if (previous && (previous.u !== pair[0] || previous.v !== pair[1]))
        return refuse(`$input.sides[${side}][${i}]`, { vertex, previous, current: pair }, "Boundary paths disagree at a private chart corner");
      fixed.set(vertex, { vertex, u: pair[0], v: pair[1] });
    }
  const mapped: ReturnType<typeof parameterizeRecoveryChart> = parameterizeRecoveryChart(
    {
      vertices: input.verticesMm.length,
      triangles: input.triangles,
      fixed: [...fixed.values()],
      tolerance: deriveRecoveryMapTolerance(input.verticesMm, input.toleranceMm),
      maxIterations: input.maxIterations,
    },
  );
  if (!mapped.success) return { ...mapped, value: null };
  const map: IAutoMovieRecoveryChartMap.IResult = mapped.value;
  const fitted: ReturnType<typeof fitRecoveryChartLeaf> = fitRecoveryChartLeaf({
    name: input.name,
    verticesMm: input.verticesMm,
    triangles: input.triangles,
    parameters: map.parameters,
    curves,
    knots: [partitions[0]!, partitions[1]!, partitions[2]!, partitions[3]!],
    toleranceMm: input.toleranceMm,
    maxPatches: input.maxPatches,
    maxIterations: input.maxIterations,
    maxObservationRows: input.maxObservationRows,
    maxRefinements: input.maxRefinements,
    physicalGradientLengthMm: input.physicalGradientLengthMm,
  });
  if (!fitted.success && fitted.value === null)
    return { ...fitted, value: null };
  const value: IAutoMovieRecoveryChartSurface.IFitResult = {
    ...fitted.value!,
    boundary: curves,
    map,
    partition: {
      u: [...new Set([...partitions[0]!, ...partitions[2]!])].sort(
        (a: number, b: number): number => a - b,
      ),
      v: [...new Set([...partitions[1]!, ...partitions[3]!])].sort(
        (a: number, b: number): number => a - b,
      ),
    },
  };
  return { ...fitted, value };
}

interface IFitFixedEntry {
  vertex: number;
  u: number;
  v: number;
}

interface IFitPrevious {
  vertex: number;
  u: number;
  v: number;
}
