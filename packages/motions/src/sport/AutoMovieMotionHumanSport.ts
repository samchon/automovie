import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanChestTrap,
  IAutoMovieMotionHumanCrossingVault,
  IAutoMovieMotionHumanDive,
  IAutoMovieMotionHumanForehand,
  IAutoMovieMotionHumanHammerTurn,
  IAutoMovieMotionHumanHeader,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRacket,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRelayPass,
  IAutoMovieMotionHumanThighTrap,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCrossing } from "../authoring/AutoMovieMotionHumanCrossing";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDominance } from "../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanEntry } from "../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../authoring/AutoMovieMotionHumanTrunk";
import { planHumanAction } from "../internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../internal/action-preparation/prepareHumanPlan";
import { prepareBaseballPosition } from "../internal/baseball/prepareBaseballPosition";
import { planBallSport } from "../internal/ball-sport/planBallSport";
import { planForehand } from "../internal/ball-sport/forehand/planForehand";
import { planHeader } from "../internal/ball-sport/header/planHeader";
import { planKickBall } from "../internal/ball-sport/kick-ball/planKickBall";
import { prepareGroundDefense } from "../internal/ball-sport/prepareGroundDefense";
import { prepareThighTrap } from "../internal/ball-sport/prepareThighTrap";
import { prepareFosburyFlop } from "../internal/field-athletics/prepareFosburyFlop";
import { prepareHammerTurn } from "../internal/field-athletics/prepareHammerTurn";
import { courtStroke } from "../internal/racket-stroke/courtStroke";
import { prepareImplementAddress } from "../internal/racket-stroke/prepareImplementAddress";
import { prepareImplementHit } from "../internal/racket-stroke/prepareImplementHit";
import { prepareRacketSplitStep } from "../internal/racket-stroke/prepareRacketSplitStep";
import { prepareRelayPass } from "../internal/relay-pass/prepareRelayPass";
import { prepareSprintStart } from "../internal/sprint-start/prepareSprintStart";
import { HumanMotionBound } from "../internal/human-refusal-diagnostics/HumanMotionBound";
import { noHumanMotionValue } from "../internal/human-refusal-diagnostics/noHumanMotionValue";

/**
 * The sport vocabulary's base actions: the acts the sport families' scenes
 * build on.
 */
