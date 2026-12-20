import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDominance,
} from "@automovie/interface";

/** Choose a side from an explicitly authored preference for the performer. */
export namespace AutoMovieMotionHumanDominance {
  /** Authored hand and foot preferences on the selected role. */
  export interface IRole {
    readonly dominance: IAutoMovieMotionHumanDominance;
  }

  /**
   * The performer's dominant hand and foot, as authored.
   *
   * @param context The role whose authored preference applies.
   * @returns The dominance.
   */
  export function of(
    context: IRole,
  ): IAutoMovieMotionHumanDominance {
    return context.dominance;
  }

  /**
   * The hand an action performs with: the named one, else the dominant hand.
   *
   * @param context The role whose authored preference applies.
   * @param named The side the author named; none when absent.
   * @returns The side.
   */
  export function hand(
    context: IRole,
    named?: AutoMovieHumanSide,
  ): AutoMovieHumanSide {
    return named ?? of(context).hand;
  }

  /**
   * The foot an action performs or leads with: the named one, else the
   * dominant foot.
   *
   * @param context The role whose authored preference applies.
   * @param named The side the author named; none when absent.
   * @returns The side.
   */
  export function foot(
    context: IRole,
    named?: AutoMovieHumanSide,
  ): AutoMovieHumanSide {
    return named ?? of(context).foot;
  }

  /**
   * The other side.
   *
   * @param side A side.
   * @returns Its opposite.
   */
  export function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
    return side === "right" ? "left" : "right";
  }
}
