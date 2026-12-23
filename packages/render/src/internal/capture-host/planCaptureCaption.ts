import type {
  AutoMovieInspectionShade,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureSelection,
  IAutoMovieCaptureTime,
} from "@automovie/interface";

import type { ICaptureStage } from "./ICaptureStage";
import { passDrawsColors } from "./passDrawsColors";

/**
 * What a sheet cell says: frame and second, the named instant's label, then
 * whatever varies in the plan.
 *
 * @param digits Decimals of the second, from `captureTimeDigits`.
 */
export function planCaptureCaption(
  request: Pick<IAutoMovieCapturePlanRequest, "views" | "passes">,
  selections: number,
  time: IAutoMovieCaptureTime,
  digits: number,
  label: string | null,
  view: string,
  pass: AutoMovieInspectionShade,
  selection: IAutoMovieCaptureSelection,
  staged: {
    readonly state: {
      readonly stage: Pick<ICaptureStage["state"]["stage"], "label">;
    };
    readonly legend: ICaptureStage["legend"];
  } | null,
): string {
  return [
    ...(time.frame === null ? [] : [`f${time.frame}`]),
    `${time.seconds.toFixed(digits)}s`,
    ...(label === null ? [] : [label]),
    ...(request.views.length > 1 ? [view] : []),
    ...(request.passes.length > 1 ? [pass] : []),
    ...(selections > 1
      ? [
          selection.kind === "whole"
            ? "whole"
            : `${selection.kind} ${selection.unit}`,
        ]
      : []),
    ...(staged === null ? [] : [`stage ${staged.state.stage.label}`]),
    ...(staged === null || staged.legend === "" || !passDrawsColors(pass)
      ? []
      : ["-", staged.legend]),
  ].join(" ");
}
