import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanCourtGuard,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionManner,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { courtRimHand } from "../../../internal/court-ball/courtRimHand";
import { holdsCourtBall } from "../../../internal/court-ball/holdsCourtBall";
import { prepareCourtChestPass } from "../../../internal/court-ball/prepareCourtChestPass";
import { prepareCourtDribble } from "../../../internal/court-ball/prepareCourtDribble";
import { prepareCourtStageCatch } from "../../../internal/court-ball/prepareCourtStageCatch";
import { prepareHighHandContest } from "../../../internal/court-ball/prepareHighHandContest";
import { prepareHumanCourtGuard } from "../../../internal/court-ball/prepareHumanCourtGuard";
import { prepareCourtBoxOut } from "../../../internal/court-basketball/prepareCourtBoxOut";
import { prepareCourtJumpShot } from "../../../internal/court-basketball/prepareCourtJumpShot";
import { prepareCourtLayup } from "../../../internal/court-basketball/prepareCourtLayup";
import { prepareCourtReady } from "../../../internal/court-basketball/prepareCourtReady";
import { prepareCourtRebound } from "../../../internal/court-basketball/prepareCourtRebound";

/**
 * Court action templates and basketball possession and rim targets.
 *
 * Composition guide for live athletic play (basketball, volleyball, court sports):
 *
 * - Active defense: use {@link guard} to follow a moving opponent along the
 *   defended line in a crouched stepping stance with live gaze and an optional
 *   raised contest hand.
 * - Off-ball athletic stance: use {@link ready} (default `depth: 0.1`,
 *   `pitch: 16`, `relax: 0`) or a deep {@link boxOut} (`depth >= 0.12`,
 *   `pitch >= 18`, `relax: 0`) so planted players keep bent knees, forward
 *   lean and active elbows rather than snapping upright into a neutral
 *   attention pose. Never insert bare `AutoMovieMotionHumanEveryday.stand`
 *   between active court beats.
 * - Moving ball-handling and gaze: layer {@link dribble} and
 *   `AutoMovieMotionHumanEveryday.look` over `AutoMovieMotionHumanGait.walk`
 *   or `run` via `AutoMovieMotionHumanChain.over` so the athlete keeps active
 *   arms and tracking gaze while moving.
 * - Moving one-foot layups vs. jump-stops: cut `AutoMovieMotionHumanGait.walk`
 *   (for example `pace: "fast"` during level single-foot descent, with
 *   `push: 0.16`–`0.18` so the pelvis stays within single-leg reach) directly
 *   into {@link layup} (`family: "jump"`) with `feet: "left"` or `"right"` to
 *   carry stride momentum into a one-foot takeoff; use `feet: "both"` for a
 *   planted two-foot jump-stop finish.
 * - Flow-through and Frame 0: keep `relax: 0` on {@link ready} and chained
 *   {@link boxOut} calls (or cut from `ready`) and begin the shot after a
 *   brief athletic pre-roll so neither Frame 0 nor action boundaries dip into
 *   upright neutral standing.
 */
export namespace AutoMovieMotionHumanCourt {
  /**
   * Guard the line between a moving attacker and a hoop or other defended point.
   * Compose the attacker first. The defender follows the delayed line with a
   * crouched gait, looks toward the attacker, and can raise one contest hand
   * (`contest: "left" | "right"`). Prefer this over stationary stances whenever
   * defending an active ball-handler or cutter.
   * The guarded line must have room for the requested gap throughout the action.
   *
   * @param context The defender, target, spacing and duration.
   * @returns A prepared stepping action and its realized footfalls.
   * Returned findings explain when a distance or duration is outside
   *   its range, the defended line has insufficient space or the route cannot
   *   be stepped from the entry.
   * @mechanics delegated
   */
  export function guard(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCourtGuard>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanCourtGuard(context);
  }

  /** A planted chest pass with a held ball and a world-space arrival. */
  export interface IChestPass {
    /** The held, portable, drag-free sphere with a `grip` site at its centre. */
    prop: string;

    /** Where the ball's centre is aimed, in world metres. */
    at: IAutoMovieVector3;

