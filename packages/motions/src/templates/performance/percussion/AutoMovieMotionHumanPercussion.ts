import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCymbalStrike,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSideDrumStrike,
  IAutoMovieResult,
} from "@automovie/interface";

import { strikeHumanStick } from "../../../internal/percussion-strokes/strikeHumanStick";

/** Single strokes on staged percussion instruments. */
export namespace AutoMovieMotionHumanPercussion {
  /**
   * Strike a mounted cymbal at its near edge.
   *
   * Stage a fixed, level `edge` and hold the stick by `grip` with its `face`
   * available. The arm rests at `ready`, decisive `contact1` and `recover`.
   * The stick rebounds to entry in the same grip.
   *
   * @param context The cymbal and stick subjects and the holding hand.
   * @returns The prepared action or the compiler's findings.
   * @see https://zenodo.org/records/21360429
   * @mechanics delegated
   */
  export function cymbalStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCymbalStrike>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { cymbal, hand, stick }: IAutoMovieMotionHumanCymbalStrike =
      context.params;
    return strikeHumanStick(context, {
      hand,
      stick,
      surface: { type: "site", entity: cymbal, site: "edge" },
    });
  }

  /**
   * Strike the side drum's batter head.
   *
   * Stage a fixed, level `head` and hold the stick by `grip` with its `face`
   * available. The arm rests at decisive `contact1`, revisits `ready` at
   * `recover` and returns to entry in the same grip.
   *
   * @param context The drum and stick subjects and the holding hand.
   * @returns The prepared action or the compiler's findings.
   * @see https://ae.vicfirth.com/wp-content/uploads/FA-Drumset-Lessons-1-2.pdf
   * @mechanics delegated
   */
  export function sideDrumStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSideDrumStrike>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { drum, hand, stick }: IAutoMovieMotionHumanSideDrumStrike =
      context.params;
    return strikeHumanStick(context, {
      hand,
      stick,
      surface: { type: "site", entity: drum, site: "head" },
    });
  }
}
