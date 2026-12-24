import type {
  IAutoMovieMotionFrameTargetStation,
  IAutoMovieMotionHumanPartClaim,
  IAutoMovieMotionHumanSlot,
} from "@automovie/interface";

/** Declares which site of an entity a performer uses, and from where. */
export namespace AutoMovieMotionHumanSlot {
  /**
   * Keep a site for this performer over a window, such as a stand at a ladder's
   * foot or a seat saved on a bench.
   *
   * A grip, a support and a seat claim the sites they touch themselves. The
   * compiler refuses a claim on a site that is full or does not admit the role.
   *
   * @param props The entity, its site, the role, the occupying hand and the
   *   window. `after` as the end keeps the site past the action.
   * @todo Waits for one count of every claimed place over all performers and the
   *   roles a site admits. The compiler judges a `grip` alone today, against the
   *   claimant's own hold, and passes over every other role.
   */
  export function claim<Instant extends string>(
    props: IAutoMovieMotionHumanPartClaim<Instant>["props"],
  ): IAutoMovieMotionHumanPartClaim<Instant> {
    return { type: "claim", props };
  }

  /**
   * Name the place where the body stands, sits or kneels to use a site.
   *
   * Give it to a step or a base as its target. It claims nothing.
   *
   * The standing distance puts the site at working height (Grandjean 1988,
   * _Fitting the Task to the Man_, ch. 5).
   *
   * @param props The entity, its site and the posture.
   * @todo Waits for one resolver of every declared frame: the place of a body from
   *   which a site lies within its hand's or seat's reach. A `station` is refused
   *   wherever it is read today. A goal on the site itself then replaces it.
   */
  export function frame(
    props: IAutoMovieMotionHumanSlot.IFrame,
  ): IAutoMovieMotionFrameTargetStation {
    return { type: "station", ...props };
  }
}
