import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryImageSupportsPreparation,
} from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";

/**
 * Read the supports of selected views at every height they share. A row whose
 * edge the picture cuts gives no station.
 */
export function measureRecoveryImageSupports(
  observation: IAutoMovieRecoveryImageObservation,
  limits: IAutoMovieRecoveryImageSupportsPreparation.ILimits,
): IAutoMovieResult<IAutoMovieRecoveryImageSupportsPreparation.IResult, IAutoMovieRecoveryError.IAdmission, null> {
  function refuse(
    path: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      path,
      value,
      "Supplied calibrated silhouettes with a common physical row interval inside the declared work budgets.",
      reason,
      "Correct the named view or use observations with overlapping calibrated supports.",
    );
  }
  const { views }: IAutoMovieRecoveryImageObservation = observation;
  if (views.length < 2 || views.length > limits.maxViews)
    return refuse(
      "$input", { viewCount: views.length, limits },
      "invalid-image-support: two to maxViews usable views required",
    );
  const rowCount: number = views.reduce(
    (sum: number, view: (typeof views)[number]): number => sum + view.rows.length,
    0,
  );
  if (rowCount > limits.maxRows)
    return refuse("$input.limits.maxRows", { rowCount, limit: limits.maxRows }, "budget-exhausted: observed rows exceed maxRows");
  const lower: number = Math.max(
    ...views.map(({ rows }): number => rows[0]!.yMm),
  );
  const upper: number = Math.min(
    ...views.map(({ rows }): number => rows.at(-1)!.yMm),
  );
  if (lower > upper)
    return refuse(
      "$input.views", { lowerMm: lower, upperMm: upper },
      "missing-common-support: views have no shared physical station interval",
    );
  const heights: number[] = [...new Set(
    views.flatMap(({ rows }): number[] =>
      rows
        .map(({ yMm }): number => yMm)
        .filter((yMm: number): boolean => yMm >= lower && yMm <= upper),
    ),
  )].sort((a: number, b: number): number => a - b);
  const measured: (IAutoMovieRecoveryImageSupportsPreparation.IResultSupportItem | null)[][] = views.map(
    ({ rows }: (typeof views)[number]) => {
      let cursor: number = 0;
      return heights.map(
        (
          height: number,
        ): IAutoMovieRecoveryImageSupportsPreparation.IResultSupportItem | null => {
          while (cursor + 1 < rows.length && rows[cursor + 1]!.yMm <= height)
            cursor++;
          const a: (typeof rows)[number] = rows[cursor]!;
          const b: (typeof rows)[number] = rows[a.yMm === height ? cursor : cursor + 1]!;
          if (
            a.lowerMm === null || a.upperMm === null || b.lowerMm === null || b.upperMm === null
          )
            return null;
          const t: number = a === b ? 0 : (height - a.yMm) / (b.yMm - a.yMm);
          return {
            lowerMm: a.lowerMm * (1 - t) + b.lowerMm * t,
            upperMm: a.upperMm * (1 - t) + b.upperMm * t,
          };
        },
      );
    },
  );
  const seen: number[] = [...heights.keys()].filter((s: number): boolean =>
    measured.every(
      (items: (typeof measured)[number]): boolean => items[s] !== null,
    ),
  );
  if (seen.length === 0)
    return refuse(
      "$input.views", { lowerMm: lower, upperMm: upper },
      "missing-common-support: no height shows both outer edges in every view",
    );
  const stations: number[] = seen.map((s: number): number => heights[s]!);
  return {
    success: true,
    value: {
      lower: stations[0]!,
      upper: stations[stations.length - 1]!,
      directions: views.map(
        (
          { camera },
        ): IAutoMovieRecoveryImageSupportsPreparation.IResultDirection => ({
          c: AutoMovieGeometryMath.cos(camera.azimuthRadians),
          s: AutoMovieGeometryMath.sin(camera.azimuthRadians),
        }),
      ),
      stations,
      supports: measured.map((items: (typeof measured)[number]) =>
        seen.map(
          (
            s: number,
          ): IAutoMovieRecoveryImageSupportsPreparation.IResultSupportItem => items[s]!,
        ),
      ),
    },
  };
}