    /**
     * Positive flight seconds to `at`, 0.42 when absent.
     *
     * @exclusiveMinimum 0
     */
    flightDuration?: number;

    /** Pace and hold of the delivery and recovery, on the action clock. */
    manner?: IAutoMovieMotionHumanBallSport.IParams["manner"];
  }

  /**
   * Push a held ball from the chest with a planted base and two-arm finish.
   *
   * Chain directly from a crouched catch (`stageCatch`), {@link ready}, or the
   * `held` event of {@link dribble} without inserting an upright neutral
   * `stand` between active beats; cut out from `strokeEnd` or `relax` into
   * locomotion or {@link ready} so the passer stays athletic after release.
   *
   * The hands that enter with the ball carry its centre through `ready` and
   * release it at `stroke`, 0.76 arm lengths ahead of the displayed
   * shoulders' midpoint. The palms face each other through the push, and a
   * free hand joins without taking custody. The palms turn during the
   * follow-through to `strokeEnd`, stay out through `relax` and return by
   * `end`. The neutral events are at 0.37 s (`ready` and
   * `strokeStart`), 0.61 s (`stroke`), 0.83 s (`strokeEnd`) and 1.68 s
   * (`relax`), ending at 2.02 s. The head's look adds `gazeOn` and
   * `settled`. Manner scales the action spans. Playback aims from the
   * displayed ball centre at release, with target and flight seconds
   * independent of pace and the seed.
   *
   * @param context The standing performer, ball in one or both hands and aim.
   * @returns The prepared delivery with `stroke` decisive and one launch.
   * Returned findings explain an overlay or unsupported base,
   *   an occupied supporting hand, an unsuitable ball, a nonpositive flight
   *   duration, or a delivery pose the arms cannot reach.
   * @see https://assets.fiba.basketball/image/upload/documents-corporate-wabc-coaching-level-manuals-level-1-eng.pdf#page=188
   * @see https://github.com/samchon/automovie/blob/4a1f3b0dff4de81455e0301ab6e64f818a33db6d/packages/motions/src/sport/internal/ballCourt.ts
   * @mechanics delegated
   */
  export function chestPass(
    context: IAutoMovieMotionHumanActionContext<IChestPass>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCourtChestPass(context);
  }

  /**
   * Dribble a held basketball `count` times, standing or over a ground-level
   * walk or run (`AutoMovieMotionHumanChain.over`).
   *
   * Use it for a player bouncing the ball in place or carrying it up the court:
   * play `AutoMovieMotionHumanGait.walk` or `run` and layer this via
   * `AutoMovieMotionHumanChain.over` so the ball-handler never drops into
   * hanging neutral arms while advancing. Pair with an overlaid
   * `AutoMovieMotionHumanEveryday.look` when scanning teammates or the rim.
   * A pass, a shot, a running {@link layup} or another dribble follows from `held`.
   *
   * The hand that holds the ball, palm down, takes it at the authored `palm`
   * (a place from the pelvis along the performer's root frame, the rig
   * origin's frame lifted to where the pelvis stands over it at rest, so a
   * carrier's run carries it). It
   * rides the ball down `stroke` metres over `contact` seconds and lets it go.
   * The floor bounces the ball back into the hand at `palm` `period` seconds
   * after the push began, and it pushes again. The first push follows a gather
   * of one bounce's time (`period - contact`), and the hand holds the last
   * rebound for `contact` seconds before the act ends. Each push's velocity is
   * solved by `AutoMovieMotionHumanCustody.launch`'s `rebound` aim from where
   * the hand stands at the next catch on the composed body and from the ball's
   * restitution. The authored seconds are kept as given (`fixed`), so the
   * manner does not retime them.
   *
   * No source gives a dribble's cadence, the hand's time on the ball, its
   * place beside the hip or the push's travel, so all four are the author's.
   * Skill and seed change nothing; vary the parameters between dribbles.
   *
   * Events: `push1`, `release1`, then `push` and `release` of each later
   * bounce, then `held`. The decisive instant is `release1`.
   *
   * @param context The ball, hand, count, period, contact, palm place and
   *   stroke.
   * @returns The prepared dribble.
   * Returned findings include `base` on `over` for a carrier that
   *   stands on a prop, and on `base` for a dribble entered other than
   *   standing with no carrier. `affordance` on `ball` when the dribbling hand
   *   does not hold the ball. `parameter` on `hand` when both hands hold it, on
   *   `count` (a whole number of at least 1), `period` (positive), `contact`
   *   (strictly between 0 and `period`) and `stroke` (at least 0). Also the
   *   arm's `reach` refusals for a palm place out of reach, and the launch's
   *   refusals for a ball without restitution or a palm below the floor.
   * @mechanics delegated
   */
  export function dribble(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IDribble>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCourtDribble(context);
  }

