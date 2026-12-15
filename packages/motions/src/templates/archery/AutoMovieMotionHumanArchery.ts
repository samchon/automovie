import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareArcheryDrawBow } from "../../internal/archery/human/prepareArcheryDrawBow";
import { prepareArcheryLoose } from "../../internal/archery/human/prepareArcheryLoose";
import { prepareArcheryNock } from "../../internal/archery/human/prepareArcheryNock";
import { prepareArcheryQuiverDraw } from "../../internal/archery/human/prepareArcheryQuiverDraw";

/**
 * Archery action templates for drawing an arrow from a quiver, nocking it on a
 * bowstring, drawing the bow to facial anchor, and loosing the arrow.
 *
 * Every template builds on `AutoMovieMotionHumanBase.entered` with
 * `overlay: true`, so the complete shooting sequence composes cleanly both
 * while standing on level ground and as an overlay over a moving mount
 * (`ride` on a chariot deck or `rideSeated` on a horse at canter), including
 * forward, broadside and rearward (Parthian) shots with the mount's heading
 * unchanged.
 */
export namespace AutoMovieMotionHumanArchery {
  /** Drawing an arrow from a worn or mounted quiver into the drawing hand. */
  export interface IQuiverDraw {
    /** Scene subject of the arrow prop to draw. */
    arrow: string;

    /** Optional quiver prop subject whose `socket` frame guides withdrawal. */
    quiver?: string;

    /** Optional bow already held by the opposite hand to keep carried. */
    bow?: string;

    /** Drawing hand; `right` when absent. */
    hand?: AutoMovieHumanSide;

    /** Arrow grasp site; `nockGrip` when absent. */
    site?: string;

    /**
     * Withdrawal clearance distance in metres, at least 0; `lift.height`
     * default (0.1 m) when absent.
     *
     * @minimum 0
     */
    lift?: number;
  }

  /** Seating a held arrow's `nock` socket onto the held bow's `nock` socket. */
  export interface INock {
    /** Scene subject of the held bow prop. */
    bow: string;

    /** Scene subject of the held arrow prop. */
    arrow: string;

    /** Drawing hand holding the arrow; `right` when absent. */
    hand?: AutoMovieHumanSide;

    /**
     * Optional approach duration in seconds, greater than 0; timed by aimed
     * Fitts transport (McIntosh et al. 2018) when absent.
     *
     * @exclusiveMinimum 0
     */
    duration?: number;

    /**
     * Settle hold in seconds once seated on the nock, at least 0; `grip.load`
     * (0.15 s, Johansson and Westling 1984) when absent.
     *
     * @minimum 0
     */
    hold?: number;
  }

  /** Raising the held bow onto the aiming line and drawing the string to anchor. */
  export interface IDrawBow {
    /** Scene subject of the held bow prop. */
    bow: string;

    /** Drawing hand; `right` when absent (bow held in the opposite hand). */
    hand?: AutoMovieHumanSide;

    /**
     * World point, prop site or performer region aimed at (forward, broadside
     * or rearward); 10 m ahead along the heading when absent.
     */
    target?: IAutoMovieMotionTarget;

    /**
     * Draw stroke duration in seconds, greater than 0; 1.0 s when absent
     * (Soylu et al. 2006, deliberate draw phase).
     *
     * @exclusiveMinimum 0
     */
    draw?: number;

    /**
     * Full-draw aiming hold in seconds, at least 0; 0.5 s when absent.
     *
     * @minimum 0
     */
    hold?: number;

    /**
     * Optional string slider travel in metres within `[0, bow.string.travel]`;
     * arm-scaled natural anchor travel when absent.
     *
     * @minimum 0
     */
    drawTravel?: number;
  }

  /** Releasing the drawn bowstring and launching the nocked arrow. */
  export interface ILoose {
    /** Scene subject of the held bow prop. */
    bow: string;

    /** Scene subject of the nocked arrow prop to launch. */
    arrow: string;

