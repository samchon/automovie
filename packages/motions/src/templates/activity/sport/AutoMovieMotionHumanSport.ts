import type {
  AutoMovieHumanSide,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanChestTrap,
  IAutoMovieMotionHumanCrossingVault,
  IAutoMovieMotionHumanDive,
  IAutoMovieMotionHumanForehand,
  IAutoMovieMotionHumanHammerTurn,
  IAutoMovieMotionHumanHeader,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRacket,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRelayPass,
  IAutoMovieMotionHumanThighTrap,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { playBallSport } from "../../../internal/ball-sport/playBallSport";
import { playChestTrap } from "../../../internal/ball-sport/playChestTrap";
import { playForehand } from "../../../internal/ball-sport/playForehand";
import { playGroundDefense } from "../../../internal/ball-sport/playGroundDefense";
import { playHeader } from "../../../internal/ball-sport/playHeader";
import { playKickBall } from "../../../internal/ball-sport/playKickBall";
import { playThighTrap } from "../../../internal/ball-sport/playThighTrap";
import { playBaseballPosition } from "../../../internal/baseball/playBaseballPosition";
import { playFosburyFlop } from "../../../internal/field-athletics/playFosburyFlop";
import { playHammerTurn } from "../../../internal/field-athletics/playHammerTurn";
import { performLayered } from "../../../internal/layered-action/performLayered";
import { playCourtStroke } from "../../../internal/racket-stroke/playCourtStroke";
import { playImplementAddress } from "../../../internal/racket-stroke/playImplementAddress";
import { playImplementHit } from "../../../internal/racket-stroke/playImplementHit";
import { playSplitStep } from "../../../internal/racket-stroke/playSplitStep";
import { playRelayPass } from "../../../internal/relay-pass/playRelayPass";
import { playSprintStart } from "../../../internal/sprint-start/playSprintStart";
import { AutoMovieMotionHumanCrossing } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanCrossing";
import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";

/**
 * The sport vocabulary's base actions: the acts the sport families' scenes
 * build on.
 */
export namespace AutoMovieMotionHumanSport {
  /**
   * Perform the hammer throw's successive whole turns. The lead leg bears
   * first on the heel and then on the ball, while the other foot leaves and
   * steps back into the turn. At `release` a held hammer flies on at the
   * carrying grip's speed and spin. Empty hands mime the same release.
   *
   * @param context The turning foot, bearing targets, timed poses and the held
   *   hammer.
   * @returns The turns, decisive at the last turn or the release.
   */
  export function hammerTurn(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHammerTurn>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playHammerTurn(context);
  }

  /** A high jump from one planted foot over a bar to a sprung landing mat. */
  export interface IFosburyFlop {
    /** The bearing foot on the last step of the approach. */
    takeoffFoot: AutoMovieHumanSide;

    /** Seconds on the final plant before release. */
    push: number;

    /** The centre-of-mass launch velocity, world metres per second. */
    velocity: IAutoMovieVector3;

    /** A half turn to face back toward the run-up, or zero from a turned entry. */
    twists: -0.5 | 0 | 0.5;

    /** A fixed arrival location on the mat. The natural ballistic location when absent. */
    to?: IAutoMovieMotionFrameTarget;

    /** The bar's fixed collision prop. */
    bar: string;

    /** The separately movable mat's finite bearing site. */
    mat: IAutoMovieMotionFrameTargetSite & { entity: string };

    /** Loaded frequency of the receiving mat, hertz. */
    frequency: number;

    /** Available material compression, metres. */
    travel: number;

    /** Seconds of bearing response after the predicted descent. */
    absorb: number;
  }

  /**
   * Clear the high-jump bar from the last planted step and land on the back.
   *
   * The body arches a quarter turn backward over the bar without touching it and
   * lands on the back. The mat sinks under it.
   *
   * Events: `flight` and `touchdown`.
   *
   * @param context The take-off foot, the push and launch, the bar and the mat.
   * @returns The jump, decisive at `touchdown`.
   */
  export function fosburyFlop(
    context: IAutoMovieMotionHumanActionContext<IFosburyFlop>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playFosburyFlop(context);
  }

  /** A two-handed drive through a golf ball or baseball, or a level putt. */
  export type ImplementHit = IPutt | IDrivenHit;

  /** A level putt with the club's face normal aimed along the green. */
  export interface IPutt extends IImplementImpact {
    /** The sporting stroke. */
    kind: "golfPutt";
  }

  /** A full swing driven through the contact and followed with the trunk. */
  export interface IDrivenHit extends IImplementImpact {
    /** The sporting stroke and the implement surface it uses. */
    kind: "golfDrive" | "baseballHit";

    /** The lead arm's posture as it winds the implement back. */
    windup: IAutoMovieMotionHumanReach.IWindup;

    /** Authored trunk turns in degrees, and seconds from impact to peak finish. */
    turn: { backswing: number; finish: number; finishAfter: number };
  }

  /** The held implement and the physical contact shared by the three strokes. */
  export interface IImplementImpact {
    /** The implement already carried in its lead hand. */
    tool: string;

    /** The explicitly named lead hand when both hands entered holding it. */
    hand?: AutoMovieHumanSide;

    /** The actual ball after it has been placed or pitched. */
    ball: string;

    /** The supporting grip site and the motion it allows at the contact. */
    support: { site: string; freedom: IAutoMovieMotionContactFreedom };

    /** The desired working surface frame at impact, with +Y toward the ball. */
    target: IAutoMovieMotionFrameTarget;

    /** Seconds from entry to the supporting grasp. */
    ready: number;

    /** More seconds from that grasp to impact. */
    swing: number;

    /** Seconds to finish after impact. */
    recovery: number;

    /** Implement contact speed in metres per second. */
    speed: number;

    /** Travel beyond contact in metres along the target's +Y. */
    follow: number;

    /** Authored outgoing ball velocity in world metres per second. */
    velocity: IAutoMovieVector3;

    /** Optional forward hip hinge during the stroke in degrees. */
    lean?: number;
  }

  /**
   * Strike a real ball with a two-handed club or bat at the authored second.
   *
   * The lead hand drives the working face through the ball and the other hand
   * stays on its own grip. A full drive winds the trunk up and finishes the
   * turn. The ball leaves with the authored velocity.
   *
   * @param context The implement, the ball and the stroke.
   * @returns The stroke, decisive at `impact`.
   */
  export function implementHit(
    context: IAutoMovieMotionHumanActionContext<ImplementHit>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playImplementHit(context);
  }

  /**
   * Step-vault a low obstacle with one bearing palm and the opposite foot.
   *
   * The actor faces the top at entry. `palmBearing`, `stepBearing`,
   * `throughLanded` and `vaultStood` mark the supported crossing through to
   * the standing exit beyond the far edge.
   *
   * @param context The top ahead and the bearing hand.
   * @returns The vault, decisive at the standing exit.
   */
  export function parkourVault(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossingVault>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { clock, operation } = AutoMovieMotionHumanCrossing.prepareVault({
      ...context.params,
      hand: context.params.hand ??
        AutoMovieMotionHumanDominance.other(AutoMovieMotionHumanDominance.hand(context)),
    });
    return performLayered<
      | "start"
      | "planting"
      | "palmBearing"
      | "stepBearing"
      | "throughLanded"
      | "end"
    >(context, {
      family: "parkourVault",
      decisive: "vaultStood",
      timing: { ...clock, names: { end: "vaultStood" } },
      body: [operation],
    });
  }

  /**
   * Crouch into a sprint start's set, hold it to the gun and drive away.
   *
   * The front foot and then the rear one step back to their blocks, the hands
   * bear on the start line and the hips rise into the set. With `drive`, the
   * hands leave one reaction after the gun, then the rear foot, then the front
   * one.
   *
   * Events: `onYourMarks`, `set` and `gun`, and with `drive` also `release`,
   * `rearBlockOff` and `blockExit`.
   *
   * @param context The front foot, the blocks, the hold and the drive.
   * @returns The start, decisive at `set`.
   */
  export function athletics(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAthletics.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playSprintStart(context);
  }

  /**
   * Perform a team ball skill.
   *
   * `dribble`, `dig`, `set`, `ready` and `throwIn` need no ball.
   * `dribbleRelease`, `chestPass`, `bouncePass`, `setShot` and
   * `handballThrow` let a held ball go. The others are a high-hand contest
   * and the volleyball serve, spike, block, receive and set. A chest or bounce
   * pass may play over a walk or a run.
   *
   * Events: `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax`, with
   * the release of a thrown ball.
   *
   * @param context The skill, the ball and its target.
   * @returns The skill, decisive at its stroke or release.
   */
  export function ballSport(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playBallSport(context);
  }

  /**
   * A standing instep kick of a lying ball
   * (`IAutoMovieMotionHumanKickBall.IParams`): the kicking leg draws back over
   * the authored backswing, swings through the back of the ball along the
   * level line toward the target in 0.1 s (Wesson 2002), runs on over the
   * follow-through and returns to the stance.
   *
   * The instep meets the ball at its centre's height at the foot's peak speed,
   * from 13.60 m/s for a youth player (Kapidžić et al. 2014) to 20.3 m/s for a
   * skilled one (Levanon and Dapena 1998). With `speed` the ball leaves with
   * the authored velocity; without, the foot only meets it. The planted support
   * leg bends into the kick (Augustus et al. 2017, PMID 26954358). The arms
   * keep their entry pose.
   *
   * Events: `ready`, `strokeStart`, `stroke` (contact), `strokeEnd` and
   * `relax`.
   *
   * @param context The ball, foot, target, phase lengths and launch.
   * @returns The kick, decisive at `stroke`.
   */
  export function kickBall(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKickBall.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playKickBall(context);
  }

  /**
   * A football header (`IAutoMovieMotionHumanHeader.IParams`): the trunk
   * hinges about the hips and drives the forehead through the back of the
   * ball, read where it is at the contact second, along the level line toward
   * the target, then rises back to the stance over the authored recovery.
   *
   * The head follows the ball to the contact and the knees bend where the trunk
   * needs it. With `speed` the ball leaves the forehead with the authored
   * velocity; without, the forehead only meets it. The feet stay planted and
   * the arms keep their entry pose.
   *
   * Events: `ready`, `stroke` (contact) and `relax`.
   *
   * @param context The ball, target, contact second, recovery and launch.
   * @returns The header, decisive at `stroke`.
   */
  export function header(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeader.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playHeader(context);
  }

  /**
   * Cushion an incoming football on the sternum while the feet stay planted.
   *
   * The trunk hinges to the authored point and rises again. The contact takes
   * away the ball's inward velocity and gravity carries it down.
   *
   * Events: `prepare`, `trap` (contact) and `relax`.
   *
   * @param context The ball, the world contact point and the seconds.
   * @returns The reception, decisive at `trap`.
   */
  export function chestTrap(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanChestTrap>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playChestTrap(context);
  }

  /**
   * Receive a descending football against the front of the raised thigh.
   * The opposite foot bears as the thigh lifts, yields and returns to the
   * entered stance. `trap` takes away the ball's velocity into the thigh.
   *
   * @param context The ball, the raised side, the contact's place along the
   *   thigh and the timed body keys.
   * @returns The reception, decisive at `trap`.
   */
  export function thighTrap(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThighTrap>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playThighTrap(context);
  }

  /**
   * Push off the ground toward the selected side, fly into the lateral
   * layout, and absorb the remaining horizontal motion on that side.
   *
   * Events: `flight` and `touchdown`.
   *
   * @param context The keeper's push, launch, bearing side and ground friction.
   * @returns The dive, decisive at `touchdown`.
   */
  export function goalkeeperDive(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDive.IGoalkeeperDive>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playGroundDefense(context);
  }

  /**
   * Leave the last plant moving forward, lower the named hip and carry the
   * incoming horizontal motion into a grounded friction slide.
   *
   * Events: `flight` and `touchdown`.
   *
   * @param context The launch, hip, authored lean and ground friction.
   * @returns The tackle, decisive at `touchdown`.
   */
  export function slidingTackle(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDive.ISlidingTackle>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playGroundDefense(context);
  }

  /**
   * A one-handed tennis forehand that returns the live ball
   * (`IAutoMovieMotionHumanForehand.IParams`): the racket arm draws back, the
   * face swings through the ball at the authored contact second and on, and
   * the racket returns to the stance.
   *
   * The face meets the ball at its centre's height on the level line toward
   * `target`, at the racquet head's peak speed, from 31.1 m/s for a
   * high-performance youth player to 33.1 m/s for a professional. The forward
   * swing takes 0.26 s to the contact and runs on 0.065 s past it (Landlinger
   * et al. 2010). The backswing fills the time before it. With `speed` the ball
   * leaves the face with the authored velocity; without, the face only meets
   * it. The feet stay planted and the other arm keeps its entry pose.
   *
   * Events: `ready`, `strokeStart`, `stroke` and `contact` (both at the
   * contact), `strokeEnd` and `relax`.
   *
   * @param context The racket, ball, target, contact second, return and launch.
   * @returns The forehand, decisive at `stroke`.
   */
  export function forehand(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanForehand.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playForehand(context);
  }

  /**
   * Play a racket stroke, take a sporting address or hop into a split step.
   *
   * The strokes are a tennis serve, forehand, backhand or volley, a badminton
   * lunge or clear, a table-tennis topspin, a squash drive and a padel glass
   * return. The feet step to the stroke's base and the racket is drawn back,
   * swung through the contact point and recovered. A flying stroke takes off
   * and lands about the contact. The dominant hand swings when `hand` is
   * absent.
   *
   * `readyPosition` and `golfAddress` take the authored footprints and the
   * implement's authored pose. `splitStep` hops onto the wider stance.
   *
   * Events: `stepStart`, `plant`, `ready`, `strokeStart`, `stroke`,
   * `strokeEnd` and `relax`, with `takeoff` and `landing` for a flying stroke.
   *
   * @param context The stroke or address, the hand, the implement and the
   *   contact point.
   * @returns The stroke, decisive at `stroke`, the address, decisive at
   *   `ready`, or the split step, decisive at its landing.
   */
  export function racket(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRacket.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IAutoMovieMotionHumanRacket.IParams = context.params;
    if ("address" in p)
      return playImplementAddress(context, { ...p, family: "racket" });
    if (p.kind === "splitStep") return playSplitStep({ ...context, params: p });
    return playCourtStroke(context, { ...p, family: "racket" });
  }

  /**
   * Perform one role of a relay baton pass over the run that carries it.
   *
   * Both roles name the same film second `time`. The outgoing hand opens flat
   * behind the hip, palm back and fingers down (the upsweep), and the incoming
   * runner pushes the baton, or an empty fist, into that palm at `time`. The run
   * keeps the legs, the trunk and the other arm.
   *
   * Events: `reach` as the arm leaves the swing, `pass` at `time`, `back` as
   * it returns and `end` when it is back.
   *
   * @param context The role, the partner, the second, the palm, the baton and
   *   the takeover zone.
   * @returns The pass, decisive at `pass`.
   */
  export function relayPass(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRelayPass.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playRelayPass(context);
  }

  /**
   * Take a baseball fielding or batting position, hold it and stand again.
   *
   * - `catcherCrouch`: the deep squat on raised heels, the glove palm open
   *   toward the pitch at the authored place and the throwing fist hanging.
   * - `groundBall`: the parallel squat on flat heels, the glove's fingertips on
   *   the floor and the throwing palm over it. With `grounder`, the glove
   *   takes the rolling ball at `ready`.
   * - `battingStance`: the authored footprints and the bat's authored pose in
   *   both hands, or the authored hand frames without a bat.
   *
   * The throwing hand is the dominant one and the glove is on the other.
   *
   * Events: `set` at the start, `ready` at the position and `relax` as it
   * rises.
   *
   * @param context The position, the hold, the glove's place and the manner.
   * @returns The position, decisive at `ready`.
   */
  export function baseball(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBaseball.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const params: IAutoMovieMotionHumanBaseball.IParams = context.params;
    if (params.kind === "battingStance")
      return playImplementAddress(
        context,
        params.bat === undefined
          ? { ...params, family: "baseball" }
          : { ...params, family: "baseball", implement: params.bat },
      );
    return playBaseballPosition({ ...context, params });
  }
}