  /** A reception of an anchored sports-ball flight. */
  export type IStageCatch = IStageCatchOneHand | IStageCatchPaired;

  /** A one-hand reception using the ball's catching grip. */
  export interface IStageCatchOneHand {
    /** The earlier playing's anchor, with one launch of `ball`. */
    partner: string;

    /** A portable ball or rigid prop with a matching spherical one-hand grip. */
    ball: string;

    /** The free hand that catches the ball. */
    hand: AutoMovieHumanSide;

    /** Paired hands are specified by their own variant. */
    hands?: never;

    /**
     * Positive seconds after the launch, including any intervening rebound.
     *
     * @exclusiveMinimum 0
     */
    intercept: number;
  }

  /** A two-palm reception of a launched sphere. */
  export interface IStageCatchPaired extends Omit<
    IStageCatchOneHand,
    "hand" | "hands"
  > {
    /** The left and right palms that receive the ball together. */
    hands: readonly ["left", "right"];

    /** The paired reception uses both hands. */
    hand?: never;
  }

  /**
   * Catch a launched sports ball with one hand or two palms. One hand can
   * also receive a rigid prop by its round grip on a spherical collider.
   *
   * Stand with both feet planted, or play over a placed action that carries
   * the receiver and yields the catching arm and hand.
   *
   * `prepare` falls 0.1 s before the pinned `contact`. The original launch
   * must still carry the ball at `contact`. The hand takes custody there, and
   * `secured` marks the turn of the give that absorbs the incoming motion.
   * At neutral tempo the plan lasts another 1.15 s after contact. A paired
   * catch also marks `reach` and `held`, when the ball settles at the chest.
   * Stand, walk and a new throw or pass can cut in from `secured`.
   *
   * Play it with a `catching` reservation for the ball and the selected hands
   * while the performance lays out the incoming flight.
   *
   * @param context The receiver, launch anchor, ball, hand and flight time.
   * @returns The prepared reception with `contact` decisive and a captured hold per hand.
   *   The result reports an unsupported base or grip,
   *   a missing or ambiguous launch, an interception too early to prepare,
   *   or a flight that the selected hand cannot take at that time. A ball
   *   beyond arm reach is a `reach` refusal on `partner`.
   * @see https://github.com/samchon/automovie/blob/4a1f3b0dff4de81455e0301ab6e64f818a33db6d/packages/motions/src/throwing/internal/stageCatch.ts
   * @mechanics delegated
   */
  export function stageCatch(
    context: IAutoMovieMotionHumanActionContext<IStageCatch>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCourtStageCatch(context);
  }

  /**
   * Test whether the performer holds a portable rigid ball at entry.
   *
   * A ball has one sphere collider. A missing subject, a loose ball, or a
   * held prop of another shape answers false.
   *
   * @param context The occurrence's prop and custody readers.
   * @param ball The ball's prop subject.
   * @returns Whether the performer holds that ball at the action's start.
   */
  export function holdsBall(
    context: IAutoMovieMotionHumanActionContext,
    ball: string,
  ): boolean {
    return holdsCourtBall(context, ball);
  }

