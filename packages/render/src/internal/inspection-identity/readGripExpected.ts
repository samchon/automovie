import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IAutoMovieRenderSelectPlacedChecksGripWindow } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksGripWindow";

/**
 * The expected hand-relative frame at one film second; a sampled law is read
 * only for the second actually checked.
 */
export function readGripExpected(
  value: IAutoMovieRenderSelectPlacedChecksGripWindow.Expected,
  seconds: number,
): IAutoMovieRigidTransform {
  return value.type === "static" ? value.transform : value.sample(seconds);
}
