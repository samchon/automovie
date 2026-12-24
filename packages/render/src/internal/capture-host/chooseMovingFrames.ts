import type { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";
import type { IMovingFrameChoice } from "./IMovingFrameChoice";
import { chooseMovingFrame } from "./chooseMovingFrame";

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
  const { first, last }: typeof props = props;
  const frames: number[] = [first];
  const picture: AutoMovieRenderCapture.IPicturePoints = props.picture(first);
  const choice: IMovingFrameChoice = {
    chosen: first,
    from: picture,
    previous: picture,
    largestStep: 0,
  };
  for (let frame: number = first + 1; frame <= last; ++frame) {
    const chosen: number | null = chooseMovingFrame(
      choice,
      props,
      frame,
      props.picture(frame),
    );
    if (chosen !== null) frames.push(chosen);
  }
  if (last > choice.chosen) frames.push(last);
  return { frames, largestStep: choice.largestStep };
}