  /**
   * Target the front rim arc with a hand during a dunk.
   *
   * The opening's +Z points toward the court. A lone palm meets the front
   * edge. Paired palms meet the edges 45 degrees either side, as on the
   * stock hoop. The performer's left faces the hoop's negative X. The frame
   * follows `rimOpening` at the second the reach samples it.
   *
   * @param hoop The hoop's subject with a `rimOpening` site.
   * @param radius The radius in metres of the circle the hand targets.
   * @param side The hand to place.
   * @param hands The number of hands meeting the rim.
   * @returns The live hand goal for the selected place on the ring.
   * @see https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf
   */
  export function rimHand(
    hoop: string,
    radius: number,
    side: AutoMovieHumanSide,
    hands: 1 | 2,
  ): IAutoMovieMotionHumanEffectorGoal {
    return courtRimHand(hoop, radius, side, hands);
  }

  /**
   * Raise both palms from a crouch to contest a shot on the entry footing.
   *
   * Use it for the planted finish of a closeout. WABC Level 2 §1.1.1 calls for
   * raising both hands at arrival. The palms rise from `ready` to `stroke`,
   * stay high through `strokeEnd` until `relax`, and return to their entry
   * placement at `end`. With neutral manner the instants are 0.34, 0.89,
   * 1.11 and 1.35 s on the action clock, and the action ends at 1.69 s.
   * Manner scales the moving phases and the held finish.
   *
   * The palm goals follow the displayed shoulders at their keys, with palms
   * facing chest-forward and fingers pointing chest-up. Each goal is 0.10 arm
   * lengths out. At `ready` the palms are 0.34 arm lengths above the shoulders
   * and 0.175 forward, with the elbows hanging below the palms. The held finish
   * is 0.73 above and 0.21 forward. These proportions and the clock are
   * provisional staging values. With `at`, the head looks toward that world
   * point.
   * `stand`, `walk` and `ballSport` can cut in from `relax`. A staged catch
   * can cut in from `stroke`.
   *
   * @param context The entering defender, optional aim point and manner.
   * @returns The contest's prepared motion, decisive at `stroke`.
   * Returned findings explain inadmissible manner or why an
   *   arm cannot fit the palm targets with the entry footing.
   * @see https://assets.fiba.basketball/image/upload/documents-corporate-wabc-coaching-manual-level-2-eng.pdf#page=89
   * @mechanics delegated
   */
  export function highHandContest(
    context: IAutoMovieMotionHumanActionContext<
      Pick<IAutoMovieMotionHumanBallSport.IParams, "at" | "manner">
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHighHandContest(context);
  }

  /** A two-foot basketball jump shot with apex release and follow-through. */
  export interface IJumpShot {
    /** The held, portable, drag-free sphere with a `grip` site at its centre. */
    prop: string;

    /** Where the ball's centre is aimed (for example rim centre), world metres. */
    at: IAutoMovieVector3;

    /** Shooting hand; defaults to the lone holding hand or dominant hand. */
    hand?: AutoMovieHumanSide;

    /**
     * Vertical rise of the root above takeoff height, metres; 0.32 when absent.
     *
     * @exclusiveMinimum 0
     */
    apex?: number;

    /** Optional landing spot target for a drift or fadeaway; straight up when absent. */
    to?: IAutoMovieMotionFrameTarget;

    /**
     * Seconds of the two-foot crouch and push before takeoff; 0.36 when absent.
     *
     * @exclusiveMinimum 0
     */
    push?: number;

    /**
     * Knee flexion at the deepest of the crouch, degrees in [0, 130]; 55 when absent.
     *
     * @minimum 0
     * @maximum 130
     */
    depth?: number;

    /**
     * Positive flight seconds from release to `at`. When absent, launches at `elevation` degrees.
     *
     * @exclusiveMinimum 0
     */
    flightDuration?: number;

    /**
     * Release angle above horizontal in degrees when `flightDuration` is absent; 52 when absent.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 90
     */
    elevation?: number;

    /**
     * Seconds to absorb the two-foot landing after touchdown; 0.32 when absent.
     * Pass 0 to end airborne at `touchdown`.
     *
     * @minimum 0
     */
    recover?: number;

    /** Pace and hold scaling for non-ballistic spans. */
    manner?: IAutoMovieMotionManner;
  }

