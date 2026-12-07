import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStrideSportBallThrow } from "../internal/ball-delivery/IStrideSportBallThrow";
import type { IStyledSportBallThrow } from "../internal/ball-delivery/IStyledSportBallThrow";
import { prepareStrideSportBallThrow } from "../internal/ball-delivery/prepareStrideSportBallThrow";
import { prepareStyledSportBallThrow } from "../internal/ball-delivery/prepareStyledSportBallThrow";
import { throwingCatchObject } from "../internal/throwing/throwingCatchObject";
import { throwingThrowObject } from "../internal/throwing/throwingThrowObject";

/** Sports-ball deliveries and receptions. */
export namespace AutoMovieMotionHumanThrowing {
  /** An aimed, styled delivery of one held spherical sports ball. */
  export type IStyledThrow = IStyledSportBallThrow;

  /** An overarm sports-ball delivery after a contralateral stride. */
  export type IStrideThrow = IStrideSportBallThrow;

  /** A staged single-handed pass or toss from standing. */
  export interface IThrow {
    /** The delivering hand. */
    side: AutoMovieHumanSide;
    /** The sports ball held solely in `side`. Omit for an implied pass. */
    ball?: string;
    /** The ball origin's world release frame, or the palm frame for an implied pass. */
    release: IAutoMovieRigidTransform;
    /** Release velocity in world metres per second, with positive magnitude. */
    velocity: IAutoMovieVector3;
    /** Seconds from entry through the wind-up and swing to release, positive. */
    deliver: number;
    /** Seconds after release for the follow-through and return, positive. */
    recover: number;
    /** Metres beyond the release along `velocity` before the arm returns, positive. */
    follow: number;
  }

  /**
   * Deliver a sports ball one-handed from planted feet.
   *
   * The hand winds up, passes through the release frame at its peak speed,
   * follows through and returns to its entry arm pose. The reach command
   * varies the approach with the shared coordination model. The release cue
   * (`release`) and stroke boundary cue (`contact`) share the authored second.
   * A held ball leaves the displayed grip there at the stated velocity. For
   * an implied pass the free palm runs the stroke without a prop or grip.
   * The fingers open from `release`, when a smooth standing cut becomes legal.
   *
   * @param context The standing performer and the authored release and clock.
   * @returns A prepared pass with `release` decisive.
   * @throws {AutoMovieMotionHumanRefusal} On an overlay, unsupported entry or
   *   custody, or on clock, speed or reach outside the admitted range.
   * @see https://doi.org/10.1016/0021-9290(93)90084-R
   * @see https://doi.org/10.1080/02640410050074304
   * @mechanics delegated
   */
  export function throwObject(
    context: IAutoMovieMotionHumanActionContext<IThrow>,
  ): IAutoMovieMotionHumanPrepared {
    return throwingThrowObject(context);
  }

  /**
   * Deliver a held sports ball overarm, underarm, or as a toss.
   *
   * The selected style places the released hand relative to the entered
   * shoulder and sets the release elevation and delivery time. The current
   * grip carries the ball to release. Aim at the point the centre will pass
   * through in drag-free flight. The delivery keeps both feet planted.
   *
   * @param context The thrower, ball, throwing hand, style and aim point.
   * @returns The prepared delivery with its physical launch.
   * @throws {AutoMovieMotionHumanRefusal} On an unsupported ball or stance,
   *   a target above the release line, or an inadmissible arm trajectory.
   * @mechanics delegated
   */
  export function throwBall(
    context: IAutoMovieMotionHumanActionContext<IStyledThrow>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareStyledSportBallThrow(context, throwObject);
  }

  /**
   * Deliver a held sports ball after one stride from a two-foot ground stand.
   *
   * The foot opposite the throwing hand plants at 0.40 seconds and stays
   * planted through release at 0.65 seconds. The stance recovers by 1.20
   * seconds. The centre of the ball flies through the world target on the
   * direct trajectory for the given release speed, under uniform gravity.
   *
   * @param context The thrower, held ball, lead-foot travel and world aim.
   * @returns The prepared delivery with `release` decisive.
   * @throws {AutoMovieMotionHumanRefusal} On inadmissible support, custody,
   *   travel, speed, aim or arm reach.
   * @see https://pubmed.ncbi.nlm.nih.gov/25804970/
   * @mechanics delegated
   */
  export function strideThrow(
    context: IAutoMovieMotionHumanActionContext<IStrideThrow>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareStrideSportBallThrow(context);
  }

  /** A two-palm reception at a named instant of a ball's flight. */
  export interface ICatch {
    /** The source action's anchor, with one launch of the ball. */
    partner: string;
    /** The launched portable sphere. */
    ball: string;
    /** Positive seconds from the launch to interception. */
    intercept: number;
  }

  /**
   * Receive a launched sports ball with both palms.
   *
   * Both palms meet the displayed sphere at contact. The hands give with
   * its momentum through secured and settle it at the chest at held.
   * Reserve both hands and the ball in the playing's catching declaration.
   *
   * @param context The receiver, launch anchor, ball and flight time.
   * @returns The paired reception with contact decisive.
   * @throws {AutoMovieMotionHumanRefusal} If the paired staged catch cannot
   *   take the ball at the authored time.
   * @see {@link AutoMovieMotionHumanCourt.stageCatch}
   * @mechanics delegated
   */
  export function catchObject(
    context: IAutoMovieMotionHumanActionContext<ICatch>,
  ): IAutoMovieMotionHumanPrepared {
    return throwingCatchObject(context);
  }
}
