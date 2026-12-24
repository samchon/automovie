import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

/** Name a specialization of an authored composition. */
export namespace AutoMovieMotionHumanActionRow {
  /**
   * Give a play the name of a special case of its action.
   *
   * The play keeps the family of the action it came from, so whatever may follow or
   * cut that action may follow or cut the special case.
   *
   * @example
   *   // A deep bow is a bow whose depth nobody changes.
   *   const deepBow = (props: Omit<IBow, "depth">) =>
   *     AutoMovieMotionHumanActionRow.of("deepBow", bow({ ...props, depth: 60 }));
   *
   * @param name The name of the special case.
   * @param play The play the action returned with its fixed parameters.
   * @returns The play under its new name.
   * @todo Waits for an interruption that is decided by the channels and contacts two
   *   actions use. Then no play carries a family.
   */
  export function of(
    name: string,
    play: IAutoMovieMotionHumanPlay,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...play,
      name,
      binding: { ...play.binding, family: play.binding?.family ?? play.name },
    };
  }
}
