import type { IAutoMovieMotionHumanGesture } from "@automovie/interface";

import { declareHumanGesture } from "../../../../internal/human-gesture/declareHumanGesture";

/** Declares the communicative movements of the hands, the head and the trunk. */
export namespace AutoMovieMotionHumanGesture {
  /**
   * Make a gesture: a wave, a nod, a bow, a pointed finger.
   *
   * Bind the returned clock as a sequence and its operations as one group of
   * operands. Place other operations, such as a stepping base or a gaze, on the
   * same phases.
   *
   * @example
   *   // Wave three times to whoever the performer faces.
   *   const { clock, operations } = AutoMovieMotionHumanGesture.prepareStroke({
   *     kind: "wave",
   *     hand: AutoMovieMotionHumanDominance.hand(context),
   *     hold: 0.3,
   *   });
   *
   * @param props The kind of gesture, its hand, effort, repetitions and hold.
   * @returns The phases and the operations on them.
   */
  export function prepareStroke(
    props: IAutoMovieMotionHumanGesture.IParams &
      Required<Pick<IAutoMovieMotionHumanGesture.IParams, "hand">>,
  ): IAutoMovieMotionHumanGesture.IStroke {
    return declareHumanGesture(props);
  }
}
