import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { readPlacedSteps } from "./readPlacedSteps";

/**
 * Whether an inspection with these effects makes a step of the subject read
 * something else than the placed scene. Without steps nothing is disturbed.
 */
export function disturbsPlacedSteps<TRenderer>(
  subject: Pick<
    IAutoMovieRenderDrawScene<TRenderer>,
    "inspectPlaced" | "beforeDraw" | "placedSteps"
  >,
  effects: number,
): boolean {
  return readPlacedSteps(subject).some(
    ({
      disturbedBy,
    }: IAutoMovieRenderDrawScene.IPlacedStep<TRenderer>): boolean =>
      (disturbedBy & effects) !== 0,
  );
}
