import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageChartPreparation,
  IAutoMovieRecoveryImageInput,
} from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";

/** Admit the supplied metric chart before reading any occupied pixel rows. */
export function prepareRecoveryImageChart(
  view: Pick<IAutoMovieRecoveryImageInput["views"][number], "width" | "height" | "camera">,
  path: string = "$input",
): IAutoMovieResult<IAutoMovieRecoveryImageChartPreparation.IResult, IAutoMovieRecoveryError.IAdmission, null> {
  function refuse(
    address: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      address,
      value,
      "A representable image chart with connected foreground rows on its pixel grid.",
      reason,
      "Correct the named calibration or row, or use the outlines of a subject with separate parts.",
    );
  }
  const pitch: number = view.camera.pixelPitchMm;
  const [u0, v0]: [number, number] = view.camera.principalPointPx;
  if (pitch <= 0)
    return refuse(`${path}.camera.pixelPitchMm`, pitch, "invalid-pixel-chart: positive pixel pitch required");
  const scale: number = Math.max(
    1,
    Math.abs(u0),
    Math.abs(v0),
    view.width,
    view.height,
  );
  if (pitch * METRES_PER_MILLIMETRE <= 0 || scale * 128 * Number.EPSILON >= 1)
    return refuse(`${path}.camera`, view.camera, "ill-conditioned-pixel-chart: metric frame cannot preserve pixel increments");
  const limits: number[] = [
    -u0 * pitch,
    (view.width - u0) * pitch,
    (v0 - view.height) * pitch,
    v0 * pitch,
  ];
  if (limits[0] >= limits[1] || limits[2] >= limits[3])
    return refuse(path, limits, "invalid-pixel-chart: image edges need distinct metric coordinates");
  const epsilon: number = 64 * Number.EPSILON * scale;
  const checkRow: IAutoMovieRecoveryImageChartPreparation.IResult["checkRow"] = (
    row,
    previous,
    sourceRow,
  ) => {
    const r: number = v0 - row.yMm / pitch - 0.5;
    // An unseen edge lies at the frame or beyond it.
    const left: number = row.lowerMm === null ? 0 : u0 + row.lowerMm / pitch;
    const right: number = row.upperMm === null
      ? view.width
      : u0 + row.upperMm / pitch;
    if (
      ![r, left, right].every((value: number): boolean => Math.abs(value - Math.round(value)) <= epsilon) ||
      Math.round(r) < 0 ||
      Math.round(r) > view.height - 1 ||
      (row.lowerMm !== null && Math.round(left) < 1) ||
      (row.upperMm !== null && Math.round(right) > view.width - 1) ||
      Math.round(left) >= Math.round(right) ||
      (previous !== undefined &&
        (Math.abs(Math.abs((row.yMm - previous.yMm) / pitch) - 1) > epsilon ||
          (previous.upperMm !== null &&
            Math.round(left) > Math.round(u0 + previous.upperMm / pitch)) ||
          (previous.lowerMm !== null &&
            Math.round(right) < Math.round(u0 + previous.lowerMm / pitch))))
    )
      return refuse(
        sourceRow === undefined ? `${path}.row` : `${path}.rows[${sourceRow}]`, row,
        "invalid-pixel-support: occupied rows and cell limits must form one eight-connected component in the supplied pixel chart",
      );
    return null;
  };
  return { success: true, value: { checkRow } };
}
