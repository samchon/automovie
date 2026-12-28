import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryError,
} from "../contracts";

import {
  createRecoveryCameraChart,
} from "../camera-calibration/createRecoveryCameraChart";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import type { IRecoveryCameraViewSet } from "./IRecoveryCameraViewSet";

/**
 * Admit shared scene assertions and the ordered resident view set. Apply both
 * pixel bounds before any chart is built, and build exactly one chart per
 * admitted source. The seed bound holds for the pair of `seedViews`, or for any
 * two views if none is named. The caller owns schema, view count and work
 * policy admission.
 */
export function prepareRecoveryCameraViewSet(
  input: Pick<
    IAutoMovieRecoveryCameraPairInput,
    "objectId" | "rigidity" | "views"
  >,
  maximumPixels: number,
  maximumSeedPixels: number,
  seedViews?: readonly [number, number] | undefined,
): IAutoMovieResult<IRecoveryCameraViewSet, IAutoMovieRecoveryError.IAdmission, null> {
  if (!input.objectId.trim())
    return refuseRecoveryAdmission(
      "$input.objectId", input.objectId, "A nonempty scene identity.",
      "camera-admission: a scene identity is required", "Name the scene shared by all views.",
    );

  const ids: Set<string> = new Set();
  let pixels: number = 0;
  const areas: number[] = [];
  for (const [index, view] of input.views.entries()) {
    const path: string = "$input.views[" + index + "]";
    const reason: string = "camera-admission: view " +
      index +
      " requires a unique ID, matching RGB8 bytes and a positive calibration";
    if (!view.id.trim() || ids.has(view.id))
      return refuseRecoveryAdmission(path + ".id", view.id, "A nonempty unique view ID.", reason, "Give each view a distinct name.");
    if (!view.pixelProvenance.trim())
      return refuseRecoveryAdmission(path + ".pixelProvenance", view.pixelProvenance, "A nonempty pixel source.", reason, "Identify the source of these pixels.");
    const area: number = view.width * view.height;
    if (view.width < 1 || view.height < 1 || view.rgb8.length !== 3 * area)
      return refuseRecoveryAdmission(path + ".rgb8", view.rgb8.length, "Three bytes per pixel in a positive raster.", reason, "Match the RGB8 buffer to the declared width and height.");
    if (view.camera.focalPx[0] <= 0 || view.camera.focalPx[1] <= 0)
      return refuseRecoveryAdmission(path + ".camera.focalPx", view.camera.focalPx, "Positive focal lengths.", reason, "Supply both focal lengths in pixels.");
    if (view.camera.uncertaintyPx !== null && view.camera.uncertaintyPx < 0)
      return refuseRecoveryAdmission(path + ".camera.uncertaintyPx", view.camera.uncertaintyPx, "A nonnegative uncertainty or null.", reason, "Give the measured uncertainty in pixels.");
    ids.add(view.id);
    pixels += area;
    areas.push(area);
    if (pixels > maximumPixels)
      return refuseRecoveryAdmission(
        path, pixels, "At most " + maximumPixels + " pixels in total.",
        "camera-admission: aggregate pixels exceed the pixel budget",
        "Reduce the images or raise the aggregate pixel cap.",
      );
  }
  const [first, second]: number[] =
    seedViews?.map((view: number): number => areas[view]!) ??
    areas.sort((one: number, other: number): number => other - one);
  const seedPixels: number = (first ?? 0) + (second ?? 0);
  if (seedPixels > maximumSeedPixels)
    return refuseRecoveryAdmission(
      "$input.views", seedPixels, "At most " + maximumSeedPixels + " pixels in one pair.",
      "camera-admission: seed pixels exceed the seed pixel budget",
      "Reduce the two largest images or raise the seed pixel cap.",
    );
  const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] = [];
  for (const [index, view] of input.views.entries()) {
    const chart: ReturnType<typeof createRecoveryCameraChart> =
      createRecoveryCameraChart(view, "$input.views[" + index + "].camera");
    if (!chart.success) return chart;
    charts.push(chart.value);
  }
  return { success: true, value: { charts, pixels } };
}
