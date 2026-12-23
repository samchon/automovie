import type { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";
import { measurePictureStep } from "./measurePictureStep";

/**
 * Frames between two ends such that no point goes farther than a share of the
 * picture's height from one chosen frame to the next, as far as the source has
 * frames for it, and no two lie farther apart than a stride. Each frame is the
 * last one before the way would pass the share.
 */
export function chooseMovingFrames(props: {
  first: number;
  last: number;
  stride: number;
  share: number;
  picture: (frame: number) => AutoMovieRenderCapture.IPicturePoints;
}): { frames: number[]; largestStep: number } {
  const frames: number[] = [props.first];
  let chosen: number = props.first;
  let from: AutoMovieRenderCapture.IPicturePoints = props.picture(props.first);
  let previous: AutoMovieRenderCapture.IPicturePoints = from;
  let largestStep: number = 0;
  for (let frame: number = props.first + 1; frame <= props.last; ++frame) {
    const picture: AutoMovieRenderCapture.IPicturePoints = props.picture(frame);
    const step: number = measurePictureStep(previous, picture);
    largestStep = Math.max(largestStep, step);
    if (
      frame - 1 > chosen &&
      (frame - chosen > props.stride ||
        measurePictureStep(from, picture) > props.share)
    ) {
      chosen = frame - 1;
      from = previous;
      frames.push(chosen);
    }
    previous = picture;
  }
  if (props.last > chosen) frames.push(props.last);
  return { frames, largestStep };
}