  /**
   * Jump off two feet, set the ball overhead, release near apex and land.
   *
   * Chain directly from a catch (`stageCatch`), {@link dribble} (`held`), or
   * {@link ready} rather than inserting a neutral `stand`; after `touchdown`
   * cut directly into {@link ready}, {@link boxOut}, {@link rebound}, or
   * locomotion so the shooter stays in active court posture.
   *
   * Composes a two-foot countermovement takeoff, ballistic flight, optional
   * cushioned landing, two-hand gather and shooting-hand flick follow-through,
   * target gaze and zero-scatter spherical launch at `release` (FIBA WABC Level 1
   * pp. 166–170; Tran and Silverberg 2008).
   *
   * Events: `gather`, `takeoff`, `release` (decisive), `follow`, `touchdown`,
   * and `stood` when `recover` is positive.
   *
   * @param context The standing shooter holding the basketball and shot parameters.
   * @returns The prepared jump shot with one ball launch at `release`, or findings
   *   on entry footing, custody, numeric bounds, reach or flight feasibility.
   * @mechanics delegated
   */
  export function jumpShot(
    context: IAutoMovieMotionHumanActionContext<IJumpShot>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCourtJumpShot(context);
  }

  /** A running one-foot or jump-stop two-foot basketball layup. */
  export interface ILayup {
    /** The held, portable, drag-free sphere with a `grip` site at its centre. */
    prop: string;

    /** Where the ball's centre is aimed (rim or backboard square), world metres. */
    at: IAutoMovieVector3;

    /** Finishing hand; defaults to the lone holding hand or dominant hand. */
    hand?: AutoMovieHumanSide;

    /**
     * Takeoff footing: `"left"` or `"right"` for a running one-foot layup, or
     * `"both"` for a two-foot jump-stop layup. Defaults to the sole planted foot
     * at entry, or `"both"` when both feet enter planted.
     */
    feet?: "both" | AutoMovieHumanSide;

    /**
     * Vertical rise of the root above takeoff height, metres; 0.30 when absent.
     *
     * @exclusiveMinimum 0
     */
    apex?: number;

    /** Optional landing spot; preserves running velocity (one-foot) or rises in place when absent. */
    to?: IAutoMovieMotionFrameTarget;

    /**
     * Seconds of the gather and push before takeoff; 0.24 (one-foot) or 0.34 (two-foot) when absent.
     *
     * @exclusiveMinimum 0
     */
    push?: number;

    /**
     * Knee flexion at the deepest of the push, degrees in [0, 130]; 48 (one-foot)
     * or 55 (two-foot) when absent.
     *
     * @minimum 0
     * @maximum 130
     */
    depth?: number;

    /**
     * Positive flight seconds from release to `at`; 0.35 when absent unless `elevation` is given.
     *
     * @exclusiveMinimum 0
     */
    flightDuration?: number;

    /**
     * Release angle above horizontal in degrees when `flightDuration` is absent.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 90
     */
    elevation?: number;

    /**
     * Seconds to absorb a landing after touchdown; 0.32 on two-foot takeoffs and
     * 0 (ends airborne at `touchdown`) on one-foot takeoffs when absent.
     *
     * @minimum 0
     */
    recover?: number;

    /** Pace and hold scaling for non-ballistic spans. */
    manner?: IAutoMovieMotionManner;
  }

  /**
   * Gather and leap off one running foot or a two-foot jump-stop for a high-hand layup.
   *
   * For a moving one-foot layup, cut `AutoMovieMotionHumanGait.walk` (for
   * example `pace: "fast"` on a level single-foot stance during descent, with
   * `feet: "left"`, `hand: "right"`, and `push: 0.16`–`0.18`) so the layup
   * directly continues the stride's horizontal velocity without forcing a
   * flat-footed stop. Reserve `feet: "both"` for an intentional two-foot
   * jump-stop finish. One-foot takeoffs hold the extended follow-through
   * through `touchdown` (`recover: 0`) so the arm stays high toward the rim
   * through the airborne arc.
   *
   * Directly continues a running approach's linear velocity on a single planted
   * takeoff foot without forcing a stationary stop, raises the finishing arm high
   * toward the rim/backboard while the off-hand protects, and launches the held
   * basketball at `release` (FIBA WABC Level 1 pp. 201–202).
   *
   * Events: `gather`, `takeoff`, `release` (decisive), `follow`, `touchdown`,
   * and `stood` when `recover` is positive.
   *
   * @param context The entering driver holding the basketball and layup parameters.
   * @returns The prepared layup with one ball launch at `release`, or findings
   *   on entry footing, custody, numeric bounds, reach or flight feasibility.
   * @mechanics delegated
   */
  export function layup(
    context: IAutoMovieMotionHumanActionContext<ILayup>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCourtLayup(context);
  }

