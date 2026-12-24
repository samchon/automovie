import type { IAutoMovieMotionHumanPartSpeak } from "@automovie/interface";

/** Declares what a performer says as part of an action. */
export namespace AutoMovieMotionHumanSpeech {
  /**
   * Speak a line from one instant of the action.
   *
   * An action that is cut before the line ends stops the voice there.
   *
   * @param props The instant the line begins and the line.
   * @returns The speech, whose own instants other actions can start on.
   */
  export function speak<Instant extends string>(
    props: IAutoMovieMotionHumanPartSpeak<Instant>["props"],
  ): IAutoMovieMotionHumanPartSpeak<Instant> {
    return { type: "speak", props };
  }
}
