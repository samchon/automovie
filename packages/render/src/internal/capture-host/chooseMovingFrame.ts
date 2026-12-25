import type { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";
import type { IMovingFrameChoice } from "./IMovingFrameChoice";
import { measurePictureStep } from "./measurePictureStep";

/**
 * Judge the next frame of a choice, and return the frame before it when that
 * one has to be chosen: the last one before a point's way from the choice
 * would pass the share, or before the frames since it would pass the stride.
 */
export function chooseMovingFrame(
  choice: IMovingFrameChoice,
  limits: { share: number; stride: number },
  frame: number,
  picture: AutoMovieRenderCapture.IPicturePoints,
): number | null {
  choice.largestStep = Math.max(
    choice.largestStep,
    measurePictureStep(choice.previous, picture),
  );
  const passed: boolean =
    frame - 1 > choice.chosen &&
    (frame - choice.chosen > limits.stride ||
      measurePictureStep(choice.from, picture) > limits.share);
  if (passed) {
    choice.chosen = frame - 1;
    choice.from = choice.previous;
  }
  choice.previous = picture;
  return passed ? choice.chosen : null;
}
