import type {
  IAutoMovieRecoveryImageChartAssert,
  IAutoMovieRecoveryImageInput,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import { AutoMovieRecoveryShape } from "../../geometry/AutoMovieRecoveryShape";
import type { IRecoveryCancellation } from "../../internal/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../../internal/pollRecoveryCancellation";

/*
 * Measure opaque row supports using a supplied fixed RGB background and
 * cameras. This deterministic threshold is suitable for controlled-background
 * captures; shadows, reflections and foreground colours close to the background
 * remain acquisition limitations. No morphology, hole filling or component
 * deletion changes the measured mask. Quantization reports assume correctly
 * classified binary pixels and do not certify segmentation, rigidity or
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
  let callback: boolean = false;
  try {
    if (pollRecoveryCancellation(cancellation))
      return {
        operator,
        success: false,
        type: "cancelled",
        diagnostics: ["Cancelled before image admission"],
      };

    if (!input.objectId.trim() || !input.frame.trim())
      throw new Error(
        "invalid-capture: named object and metric frame required",
      );
    const { rgb, threshold }: IAutoMovieRecoveryImageInput["background"] =
      input.background;
    if (
      !rgb.every((value: number): boolean => value >= 0 && value <= 255) ||
      threshold <= 0 ||
      threshold > 255
    )
      throw new Error(
        "invalid-capture: fixed RGB background requires byte channels and a threshold in (0, 255]",
      );
    if (
      input.budget.maxViews < 1 ||
      input.budget.maxPixels < 1 ||
      input.budget.maxRows < 1
    )
      throw new Error(
        "invalid-capture: positive view, pixel and row budgets required",
      );
    if (input.views.length === 0 || input.views.length > input.budget.maxViews)
      throw new Error("invalid-capture: view count is outside the view budget");
    const names: Set<string> = new Set();
    const charts: IAutoMovieRecoveryImageChartAssert.IResult[] = [];
    let pixels: number = 0;
    for (const view of input.views) {
      if (!view.id.trim() || names.has(view.id) || !view.pixelProvenance.trim())
        throw new Error(
          "invalid-capture: distinct view identities and declared byte provenance required",
        );
      names.add(view.id);
      if (view.width < 1 || view.height < 1)
        throw new Error("invalid-capture: positive image dimensions required");
      const count: number = view.width * view.height;
      pixels += count;
      if (pixels > input.budget.maxPixels)
        throw new Error(
          "budget-exhausted: total image pixels exceed maxPixels",
        );
      if (view.rgb8.length !== 3 * count)
        throw new Error(
          "invalid-capture: RGB8 length must equal three bytes per pixel",
        );
      charts.push(AutoMovieRecoveryShape.assertImageChart(view));
    }

    const [red, green, blue]: typeof rgb = rgb;
    const redForeground: Uint8Array = new Uint8Array(256),
      greenForeground: Uint8Array = new Uint8Array(256),
      blueForeground: Uint8Array = new Uint8Array(256);
    for (let value: number = 0; value < 256; value++) {
      redForeground[value] = Math.abs(value - red) >= threshold ? 1 : 0;
      greenForeground[value] = Math.abs(value - green) >= threshold ? 1 : 0;
      blueForeground[value] = Math.abs(value - blue) >= threshold ? 1 : 0;
    }
    const views: IAutoMovieRecoveryImageObservation["views"] = [];
    let retained: number = 0;
    for (const [index, view] of input.views.entries()) {
      if (pollRecoveryCancellation(cancellation))
        return {
          operator,
          success: false,
          type: "cancelled",
          diagnostics: ["Cancelled between image scans"],
        };
      const rows: IAutoMovieRecoveryImageObservation["views"][number]["rows"] =
        [];
      const chart: IAutoMovieRecoveryImageChartAssert.IResult = charts[index]!;
      let previousRow: number | undefined;
      for (let row: number = 0; row < view.height; row++) {
        let first: number = view.width,
          last: number = -1,
          count: number = 0;
        for (let column: number = 0; column < view.width; column++) {
          const at: number = 3 * (row * view.width + column);
          if (
            !redForeground[view.rgb8[at]] &&
            !greenForeground[view.rgb8[at + 1]] &&
            !blueForeground[view.rgb8[at + 2]]
          )
            continue;
          if (count === 0) first = column;
          last = column;
          count++;
        }
        if (count === 0) continue;
        if (
          row === 0 ||
          row + 1 === view.height ||
          first === 0 ||
          last + 1 === view.width
        )
          throw new Error(
            `clipped-foreground: ${view.id} touches an image border`,
          );
        if (
          last - first + 1 !== count ||
          (previousRow !== undefined && previousRow + 1 !== row)
        )
          throw new Error(
            `unsupported-support: ${view.id} has holes or disconnected foreground`,
          );
        if (++retained > input.budget.maxRows)
          throw new Error(
            "budget-exhausted: occupied support rows exceed maxRows",
          );
        const camera: typeof view.camera = view.camera;
        const pitch: number = camera.pixelPitchMm;
        const yMm: number = (camera.principalPointPx[1] - row - 0.5) * pitch;
        const lowerMm: number = (first - camera.principalPointPx[0]) * pitch;
        const upperMm: number = (last + 1 - camera.principalPointPx[0]) * pitch;
        const measured: (typeof rows)[number] = { yMm, lowerMm, upperMm };
        chart.assertRow(measured, rows.at(-1));
        rows.push(measured);
        previousRow = row;
      }
      if (rows.length < 4)
        throw new Error(
          `insufficient-support: ${view.id} needs at least four occupied rows`,
        );
      rows.reverse();
      views.push({
        id: view.id,
        sourceSha256: view.sourceSha256,
        pixelProvenance: view.pixelProvenance,
        width: view.width,
        height: view.height,
        camera: {
          ...view.camera,
          principalPointPx: [...view.camera.principalPointPx],
        },
        rows,
        quantizationMm: view.camera.pixelPitchMm / 2,
      });
      callback = true;
      options.onProgress?.("image-support", views.length, input.views.length);
      callback = false;
    }
    if (pollRecoveryCancellation(cancellation))
      return {
        operator,
        success: false,
        type: "cancelled",
        diagnostics: ["Cancelled before observation transfer"],
      };
    return {
      operator,
      success: true,
      type: "complete",
      diagnostics: [],
      value: {
        objectId: input.objectId,
        frame: input.frame,
        cohort: input.cohort,
        method: "fixed-background-channel-distance-v1",
        views,
      },
    };
  } catch (failure: unknown) {
    return {
      operator,
      success: false,
      type: cancellation.requested
        ? "cancelled"
        : cancellation.callback || callback
          ? "failed"
          : "refused",
      diagnostics: [
        failure instanceof Error ? failure.message : String(failure),
      ],
    };
  }
}
