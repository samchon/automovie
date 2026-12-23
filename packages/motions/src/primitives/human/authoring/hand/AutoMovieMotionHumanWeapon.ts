import type {
  IAutoMovieMotionHumanPartOfferLimb,
  IAutoMovieMotionHumanPartStrike,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanWeapon,
} from "@automovie/interface";

/**
 * Declares blows, limbs that meet a blow, feints and the timing of a defence.
 *
 * Each function returns data: an operation to bind on a composition, or the
 * phases of its clock. The compiler stops an offered limb at the first body it
 * meets, so two blows thrown at once each meet whatever is first in their way.
 *
 * Touch without force with `AutoMovieMotionHumanReach`.
 */
export namespace AutoMovieMotionHumanWeapon {
  /**
   * Drive a fist, foot, knee, elbow, forehead or held weapon's point through a
   * target at speed and take it back.
   *
   * `outcome` decides the contact: `stop` halts on the body met first, `land`
   * meets the target as choreographed, `graze` glances off, `miss` passes clear,
   * `feint` shows part of the way and `extend` strikes at nobody.
   *
   * @param props The striking point, its target, speed, outcome and instants.
   * @todo Waits for a limb solve that finds an elbow or a knee within the joints'
   *   ranges whenever one exists. A fist sent without `bend` can fail at its wrist
   *   today, although another elbow would keep it.
   */
  export function strike<Instant extends string>(
    props: IAutoMovieMotionHumanWeapon.IStrike<Instant>,
  ): IAutoMovieMotionHumanPartStrike<Instant> {
    return { type: "strike", props };
  }

  /**
   * Let a limb stop where it first meets another performer, as a blocking
   * forearm or a checking shin does.
   *
   * @param props The limb and the interval.
   * @todo Waits for a limb whose whole surface, thumb and fingers included, stops
   *   at the skin it first meets. The compiler stops the limb's own bones alone,
   *   and the goal of the arm carries the hand on into the partner.
   */
  export function offer<Instant extends string>(
    props: IAutoMovieMotionHumanWeapon.IOffer<Instant>,
  ): IAutoMovieMotionHumanPartOfferLimb<Instant> {
    return { type: "offerLimb", props };
  }

  /**
   * State the clock of a feint: the delivery shown to a share, then withdrawn in
   * the same time.
   *
   * @param props The full delivery's time and the share shown.
   * @returns The phases `delivery` and `shown`.
   */
  export function feint(
    props: IAutoMovieMotionHumanWeapon.IFeint,
  ): IAutoMovieMotionHumanPhases.ISequence<"delivery" | "shown"> {
    const length: IAutoMovieMotionHumanPhases.Length = {
      type: "range",
      range: props.delivery,
      share: props.share,
    };
    return {
      phases: [
        { name: "delivery", length, fixed: true },
        { name: "shown", length, fixed: true },
      ],
    };
  }

  /**
   * State the clock of a defence against one placed strike.
   *
   * The defender waits, reads the strike, moves into place by `set`, holds for
   * one movement past the strike's contact and returns. Skill decides how early
   * the strike is read, unless `outcome` states whether the defence is in time.
   *
   * @param props The strike answered, the movement's and the return's time, and
   *   the outcome.
   * @returns The phases `waits`, `read`, `set`, `contact` and `release`.
   */
  export function defend(
    props: IAutoMovieMotionHumanWeapon.IDefend,
  ): IAutoMovieMotionHumanPhases.ISequence<IAutoMovieMotionHumanWeapon.DefencePhase> {
    const { against, movement, hold, recovery, outcome }: typeof props = props;
    return {
      phases: [
        {
          name: "waits",
          length: {
            type: "reaction",
            against,
            ...(props.reading === undefined ? {} : { reading: props.reading }),
            movement,
            ...(outcome === undefined ? {} : { outcome }),
          },
          event: false,
          fixed: true,
        },
        { name: "read", length: movement, fixed: true },
        { name: "set", length: { type: "until", against }, fixed: true },
        { name: "contact", length: hold, fixed: true },
        { name: "release", length: recovery },
      ],
    };
  }
}
