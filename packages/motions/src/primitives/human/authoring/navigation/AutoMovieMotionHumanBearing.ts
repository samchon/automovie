import type {
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanPartBearPerson,
  IAutoMovieMotionHumanPartBearingBear,
  IAutoMovieMotionHumanPartBearingCompress,
} from "@automovie/interface";

/**
 * Supports that bear the body: a body part on a surface, a body borne on other
 * performers, and a chest yielding under another's hands.
 *
 * A new support bears before the support it replaces is released, so the body
 * is never left unsupported.
 */
export namespace AutoMovieMotionHumanBearing {
  /**
   * Yield the chest under another performer's pressing contact and let it
   * recoil when the contact rises.
   *
   * @param props The chest site, the pressing contact, the depth and the
   *   window.
   * @returns The declared compression.
   */
  export function compress<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBearing.ICompress<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartBearingCompress<Instant> {
    return { type: "bearingCompress", props };
  }

  /**
   * Put a body part on a surface and let it carry weight there over a window:
   * the back against a wall, a forearm on a table, a knee on the floor, a hand
   * flat on a desk, a foot on a step, or the tip of a held cane.
   *
   * A hand that closes round a handle or a bar is a grip (`Grip`); a person
   * carried by others is `couple`; a body on a moving seat or deck is
   * `AutoMovieMotionHumanBase.ride`.
   *
   * @param props The body part, the surface, the window, the supports it
   *   replaces and the load.
   * @returns The declared bearing.
   */
  export function bear<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBearing.IBear<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartBearingBear<Instant> {
    return { type: "bearingBear", props };
  }

  /**
   * Play one role of a person borne on others: carried on the back, in the arms
   * or over a shoulder, dragged, walked between two helpers, or seated on two
   * bearers' clasped hands. Every performer declares its own role with the same
   * keys.
   *
   * Name `reach` and `back` to include the lift onto the bearers and the
   * set-down; `down` chooses whether the person ends on their feet or lying.
   * The clasped seats follow US Army MD0001, Emergency Medical Care, sections
   * 2-21 and 2-22. A lying set-down is the controlled lowering of Clinical
   * Skills for Health Professionals 3.7 and the UCSF catch-and-glide guide.
   *
   * @param props The role, the performers, the keys, the extra load and the
   *   window.
   * @returns The declared role.
   */
  export function couple<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBearing.ICouple<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartBearPerson<Instant> {
    return { type: "bearPerson", props };
  }
}
