import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageChartPreparation,
  IAutoMovieRecoveryImageInput,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import type { IRecoveryCaptureName } from "../operation-results/IRecoveryCaptureName";
import { completeRecovery } from "../operation-results/completeRecovery";
import { nameRecoveryCapture } from "../operation-results/nameRecoveryCapture";
import { nameRecoveryMembers } from "../operation-results/nameRecoveryMembers";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import type { IRecoverySettingRule } from "../operation-settings/IRecoverySettingRule";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import type { IRecoveryCoverageOutline } from "./IRecoveryCoverageOutline";
import { prepareRecoveryImageChart } from "./prepareRecoveryImageChart";
import { traceRecoveryCoverage } from "./traceRecoveryCoverage";

/** A sixteenth of the channel lies above the noise that compression leaves in an even background. */
const THRESHOLD: IRecoverySettingRule = { above: 0, most: 255, assumed: 16 };

/**
 * Measure opaque silhouettes using a supplied fixed RGB background and
 * cameras. This deterministic threshold is suitable for controlled-background
 * captures; shadows, reflections and foreground colours close to the background
 * remain acquisition limitations. No morphology, hole filling or component
 * deletion changes the measured mask. Any number of parts and holes is
 * observed, also where the picture cuts them. A missing or repeated name gets a
 * stand-in and a missing provenance stays empty; both are named, and the view is
 * measured all the same. A threshold outside (0, 255] is taken as 16 and a limit
 * without a meaning is lifted, each with a finding. Quantization reports assume
 * correctly classified pixels and do not certify segmentation, rigidity or
 * calibration.
 */
