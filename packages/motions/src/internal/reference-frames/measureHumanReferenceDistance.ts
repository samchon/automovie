import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { measureHumanArm } from "../motion-compiler/body-measure/measureHumanArm";

/** Scale an entered body measure into a signed distance in metres. */
export function measureHumanReferenceDistance(
  context: IAutoMovieMotionHumanActionContext,
  measure: "stature" | "hand" | "arm",
  share: number,
): number {
  const body = context.body;
  return share * (measure === "arm"
    ? measureHumanArm(body)
    : body.measure[measure]);
}