  /** A two-foot basketball rebound jump with overhead grab and chin secure. */
  export interface IRebound {
    /** World-space point the rebounder tracks and jumps toward, metres. */
    at: IAutoMovieVector3;

    /**
     * Vertical rise of the root above takeoff height, metres; 0.34 when absent.
     *
     * @exclusiveMinimum 0
     */
    apex?: number;

    /** Optional landing spot target; straight up when absent. */
    to?: IAutoMovieMotionFrameTarget;

    /**
     * Seconds of the two-foot crouch and push before takeoff; 0.34 when absent.
     *
     * @exclusiveMinimum 0
     */
    push?: number;

    /**
     * Knee flexion at the deepest of the crouch, degrees in [0, 130]; 58 when absent.
     *
     * @minimum 0
     * @maximum 130
     */
    depth?: number;

    /**
     * Seconds to absorb the two-foot landing while chinning the ball; 0.34 when absent.
     * Pass 0 to end airborne at `touchdown`.
     *
     * @minimum 0
     */
    recover?: number;

    /**
     * Ball radius used to space both palms during grab and secure, metres; 0.12 when absent.
     *
     * @exclusiveMinimum 0
     */
    radius?: number;

    /**
     * `"reach"` (default) drives the high two-hand grab and chin secure; `"yield"`
     * yields both arms and hands for an overlaid `stageCatch` to capture a live ball in air.
     */
    arms?: "reach" | "yield";

    /** Pace and hold scaling for non-ballistic spans. */
    manner?: IAutoMovieMotionManner;
  }

  /**
   * Jump off two feet to grab a rebound high overhead and chin-secure it on landing.
   *
   * Chain directly from a deep {@link boxOut} (`relax: 0` or cut from `ready`)
   * or {@link ready} without returning upright between beats; the rebounder
   * holds the chin-secure pose through `end` and cuts smoothly into `walk`,
   * `run`, `chestPass`, or {@link ready} from `touchdown`.
   *
   * Composes a two-foot takeoff, ballistic arc, cushioned landing, target gaze,
   * and bilateral overhead grab into a chest-level chin-the-ball secure (FIBA WABC
   * Level 1 pp. 235–238). Use `arms: "yield"` with `AutoMovieMotionHumanChain.over`
   * and `stageCatch` to capture a live launched basketball at the apex.
   *
   * Events: `gather`, `takeoff`, `grab` (decisive), `touchdown`, `secure`, and `stood`.
   *
   * @param context The standing rebounder and rebound parameters.
   * @returns The prepared rebound jump, or findings on footing, numeric bounds or reach.
   * @mechanics delegated
   */
  export function rebound(
    context: IAutoMovieMotionHumanActionContext<IRebound>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCourtRebound(context);
  }

  /** A planted low-post box-out seal stance with wide bar arms. */
  export interface IBoxOut {
    /**
     * Seconds to hold the low box-out seal before rising; positive.
     *
     * @exclusiveMinimum 0
     */
    hold: number;

    /** Optional world-space point (for example rim or ball) watched while sealing. */
    at?: IAutoMovieVector3;

    /** Optional opponent subject id validated as a distinct placed performer. */
    opponent?: string;

    /**
     * Crouch depth as a share of stature in (0, 0.2]; 0.095 when absent.
     *
     * @exclusiveMinimum 0
     * @maximum 0.2
     */
    depth?: number;

    /**
     * Forward trunk pitch in degrees in [0, 35]; 14 when absent.
     *
     * @minimum 0
     * @maximum 35
     */
    pitch?: number;

