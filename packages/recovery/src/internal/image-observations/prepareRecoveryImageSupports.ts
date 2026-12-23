import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryImageSupportsPreparation,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { prepareRecoveryImageChart } from "./prepareRecoveryImageChart";

/**
 * Prepare a common row domain for admitted calibrated silhouette supports. The
 * result serves a loft, which has one solid section at every height, so a row
 * with several runs or a gap between rows is refused here. A row whose edge the
 * picture cuts gives no station.
 */
export function prepareRecoveryImageSupports(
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
  if (
    !observation.objectId.trim() ||
    !observation.frame.trim() ||
    limits.maxViews < 1 ||
    limits.maxRows < 1 ||
    observation.views.length < 3 ||
    observation.views.length > limits.maxViews
  )
    return refuse(
      "$input", { objectId: observation.objectId, frame: observation.frame, viewCount: observation.views.length, limits },
      "invalid-image-support: named observation, three to maxViews views and positive budgets required",
    );
  const names: Set<string> = new Set();
  let rowCount: number = 0,
    lower: number = -Infinity,
    upper: number = Infinity;
  for (let index: number = 0; index < observation.views.length; index++) {
    const view: IAutoMovieRecoveryImageObservation["views"][number] =
      observation.views[index];
    if (
      !view.id ||
      names.has(view.id) ||
      !/^[a-f0-9]{64}$/i.test(view.sourceSha256) ||
      !view.pixelProvenance ||
      view.width < 1 ||
      view.height < 1 ||
      view.camera.type !== "horizontal-orthographic" ||
      view.camera.calibration !== "supplied" ||
      view.camera.pixelPitchMm <= 0 ||
      view.quantizationMm !== view.camera.pixelPitchMm / 2 ||
      view.rows.length === 0
    )
      return refuse(
        `$input.views[${index}]`, view,
        `invalid-observation: supplied camera and support rows required at ${index}`,
      );
    rowCount += view.rows.length;
    if (rowCount > limits.maxRows)
      return refuse("$input.limits.maxRows", { rowCount, limit: limits.maxRows }, "budget-exhausted: observed rows exceed maxRows");
    names.add(view.id);
    const chart: ReturnType<typeof prepareRecoveryImageChart> = prepareRecoveryImageChart(
      view,
      `$input.views[${index}]`,
    );
    if (!chart.success) return chart;
    for (let row: number = 0; row < view.rows.length; row++) {
      const current: (typeof view.rows)[number] = view.rows[row];
      if (
        (current.lowerMm !== null && current.upperMm !== null && current.lowerMm >= current.upperMm) ||
        (row > 0 && view.rows[row - 1].yMm >= current.yMm)
      )
        return refuse(
          `$input.views[${index}].rows[${row}]`, current,
          "invalid-observation: ordered, positive-width support rows required",
        );
      if (current.runs !== 1)
        return refuse(
          `$input.views[${index}].rows[${row}]`, current,
          "several-sections: a loft has one solid section at every height, and the row has holes or separate parts",
        );
      const refused: ReturnType<typeof chart.value.checkRow> = chart.value.checkRow(
        current,
        row > 0 ? view.rows[row - 1] : undefined,
        row,
      );
      if (refused !== null) return refused;
    }
    lower = Math.max(lower, view.rows[0].yMm);
    upper = Math.min(upper, view.rows.at(-1)!.yMm);
  }
  if (lower > upper)
    return refuse(
      "$input.views", { lowerMm: lower, upperMm: upper },
      "missing-common-support: views have no shared physical station interval",
    );
  const viewCount: number = observation.views.length;
  const directions: IPrepareRecoveryImageSupportsDirection[] =
    new Array<IPrepareRecoveryImageSupportsDirection>(viewCount);
  const stationSet: Set<number> = new Set();
  for (let v: number = 0; v < viewCount; v++) {
    const view: IAutoMovieRecoveryImageObservation["views"][number] =
      observation.views[v]!;
    directions[v] = {
      c: Math.cos(view.camera.azimuthRadians),
      s: Math.sin(view.camera.azimuthRadians),
    };
    const vRows = view.rows;
    for (let r: number = 0; r < vRows.length; r++) {
      const yMm: number = vRows[r]!.yMm;
      if (yMm >= lower && yMm <= upper) stationSet.add(yMm);
    }
  }
  const heights: number[] = Array.from(stationSet);
  heights.sort((a: number, b: number): number => a - b);
  const measured: (IPrepareRecoveryImageSupportsSupportItem | null)[][] = observation.views.map(
    ({ rows }: IAutoMovieRecoveryImageObservation["views"][number]) => {
      let cursor: number = 0;
      return heights.map((height: number): IPrepareRecoveryImageSupportsSupportItem | null => {
        while (cursor + 1 < rows.length && rows[cursor + 1]!.yMm <= height) cursor++;
        const a: (typeof rows)[number] = rows[cursor]!;
        const b: (typeof rows)[number] = rows[a.yMm === height ? cursor : cursor + 1]!;
        if (a.lowerMm === null || a.upperMm === null || b.lowerMm === null || b.upperMm === null) return null;
        const t: number = a === b ? 0 : (height - a.yMm) / (b.yMm - a.yMm);
        return {
          lowerMm: a.lowerMm * (1 - t) + b.lowerMm * t,
          upperMm: a.upperMm * (1 - t) + b.upperMm * t,
        };
      });
    },
  );
  const seen: number[] = [...heights.keys()].filter((s: number): boolean =>
    measured.every((items: (typeof measured)[number]): boolean => items[s] !== null),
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
      directions,
      stations,
      supports: measured.map((items: (typeof measured)[number]) =>
        seen.map((s: number): IPrepareRecoveryImageSupportsSupportItem => items[s]!),
      ),
    },
  };
}

interface IPrepareRecoveryImageSupportsDirection {
  c: number;
  s: number;
}

interface IPrepareRecoveryImageSupportsSupportItem {
  lowerMm: number;
  upperMm: number;
}
