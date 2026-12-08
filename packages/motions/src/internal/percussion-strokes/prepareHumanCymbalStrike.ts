import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCymbalStrike,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { prepareHumanPercussionStroke } from "./prepareHumanPercussionStroke";

/**
 * Stage a held stick's full stroke on the mounted cymbal.
 *
 * @see https://zenodo.org/records/21360429
 */
export function prepareHumanCymbalStrike(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCymbalStrike>,
): IAutoMovieMotionHumanPrepared {
  const { cymbal, hand, stick }: IAutoMovieMotionHumanCymbalStrike =
    context.params;
  return prepareHumanPercussionStroke(
    context,
    hand,
    stick,
    cymbal,
    "edge",
    "cymbal",
  );
}
