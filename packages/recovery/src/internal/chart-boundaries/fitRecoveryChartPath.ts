import type {
  AutoMovieVector3Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import type { IRecoveryPathCorners } from "../polyline-fitting/IRecoveryPathCorners";
import { findRecoveryPathCorners } from "../polyline-fitting/findRecoveryPathCorners";
import { fitRecoveryBezierPolyline } from "../polyline-fitting/fitRecoveryBezierPolyline";
import type { IRecoveryChartPath } from "./IRecoveryChartPath";

/**
 * Fit one open border path of a chart and place its points on the curve.
 *
 * The curve breaks at the corners of the path. Every point keeps the parameter
 * of the span that was accepted for it, on the scale of the whole curve.
 *
 * @param input The path in millimetres and the fit policy.
 * @returns The fit, the parameters and the knots, or a refusal that addresses
 *   `$input.pointsMm`.
 */
export function fitRecoveryChartPath(
  input: IRecoveryChartPathInput,
): IAutoMovieResult<IRecoveryChartPath, IAutoMovieRecoveryError.IAdmission | IAutoMovieRecoveryError.IUndecided, null> {
  const { corners, unresolved }: IRecoveryPathCorners = findRecoveryPathCorners(
    input.pointsMm,
    false,
    input.cornerDegrees,
  );
  if (unresolved.length)
    return refuseRecoveryAdmission(
      `$input.pointsMm[${unresolved[0]}]`,
      { previous: input.pointsMm[unresolved[0]! - 1], current: input.pointsMm[unresolved[0]!], next: input.pointsMm[unresolved[0]! + 1] },
      "Neighbouring border points at a positive and representable distance.",
      "A private boundary observation edge is collapsed or unrepresentable",
      "Supply distinct neighboring physical observations.",
    );
  const accepted: IRecoveryChartPathSpan[] = [];
  const fitted: ReturnType<typeof fitRecoveryBezierPolyline> = fitRecoveryBezierPolyline(
    {
      name: input.name,
      pointsMm: input.pointsMm,
      closed: false,
      corners,
      toleranceMm: input.toleranceMm,
      maxSpans: input.maxSpans,
      parameterization: "chord",
    },
    (
      span: number,
      first: number,
      last: number,
      parameters: readonly number[],
    ): void => {
      accepted.push({ span, first, last, parameters });
    },
  );
  if (!fitted.success) return { ...fitted, value: null };
  const widths: readonly number[] = fitted.value.curve.phaseIntervals;
  const total: number = widths.reduce(
    (sum: number, width: number): number => sum + width,
    0,
  );
  const knots: number[] = [0];
  for (const width of widths) knots.push(knots.at(-1)! + width / total);
  knots[knots.length - 1] = 1;
  const parameters: number[] = new Array<number>(input.pointsMm.length).fill(0);
  for (const row of accepted)
    for (let i: number = row.first; i <= row.last; i++)
      parameters[i] =
        knots[row.span]! +
        (knots[row.span +
          1]! -
          knots[row.span]!) * row.parameters[i -
          row.first]!;
  parameters[0] = 0;
  parameters[parameters.length - 1] = 1;
  if (
    !parameters.every((x: number, i: number): boolean => i === 0 || x > parameters[i - 1]!)
  )
    return refuseRecoveryAdmission(
      "$input.pointsMm",
      parameters,
      "One increasing curve parameter per border point.",
      "The canonical boundary correspondence is not a strict normalized chart",
      "Supply a border path with resolved distances between its points.",
    );
  return { success: true, value: { fit: fitted.value, parameters, knots } };
}

interface IRecoveryChartPathInput {
  name: string;
  pointsMm: readonly Readonly<AutoMovieVector3Tuple>[];
  toleranceMm: number;
  cornerDegrees: number;
  maxSpans: number;
}

interface IRecoveryChartPathSpan {
  span: number;
  first: number;
  last: number;
  parameters: readonly number[];
}