export namespace AutoMovieMotionHumanSport {
  /**
   * Perform the hammer throw's successive whole turns. The lead leg bears
   * first on the heel and then on the ball, while the other foot leaves and
   * steps back into the turn. At `release` a held hammer continues at the
   * carrying grip's speed and spin. The empty hands mime the same release.
   *
   * @param context The turning foot, bearing targets and timed poses.
   * @returns The prepared turns and the final turn or release cue.
   * @throws {Error} For a missing plant, nonpositive
   *   timing, incomplete turn, or pivot outside the available supports.
   * @mechanics delegated
   */
  export function hammerTurn(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHammerTurn>,
  ): ReturnType<typeof prepareHammerTurn> {
    return prepareHammerTurn(context);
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
    mat: IAutoMovieMotionFrameTargetSite;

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
   * The run-up supplies the supported entry and the author supplies its
   * measured push and launch. The flight arches and opens one quarter-turn
   * backward into the named mat. The body must clear the bar's displayed
   * fixture and the back must reach the finite landing face first. The mat
   * compresses with the athlete on it and `touchdown` is decisive.
   *
   * @param context The running entry, bar, receiving mat and measured release.
   * @returns The prepared jump and its mat response.
   * @throws {Error} For refused take-off, flight,
   *   obstacle clearance or back reception.
   * @mechanics delegated
   */
  export function fosburyFlop(
    context: IAutoMovieMotionHumanActionContext<IFosburyFlop>,
  ): ReturnType<typeof prepareFosburyFlop> {
    return prepareFosburyFlop(context);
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
   * The lead hand drives the working face through contact and the supporting
   * hand follows the implement's own site. The full drives add the authored
   * trunk wind-up and finish. The putt leaves the ball with a level velocity.
   * Custody admits tangency of the displayed working face and the actual ball.
   *
   * @param context The planted athlete, implement, ball and authored stroke.
   * @returns The prepared stroke and ball launch with `impact` decisive.
   * @throws {Error} For invalid times, missing custody,
   *   an airborne putt velocity or a refused reach, grip or material contact.
   * @mechanics delegated
   */
  export function implementHit(
    context: IAutoMovieMotionHumanActionContext<ImplementHit>,
  ): ReturnType<typeof prepareImplementHit> {
    return prepareImplementHit(context);
  }

  /**
   * Step-vault a low obstacle with one bearing palm and the opposite foot.
   *
   * The actor faces the top at entry. `palmBearing`, `stepBearing`,
   * `throughLanded` and `vaultStood` mark the supported crossing through to
   * the standing exit beyond the far edge.
   *
   * @param context The entry and the named fixture surface the vault crosses.
   * @returns The fitted action with the standing exit as its decisive cue, or the crossing findings.
   * @mechanics delegated
   */
  export function parkourVault(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossingVault>,
  ): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
    const crossing = AutoMovieMotionHumanCrossing.prepareVault(context);
    const vault: typeof crossing.value = crossing.value;
    if (vault === null) return noHumanMotionValue(crossing);
    const phases: IAutoMovieMotionHumanPhases<"crossing" | "start" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "crossing", length: vault.end, fixed: true, event: false }],
      });
    return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases: { ...phases, events: () => [] },
      base: { ...crossing, value: vault.base },
      parts: [],
      family: "parkourVault",
      ...(crossing.success ? { decisive: "vaultStood" } : {}),
    });
  }

  /**
   * A sprint start from the blocks (`IAutoMovieMotionHumanAthletics.IParams`):
   * the crouched set, held, and the drive away from the blocks.
   *
   * The front foot (`front`) and the rear foot plant on the blocks (`on`, a
   * named pair of blocks, or the floor), the hands set behind the line and the
   * hips rise to the set; the set is held `hold` seconds, and the drive pushes
   * off for `drive` seconds. Skill and seed vary the set's crouch and the
   * drive's timing within the measured ranges.
   *
   * Events: `sprintStart` at the start.
   *
   * @param context The occurrence, with the feet, blocks, hold and drive
   *   bound.
   * @returns The prepared sprint start.
   * @throws {Error} `parameter` on a negative hold, a
   *   drive that is not positive, or a `front` foot the blocks cannot take;
   *   `affordance` on `on` when the named blocks cannot support the feet;
   *   `reach` on `set` when the body cannot reach the set over the blocks;
   *   `participant` on `sex` for a body that carries no sex, whose centre of
   *   mass behind the line has no measured stratum.
   * @mechanics local the set and drive keys (`planSprintStart`)
   */
  export function athletics(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAthletics.IParams>,
  ): ReturnType<typeof prepareSprintStart> {
    return prepareSprintStart(context);
  }

  /**
   * A team ball skill (`IAutoMovieMotionHumanBallSport.IParams`): a dribble,
   * dig, set, ready stance or throw-in with an implied ball, a court release
   * (`dribbleRelease`, `chestPass`, `bouncePass`, `setShot`,
   * `handballThrow`) that publishes the real held ball's flight, a high-hand
   * contest, or a volleyball serve, spike, block, receive or set.
   *
   * Each is a phrase: into the skill's ready posture, its stroke, the held
   * end and the return. The feet stay planted, except that a chest or bounce
   * pass may ride a ground-level `walk` or `run` and be released in stride.
   * Skill and seed vary the stroke's timing and path within the cited ranges
   * on the kind's own type.
   *
   * Events: `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax`; a
   * court release adds its release instant.
   *
   * @param context The occurrence, with the kind, ball and target bound.
   * @returns The prepared skill.
   * @throws {Error} `parameter` on `prop` for a court
   *   release without a held spherical ball, on `at` for a pass with no
   *   target, on `count` or `hold` out of range; `base` for a kind other than
   *   a ground-level pass over a carrier.
   * @mechanics local the skill's keyed hand places and its court release
   *   (`planBallSport`, `ballCourt`, `courtStroke`)
   */
  export function ballSport(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IParams>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    const result = planBallSport(context);
    const planned: typeof result.value = result.value;
    if (planned === null) return noHumanMotionValue(result);
    // A row of the skill (`setShot`, `volleyDig`) is cut into by its family.
    const value = "interrupts" in planned
      ? { ...planned, family: planned.family ?? "ballSport" }
      : preparePlanned(context, planned, "ballSport", result.success ? ["stand", "walk", "ballSport"] : []);
    return { ...result, value };
  }

  /**
   * A standing instep kick of a lying ball
   * (`IAutoMovieMotionHumanKickBall.IParams`): the kicking leg draws back over
   * the authored backswing, swings through the back of the ball along the
   * level line toward the target in 0.1 s (Wesson 2002), runs on over the
   * follow-through and returns to the stance.
   *
   * The instep meets the ball's sphere at its centre's height and drives
   * along the line at the foot's peak speed, read at the performer's skill
   * from 13.60 m/s (youth, Kapidžić et al. 2014) to 20.3 m/s (skilled,
   * Levanon and Dapena 1998). With `speed` the ball leaves its displayed
   * place at the contact with the authored velocity; without, the foot only
   * meets it. The support foot stays planted and the arms keep their entry
   * pose. The manner's tempo scales every phase.
   *
   * Events: `ready`, `strokeStart`, `stroke` (contact), `strokeEnd` and
   * `relax`.
   *
   * @param context The occurrence, with the ball, foot, target, phase lengths
   *   and launch bound.
   * @returns The prepared kick with `stroke` decisive.
   * @throws {Error} `parameter` on `backswing`,
   *   `followThrough` or `recovery` that is not positive, on `speed` that is
   *   not positive, on `lift` that is negative or given without `speed`, and
   *   on `target` over the ball; `affordance` on `ball` for a prop without a
   *   spherical collider; and whatever the strike refuses for a ball beyond
   *   the kicking leg's reach.
   * @mechanics local the contact point behind the ball on the kick's level
   *   line (`planKickBall`)
   */
  export function kickBall(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKickBall.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      ...planKickBall(context),
      family: "kickBall",
    });
  }

  /**
   * A football header (`IAutoMovieMotionHumanHeader.IParams`): the trunk
   * hinges about the hips and drives the forehead through the back of the
   * ball, read where it is at the contact second, along the level line toward
   * the target, then rises back to the stance over the authored recovery.
   *
   * The head strike is `AutoMovieMotionHumanWeapon.strike`'s, reading the ball
   * live through the contact. With `speed` the ball leaves the forehead at the
   * contact with the authored velocity; without, the forehead only meets it.
   * The feet stay planted and the arms keep their entry pose. The manner's
   * tempo scales both spans.
   *
   * Events: `ready`, `stroke` (contact) and `relax`.
   *
   * @param context The occurrence, with the ball, target, contact second,
   *   recovery and launch bound.
   * @returns The prepared header with `stroke` decisive.
   * @throws {Error} `parameter` on `impact`,
   *   `recovery` or `speed` that is not positive, on `lift` that is negative
   *   or given without `speed`, and on `target` over the ball; `affordance` on
   *   `ball` for a prop without a spherical collider; and whatever the head
   *   strike refuses for a ball beyond the trunk's reach.
   * @mechanics local the contact point behind the ball at the contact second
   *   on the header's level line (`planHeader`)
   */
  export function header(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeader.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      ...planHeader(context),
      family: "header",
    });
  }

  /**
   * Cushion an incoming football on the sternum while the feet stay planted.
   *
   * The trunk hinges to the authored point and unwinds on the same entered
   * base. The loose ball must meet the displayed surface as it moves into it.
   * The contact takes away the ball's inward velocity and gravity carries it
   * down. `trap` is the contact cue and `relax` marks the recovered stance.
   *
   * @param context The occurrence, ball, world contact point and action seconds.
   * @returns The prepared reception with `trap` decisive.
   * @throws {Error} For nonpositive timing, a trunk
   *   target outside the entered stance, an absent foot plant, or a missing
   *   or misaligned ball approach.
   * @mechanics delegated
   */
  export function chestTrap(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanChestTrap>,
  ): IAutoMovieMotionHumanPrepared {
    const p: IAutoMovieMotionHumanChestTrap = context.params;
    AutoMovieMotionHumanEntry.planted(context);
    const impact: number = HumanMotionBound.above(
      "impact",
      p.impact,
      0,
      "s",
    );
    const recovery: number = HumanMotionBound.above(
      "recovery",
      p.recovery,
      0,
      "s",
    );
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: impact, fixed: true },
        { name: "trap", length: recovery, fixed: true },
      ],
      names: { end: "relax" },
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.entered(context, { phases });
    const effector = { type: "chest" } as const;
    const trunk: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanTrunk.lean(
        AutoMovieMotionHumanAuthoring.over(context, [base]),
        {
          phases,
          start: "start",
          end: "end",
          rise: impact,
          fall: recovery,
          within: [
            {
              effector,
              target: {
                type: "world",
                transform: {
                  position: p.point,
                  rotation: AutoMovieEngineQuaternion.identity(),
                },
              },
            },
          ],
        },
      );
    const ball: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanCustody.strike(
        AutoMovieMotionHumanAuthoring.over(context, [base, trunk]),
        {
          phases,
          prop: p.ball,
          effector,
          time: "trap",
          aim: { type: "deflect", restitution: 0 },
          contact: "sphere",
        },
      );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [trunk, ball],
      family: "chestTrap",
      decisive: "trap",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "stand", window: "fromRelax", blend: "deliberate" }],
      }),
    });
  }

  /**
   * Receive a descending football against the front of the raised thigh.
   * The opposite foot bears as the thigh lifts, yields and returns to the
   * entered stance. `trap` removes the ball's velocity into the fitted face.
   *
   * @param context The incoming ball, thigh face address and timed body keys.
   * @returns The prepared one-leg reception, decisive at `trap`.
   * @throws {Error} For invalid timing or contact share,
   *   an unreachable support or an incoming ball away from the thigh.
   * @mechanics delegated
   */
  export function thighTrap(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThighTrap>,
  ): ReturnType<typeof prepareThighTrap> {
    return prepareThighTrap(context);
  }

  /**
   * Push off the ground toward the selected side, fly into the lateral
   * layout, and absorb the remaining horizontal motion on that side.
   *
   * @param context The keeper's push, launch, bearing side and ground friction.
   * @returns The prepared dive with `touchdown` decisive.
   * @throws {Error} For an incompatible launch, a
   *   missed side landing or a slide that cannot stop during the authored span.
   * @mechanics delegated
   */
  export function goalkeeperDive(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDive.IGoalkeeperDive>,
  ): ReturnType<typeof prepareGroundDefense> {
    return prepareGroundDefense(context);
  }

  /**
   * Leave the last plant moving forward, lower the named hip and carry the
   * incoming horizontal motion into a grounded friction slide.
   *
   * @param context The launch, hip, authored lean and ground friction.
   * @returns The prepared tackle with `touchdown` decisive.
   * @throws {Error} For an unavailable push, an invalid
   *   lean, the wrong first bearing, or a slide that runs past its span.
   * @mechanics delegated
   */
  export function slidingTackle(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDive.ISlidingTackle>,
  ): ReturnType<typeof prepareGroundDefense> {
    return prepareGroundDefense(context);
  }

  /**
   * A one-handed tennis forehand that returns the live ball
   * (`IAutoMovieMotionHumanForehand.IParams`): the racket arm draws back, the
   * face swings through the ball at the authored contact second and on, and
   * the racket returns to the stance.
   *
   * The held racket's face meets the back of the ball, read live, at its
   * centre's height on the level line toward `target`, and drives along that
   * line at the racquet head's peak speed, read at the performer's skill from
   * 31.1 m/s (high-performance youth) to 33.1 m/s (professionals). The forward
   * swing reaches the contact 0.26 s after it starts and runs on 0.065 s past
   * it (Landlinger et al. 2010); the backswing fills the time before it. With
   * `speed` the ball leaves the face at the contact with the authored velocity;
   * without, the face only meets it. The feet stay planted and the other arm
   * keeps its entry pose.
   *
   * Events: `ready`, `strokeStart`, `stroke` and `contact` (both at the
   * contact), `strokeEnd` and `relax`.
   *
   * @param context The occurrence, with the racket, ball, target, contact
   *   second, return and launch bound.
   * @returns The prepared forehand with `stroke` decisive.
   * @throws {Error} `parameter` on `impact` at or before
   *   the 0.26 s swing, on `recovery` or `speed` that is not positive, on
   *   `lift` that is negative or given without `speed`, and on `target` over
   *   the ball; `affordance` on `tool` when the racket hand does not hold the
   *   racket and on `ball` for a prop without a spherical collider; and
   *   whatever the strike refuses for a ball beyond the racket arm's reach.
   * @mechanics local the contact point behind the live ball on the return's
   *   level line and its racket roll (`planForehand`)
   */
  export function forehand(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanForehand.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      ...planForehand(context),
      family: "forehand",
    });
  }

  /**
   * A racket stroke or a sporting address (`IAutoMovieMotionHumanRacket.IParams`): a tennis serve,
   * forehand, backhand or volley, a badminton lunge or clear, a table-tennis
   * topspin, a squash drive or a padel glass return, swung with the named
   * implement in the racket hand (the dominant hand when `hand` is absent).
   *
   * The feet step to the stroke's base, the racket is drawn back to `ready`,
   * swung through `stroke` at the stroke's contact point (`contactAt` when
   * given) and recovered; a flying stroke takes off and lands about the
   * contact. The beats scale with the square root of stature, and the manner
   * paces every span but a flight.
   *
   * Events: `stepStart`, `plant`, `ready`, `strokeStart`, `stroke`,
   * `strokeEnd` and `relax`, with `takeoff` and `landing` for a flying stroke.
   * `readyPosition` and `golfAddress` instead use the authored feet and
   * hand or implement targets, with `ready` at the settled address.
   * A `splitStep` gathers, hops and lands on the authored wider sole frames.
   *
   * @param context The occurrence, with the stroke, hand, implement and
   *   contact bound.
   * @returns The prepared stroke.
   * @throws {Error} `parameter` on `split` for a missing
   *   split step, `parameter` on `address` for a missing setup, `affordance` for an
   *   unavailable held implement, or the footing and reach refusals.
   * @mechanics local the stroke's keyed racket path, feet and clock
   *   (`courtStroke`)
   */
  export function racket(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRacket.IParams>,
  ): ReturnType<typeof prepareRacketSplitStep> {
    const p: IAutoMovieMotionHumanRacket.IParams = context.params;
    if (p.kind === "readyPosition" || p.kind === "golfAddress")
      return prepareImplementAddress(context, {
        family: "racket",
        address: p.address,
        prop: p.implement,
        hand: p.hand,
        hold: p.hold,
        manner: p.manner,
      });
    if (p.kind === "splitStep") return prepareRacketSplitStep(context);
    const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
      context,
      p.hand,
    );
    const result = courtStroke(
        {
          ...context,
          params: {
            side,
            ...(p.manner === undefined ? {} : { manner: p.manner }),
          },
        },
        p.kind,
        {
          ...(p.contactAt === undefined ? {} : { contact: p.contactAt }),
          ...(p.implement === undefined ? {} : { implement: p.implement }),
        },
    );
    const plan: typeof result.value = result.value;
    if (plan === null) return noHumanMotionValue(result);
    const value = preparePlanned(context, plan, "racket", result.success ? ["stand", "walk", "racket"] : []);
    return { ...result, value };
  }

  /**
   * One role of a relay baton pass, performed over the run that carries it
   * (`IAutoMovieMotionHumanRelayPass.IParams`, `AutoMovieMotionHumanChain.over`).
   *
   * Both roles name the same film second `time`. The passing arm leaves the
   * run's swing over its free-movement time (`AutoMovieMotionHumanVariation.transport`
   * on the hand's measured travel to the pass goal), meets the goal at
   * `time`, holds the hand-over hold (the defaults key `handover.hold`,
   * Doehring et al. 2020) and returns to the swing over the same transport.
   * The outgoing hand opens flat at the authored `palm`, from the pelvis along
   * the runner's root frame, palm back and fingers down (the upsweep); the
   * incoming fist meets the outgoing runner's displayed palm, read live,
   * exactly at `time`. Only the passing arm is claimed: the run keeps the
   * legs, the trunk and the other arm. The pass is mimed.
   *
   * Events: `reach` as the arm leaves the swing, `pass` at `time`, `back` as
   * it returns, and `end` when it is back.
   *
   * @param context The overlaid occurrence, with the role, partner, second,
   *   palm, hand and zone bound.
   * @returns The prepared pass with `pass` decisive.
   * @throws {Error} `parameter` on `baton` or `end` (a
   *   worn baton has no public command yet: mime the pass), on `palm` when
   *   the outgoing role gives none, on `time` before the arm can reach the
   *   goal from the action's start (with the earliest second), and on `zone`
   *   when the runner at `time` lies outside it; the reach's refusals.
   * @mechanics local the takeover zone's check along the lane (`checkZone`),
   *   and the upsweep palm's attitude, a hand-built half turn in the root
   *   frame (`UPSWEEP`); a public named hand attitude would take it
   */
  export function relayPass(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRelayPass.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareRelayPass(context);
  }

  /**
   * A baseball fielding or batting position (`IAutoMovieMotionHumanBaseball.IParams`):
   * the catcher's receiving crouch or fielding a ground ball, entered over the
   * squat's descent, held the authored `hold` seconds and left over the same
   * time.
   *
   * - `catcherCrouch`: `AutoMovieMotionHumanEveryday.crouch`'s deep squat on
   *   raised heels (150 degrees of knee flexion, Escamilla 2001; the trunk
   *   inclined 32.9 degrees, Endo, Miura and Sakamoto 2020; 1.22 s down at the
   *   reference hip height, Hannan and King 2022). The glove palm opens toward
   *   the pitch, fingers up, at the authored `glove`: from the standing pelvis
   *   along the root frame as the action begins, held there in the world while
   *   the squat lowers the body. The throwing fist hangs from its shoulder
   *   clear of the leg (the `hang` place).
   * - `groundBall`: the parallel squat on flat heels (100 degrees, Escamilla
   *   2001; the trunk inclined 34.7 degrees, Kasahara et al. 2024; 1.0 s down).
   *   The glove's middle fingertip, the longest, meets the floor a forearm
   *   ahead of the feet (the `floor` place), the reach recruiting the trunk as
   *   the floor needs, and the throwing palm faces the glove palm, read live,
   *   a baseball's diameter above it (Official Baseball Rules 3.01), reaching
   *   from the body that lean carries. With `grounder`, the non-throwing hand
   *   receives the anchored moving ball at `ready` from the fitted crouch.
   *   An authored `grounder.glove` receives at the worn pocket.
   *
   * The throwing hand is the performer's dominant one
   * (`AutoMovieMotionHumanDominance`); the glove is on the other.
   *
   * The manner times the moving phases. The trunk keeps the balance over the
   * feet through the hold. The head is left to overlays.
   * `battingStance` steps into the authored sole frames and takes the named bat
   * pose with both hands, or rehearses the authored hand frames without a bat.
   *
   * Events: `set` at the start, `ready` at the position, `relax` as it rises.
   *
   * @param context The occurrence, with the kind, hold, glove and manner
   *   bound.
   * @returns The prepared position with `ready` decisive.
   * @throws {Error} `parameter` on `address` for a
   *   batting stance with no setup, on `glove` when a catcher's crouch
   *   gives none, and on `hold` when it is negative; the crouch's and the
   *   reach's refusals. Live fielding also checks the launch and capture.
   * @mechanics local the presented glove palm's attitude, a hand-built half
   *   turn in the root frame (`PRESENTED`); a public named hand attitude would
   *   take it
   */
  export function baseball(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBaseball.IParams>,
  ): ReturnType<typeof prepareBaseballPosition> | ReturnType<typeof prepareImplementAddress> {
    const params: IAutoMovieMotionHumanBaseball.IParams = context.params;
    if (params.kind === "battingStance")
      return prepareImplementAddress(context, {
        family: "baseball",
        address: params.address,
        prop: params.bat,
        hand: undefined,
        hold: params.hold,
        manner: params.manner,
      });
    return prepareBaseballPosition(context);
  }

  /**
   * Prepare a planner's plan as one carried phrase of the template's family,
   * so its rows are cut into by it, cut into each named action from its
   * `relax` on.
   */
  function preparePlanned(
    context: IAutoMovieMotionHumanActionContext,
    plan: IAutoMovieMotionHumanActionPlan,
    family: string,
    cuts: readonly string[],
  ): IAutoMovieMotionHumanPrepared {
    const motion: ReturnType<typeof planHumanAction> = planHumanAction(
      plan,
      context,
    );
    const phases: IAutoMovieMotionHumanPhases<"act" | "start" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "act", length: motion.end, fixed: true, event: false }],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      family,
      phases: { ...phases, events: () => [] },
      base: prepareHumanPlan(motion),
      parts: [],
      ...(motion.decisive === undefined ? {} : { decisive: motion.decisive }),
      interrupts: Object.fromEntries(
        cuts.map(
          (name: string): [string, IAutoMovieMotionHumanInterruptRow[]] => [
            name,
            [
              {
                window: { start: "relax", end: 1 },
                kind: "inertialize",
                entry: 0,
                blend: AutoMovieMotionHumanCut.blend("deliberate"),
              },
            ],
          ],
        ),
      ),
    });
  }
}