    /**
     * Seconds to rise back to upright after `relax`; 0.34 when absent.
     * Pass 0 to hold the low wide seal through `end` without returning to an
     * upright attention pose when chaining into `rebound`, `walk`, `run`, or
     * {@link ready}.
     *
     * @minimum 0
     */
    relax?: number;

    /** Pace and hold scaling for moving and held spans. */
    manner?: IAutoMovieMotionManner;
  }

  /**
   * Sink into a wide, low planted box-out seal with raised bar arms and rim gaze.
   *
   * For active play use a deep athletic seal (`depth >= 0.12`, `pitch >= 18`)
   * with `relax: 0` (or cut from `ready`) so the player chains straight into
   * {@link rebound}, {@link ready}, {@link guard}, or locomotion without
   * snapping upright into an attention pose. For a general off-ball athletic
   * court stance without wide bar arms, use {@link ready}.
   *
   * Keeps both feet planted while lowering the hips, pitching the trunk forward,
   * and raising both forearms wide outside the torso to hold rebounding position
   * legally before rising or cutting into `rebound` (FIBA WABC Level 1 pp. 235–237).
   *
   * Events: `ready` (decisive) and `relax`.
   *
   * @param context The standing player and box-out parameters.
   * @returns The prepared box-out seal, or findings on footing, opponent binding,
   *   numeric bounds or arm reach.
   * @mechanics delegated
   */
  export function boxOut(
    context: IAutoMovieMotionHumanActionContext<IBoxOut>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCourtBoxOut(context);
  }

  /** A planted athletic court ready stance with crouched knees and active hands. */
  export interface IReady {
    /**
     * Seconds to hold the athletic ready stance; positive.
     *
     * @exclusiveMinimum 0
     */
    hold: number;

    /** Optional world-space point (for example ball or rim) watched while ready. */
    at?: IAutoMovieVector3;

    /**
     * Optional opponent subject id watched live when `at` is absent, or
     * validated as a distinct placed performer alongside `at`.
     */
    opponent?: string;

    /**
     * Crouch depth as a share of stature in (0, 0.2]; 0.1 when absent.
     *
     * @exclusiveMinimum 0
     * @maximum 0.2
     */
    depth?: number;

    /**
     * Forward trunk pitch in degrees in [0, 35]; 16 when absent.
     *
     * @minimum 0
     * @maximum 35
     */
    pitch?: number;

    /**
     * Seconds to settle from entry into the ready stance; 0.28 when absent.
     *
     * @exclusiveMinimum 0
     */
    set?: number;

    /**
     * Seconds to return upright after `relax`; 0 when absent so the athlete
     * stays in the crouched ready posture at `end` for continuous chaining or
     * holding without snapping back to an upright attention pose.
     *
     * @minimum 0
     */
    relax?: number;

    /** Pace and hold scaling for moving and held spans. */
    manner?: IAutoMovieMotionManner;
  }

  /**
   * Hold an active athletic court ready stance with crouched knees, forward
   * trunk pitch, bent elbows and raised ready hands.
   *
   * Use this for off-ball court athletes (basketball, volleyball, tennis)
   * waiting for a pass, reading a drive, or bridging between live plays instead
   * of bare `AutoMovieMotionHumanEveryday.stand`. By default (`relax: 0`) the
   * athlete stays in the last crouched ready posture through `end` so holding
   * after the action or chaining into `walk`, `run`, `guard`, `boxOut`,
   * `rebound`, `stageCatch`, or `jumpShot` never dips into an upright attention
   * pose. When neither `at` nor `opponent` is passed, `ready` yields `head` so
   * `AutoMovieMotionHumanEveryday.look` can layer over it via
   * `AutoMovieMotionHumanChain.over`.
   *
   * Events: `ready` (decisive) and `relax`.
   *
   * @param context The standing athlete and ready-stance parameters.
   * @returns The prepared athletic ready stance, or findings on footing,
   *   opponent binding, numeric bounds or arm reach.
   * @mechanics delegated
   */
  export function ready(
    context: IAutoMovieMotionHumanActionContext<IReady>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCourtReady(context);
  }
}
