import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryImageSupportsPreparation,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { prepareRecoveryImageChart } from "./prepareRecoveryImageChart";

/** Prepare a common row domain for admitted calibrated silhouette supports. */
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
      view.rows.length < 4
    )
      return refuse(
        `$input.views[${index}]`, view,
        `invalid-observation: supplied camera and dense support rows required at ${index}`,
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
        current.lowerMm >= current.upperMm ||
        (row > 0 && view.rows[row - 1].yMm >= current.yMm)
      )
        return refuse(
          `$input.views[${index}].rows[${row}]`, current,
          "invalid-observation: ordered, positive-width support rows required",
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
  if (lower >= upper)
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
  const stations: number[] = Array.from(stationSet);
  stations.sort((a: number, b: number): number => a - b);
  if (stations.length < 4)
    return refuse(
      "$input.views", { lowerMm: lower, upperMm: upper, stations: stations.length },
      "insufficient-common-support: four common-domain stations required",
    );
  const stationCount: number = stations.length;
  const supports: IPrepareRecoveryImageSupportsSupportItem[][] =
    new Array<IPrepareRecoveryImageSupportsSupportItem[]>(viewCount);
  for (let v: number = 0; v < viewCount; v++) {
    const vRows = observation.views[v]!.rows;
    const rowLen: number = vRows.length;
    const lastRow: number = rowLen - 1;
    const items: IPrepareRecoveryImageSupportsSupportItem[] =
      new Array<IPrepareRecoveryImageSupportsSupportItem>(stationCount);
    let cursor: number = 0;
    for (let s: number = 0; s < stationCount; s++) {
      const station: number = stations[s]!;
      while (cursor + 1 < rowLen && vRows[cursor + 1]!.yMm < station) cursor++;
      const a = vRows[cursor]!;
      const b = vRows[cursor + 1 < rowLen ? cursor + 1 : lastRow]!;
      const t: number =
        a.yMm === b.yMm ? 0 : (station - a.yMm) / (b.yMm - a.yMm);
      const oneMinusT: number = 1 - t;
      items[s] = {
        lowerMm: a.lowerMm * oneMinusT + b.lowerMm * t,
        upperMm: a.upperMm * oneMinusT + b.upperMm * t,
      };
    }
    supports[v] = items;
  }
  return {
    success: true,
    value: { lower, upper, directions, stations, supports },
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