    /**
     * Bow-relative arrow launch speed in metres per second, greater than 0
     * (such as `AutoMovieArchetypeBow.launchSpeed`).
     *
     * @exclusiveMinimum 0
     */
    speed: number;

    /** Drawing hand; `right` when absent. */
    hand?: AutoMovieHumanSide;

    /** Aimed target kept through release and follow-through. */
    target?: IAutoMovieMotionTarget;

    /**
     * Aiming settle before release in seconds, at least 0; 0.1 s when absent.
     *
     * @minimum 0
     */
    delay?: number;

    /**
     * Post-release follow-through hold in seconds, greater than 0; 0.35 s
     * when absent (Ertan et al. 2003).
     *
     * @exclusiveMinimum 0
     */
    followThrough?: number;

    /**
     * Starting string travel in metres at release within
     * `[0, bow.string.travel]`, snapping to 0 at loose; natural anchor travel
     * when absent.
     *
     * @minimum 0
     */
    drawTravel?: number;
  }

  /**
   * Draw an arrow from a quiver into the drawing hand with a precision grip.
   *
   * Approach is timed by Fitts's law over the measured reach and grasp width
   * (`AutoMovieMotionHumanPhases`), followed by `grip.load` (0.15 s, Johansson
   * and Westling 1984) and withdrawal along the quiver's `socket` frame or
   * the body's `carry` frame. Works standing or over a moving mount (`ride` /
   * `rideSeated`).
   *
   * Events: `gripClosed` (decisive), `liftOff` (when `lift > 0`), `drawn`.
   *
   * @param context The standing, seated or carrier-overlaid occurrence.
   * @returns The prepared draw with arrow custody, or typed findings.
   * @mechanics delegated
   */
  export function quiverDraw(
    context: IAutoMovieMotionHumanActionContext<IQuiverDraw>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareArcheryQuiverDraw(context);
  }

  /**
   * Seat a held arrow's `nock` socket onto the held bow's `nock` socket and
   * transfer custody to a rigid mount on the bowstring.
   *
   * Works standing or over a moving mount (`ride` / `rideSeated`).
   *
   * Events: `nocked` (decisive), `release`.
   *
   * @param context The occurrence entering with `bow` in the bow hand and
   *   `arrow` in the drawing hand.
   * @returns The prepared nocking motion and mount transfer, or typed findings.
   * @mechanics delegated
   */
  export function nock(
    context: IAutoMovieMotionHumanActionContext<INock>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareArcheryNock(context);
  }

  /**
   * Raise the held bow onto the aiming line toward forward, broadside or
   * rearward (Parthian) targets, turn the trunk into archery side stance
   * within spine limits, sight along the arrow, and draw the bowstring to
   * facial anchor.
   *
   * Drives the bow's `string` slider from `0` to `drawTravel` over `draw` to
   * `drawn` so the bow limbs bend and any nocked arrow rides the string back.
   * Works standing or over `ride` / `rideSeated` with mount heading unchanged.
   *
   * Events: `draw`, `drawn` (decisive).
   *
   * @param context The occurrence entering with `bow` held by the bow hand.
   * @returns The prepared bow draw with string drive, or typed findings.
   * @mechanics delegated
   */
  export function drawBow(
    context: IAutoMovieMotionHumanActionContext<IDrawBow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareArcheryDrawBow(context);
  }

  /**
   * Release the drawn bowstring, snap the string back to brace, launch the
   * nocked arrow via `AutoMovieMotionHumanCustody.loose` (inheriting the
   * releasing hand's and mount's velocity), and hold follow-through.
   *
   * Events: `release` (decisive), `followThrough`.
   *
   * @param context The occurrence entering with `bow` held by the bow hand and
   *   `arrow` staged at the bow.
   * @returns The prepared loose with launch record and string snap, or typed
   *   findings.
   * @mechanics delegated
   */
  export function loose(
    context: IAutoMovieMotionHumanActionContext<ILoose>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareArcheryLoose(context);
  }
}