export function observeRecoveryImages(
  input: IAutoMovieRecoveryImageInput,
  options: IAutoMovieRecoveryOptions = {},
): IAutoMovieRecoveryResult<IAutoMovieRecoveryImageObservation> {
  const operator: IAutoMovieRecoveryResult<unknown>["operator"] =
    "orthographic-images-v1";
  const cancellation: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  const capture: IRecoveryCaptureName = nameRecoveryCapture(
    input.objectId,
    input.frame,
    "$input",
  );
  const errors: IAutoMovieRecoveryError[] = [];
  const views: IAutoMovieRecoveryImageObservation["views"] = [];
  function observation(): IAutoMovieRecoveryImageObservation {
    return {
      objectId: capture.objectId,
      frame: capture.frame,
      views,
    };
  }
  function stop(
    type: "cancelled" | "failed",
    reason: string,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryImageObservation> {
    return {
      success: false,
      operator,
      type,
      value: views.length === 0 ? null : observation(),
      errors: [...errors, recoveryFinding(operator, type, reason)],
    };
  }
  function record(path: string, value: unknown, reason: string): void {
    errors.push(...refuseRecoveryAdmission(
      path, value,
      "A registered image view within the supplied observation budgets.",
      reason,
      "Correct the named capture property or supply a view that satisfies the observation policy.",
    ).errors);
  }
  function refuse(
    path: string,
    value: unknown,
    reason: string,
  ): IAutoMovieRecoveryResult<never> {
    record(path, value, reason);
    return { success: false, value: null, operator, type: "refused", errors };
  }
  let callback: boolean = false;
  try {
    if (pollRecoveryCancellation(cancellation))
      return stop("cancelled", "Cancelled before image admission");

    errors.push(...capture.findings);
    const { rgb, threshold }: IAutoMovieRecoveryImageInput["background"] =
      settleRecoverySettings(
        input.background,
        "$input.background",
        ["threshold"],
        errors,
        { threshold: THRESHOLD },
      );
    const budget: IAutoMovieRecoveryImageInput["budget"] = settleRecoverySettings(
      input.budget,
      "$input.budget",
      ["maxViews", "maxPixels", "maxRows"],
      errors,
    );
    if (
      rgb[0] < 0 ||
      rgb[0] > 255 ||
      rgb[1] < 0 ||
      rgb[1] > 255 ||
      rgb[2] < 0 ||
      rgb[2] > 255
    )
      return refuse(
        "$input.background", input.background,
        "invalid-capture: fixed RGB background requires byte channels",
      );
    if (input.views.length === 0 || input.views.length > budget.maxViews)
      return refuse("$input.views", input.views.length, "invalid-capture: view count is outside the view budget");
    const names: string[] = nameRecoveryMembers(
      input.views.map(({ id }): string => id),
      "view",
    );
    const charts: (IAutoMovieRecoveryImageChartPreparation.IResult | undefined)[] = [];
    let pixels: number = 0;
    for (let index: number = 0; index < input.views.length; index++) {
      const view: IAutoMovieRecoveryImageInput["views"][number] =
        input.views[index]!;
      const path: string = `$input.views[${index}]`;
      if (view.width < 1 || view.height < 1) {
        record(
          path,
          { width: view.width, height: view.height },
          "invalid-capture: positive image dimensions required",
        );
        continue;
      }
      const count: number = view.width * view.height;
      pixels += count;
      if (pixels > budget.maxPixels)
        return refuse(
          "$input.budget.maxPixels", { pixels, limit: budget.maxPixels },
          "budget-exhausted: total image pixels exceed maxPixels",
        );
      if (names[index] !== view.id || !view.pixelProvenance.trim())
        record(
          path,
          { id: view.id, pixelProvenance: view.pixelProvenance },
          `invalid-capture: distinct view identities and declared byte provenance required; the view is measured as "${names[index]!}"`,
        );
      if (view.rgb8.length !== 3 * count) {
        record(
          `${path}.rgb8`,
          { length: view.rgb8.length, expected: 3 * count },
          "invalid-capture: RGB8 length must equal three bytes per pixel",
        );
        continue;
      }
      const chart: ReturnType<typeof prepareRecoveryImageChart> = prepareRecoveryImageChart(
        view,
        path,
      );
      if (chart.success) charts[index] = chart.value;
      else errors.push(...chart.errors);
    }

    const [red, green, blue]: typeof rgb = rgb;
    let retained: number = 0;
    scan: for (let index: number = 0; index < input.views.length; index++) {
      const view: IAutoMovieRecoveryImageInput["views"][number] =
        input.views[index]!;
      if (charts[index] === undefined) continue;
      if (pollRecoveryCancellation(cancellation))
        return stop("cancelled", "Cancelled between image scans");
      const rows: IAutoMovieRecoveryImageObservation["views"][number]["rows"] =
        [];
      const path: string = `$input.views[${index}]`;
      const width: number = view.width;
      const height: number = view.height;
      const rgb8 = view.rgb8;
      const camera: typeof view.camera = view.camera;
      const pitch: number = camera.pixelPitchMm;
      const ppX: number = camera.principalPointPx[0];
      const ppY: number = camera.principalPointPx[1];
      // Largest distance of a channel from the background. The edge lies at the threshold.
      const distance: Float64Array = new Float64Array(width * height);
      let below: number = 0;
      let above: number = Infinity;
      for (let row: number = 0; row < height; row++) {
        let first: number = width,
          last: number = -1,
          runs: number = 0;
        let at: number = 3 * row * width;
        for (let column: number = 0; column < width; column++, at += 3) {
          const value: number = Math.max(
            Math.abs(rgb8[at]! - red),
            Math.abs(rgb8[at + 1]! - green),
            Math.abs(rgb8[at + 2]! - blue),
          );
          distance[row * width + column] = value;
          if (value < threshold) {
            below = Math.max(below, value);
            continue;
          }
          above = Math.min(above, value);
          if (runs === 0) first = column;
          if (last !== column - 1 || runs === 0) runs++;
          last = column;
        }
        if (runs === 0) continue;
        if (retained + rows.length >= budget.maxRows) {
          record(
            "$input.budget.maxRows",
            { view: index, limit: budget.maxRows },
            "budget-exhausted: occupied support rows exceed maxRows",
          );
          continue scan;
        }
        const yMm: number = (ppY - row - 0.5) * pitch;
        rows.push({
          yMm,
          lowerMm: first === 0 ? null : (first - ppX) * pitch,
          upperMm: last + 1 === width ? null : (last + 1 - ppX) * pitch,
          runs,
        });
      }
      const outlines: IRecoveryCoverageOutline[] = traceRecoveryCoverage(
        distance,
        width,
        height,
        threshold,
        above - below,
      );
      if (outlines.length === 0) {
        record(
          path,
          { occupiedRows: rows.length },
          `no-silhouette: ${names[index]!} shows no edge between foreground and background`,
        );
        continue;
      }
      retained += rows.length;
      rows.reverse();
      views.push({
        id: names[index]!,
        sourceSha256: view.sourceSha256,
        pixelProvenance: view.pixelProvenance,
        width: view.width,
        height: view.height,
        camera: {
          ...view.camera,
          principalPointPx: [...view.camera.principalPointPx],
        },
        outlines: outlines.map(
          (
            { part, hole, cropped, points, errors: deviations }: IRecoveryCoverageOutline,
          ) => ({
            part,
            hole,
            cropped,
            pointsMm: points.map(
              ([u, v]: [number, number]): [number, number] => [
                (u - ppX) * pitch,
                (ppY - v) * pitch,
              ],
            ),
            errorsMm: deviations.map((error: number): number => error * pitch),
          }),
        ),
        rows,
        quantizationMm: view.camera.pixelPitchMm / 2,
      });
      callback = true;
      options.onProgress?.("image-support", views.length, input.views.length);
      callback = false;
    }
    if (pollRecoveryCancellation(cancellation))
      return stop("cancelled", "Cancelled before observation transfer");
    if (errors.length === 0)
      return completeRecovery(operator, "complete", observation(), []);
    return views.length === 0
      ? { success: false, value: null, operator, type: "refused", errors }
      : {
          success: false,
          value: observation(),
          operator,
          type: "partial",
          errors,
        };
  } catch (failure: unknown) {
    if (!cancellation.callback && !cancellation.requested && !callback)
      throw failure;
    return stop(
      cancellation.requested ? "cancelled" : "failed",
      failure instanceof Error ? failure.message : String(failure),
    );
  }
}
