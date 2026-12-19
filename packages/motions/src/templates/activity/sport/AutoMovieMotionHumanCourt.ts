import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanCourtGuard,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionManner,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { aerialCourse } from "../../../internal/aerial/aerialCourse";
import { BASKETBALL_BOXOUT_CUTS } from "../../../internal/court-basketball/BASKETBALL_BOXOUT_CUTS";
import { BASKETBALL_BOXOUT_KEYS } from "../../../internal/court-basketball/BASKETBALL_BOXOUT_KEYS";
import { BASKETBALL_CHEST_PASS_KEYS } from "../../../internal/court-basketball/BASKETBALL_CHEST_PASS_KEYS";
import { BASKETBALL_JUMP_SHOT_KEYS } from "../../../internal/court-basketball/BASKETBALL_JUMP_SHOT_KEYS";
import { BASKETBALL_LAYUP_KEYS } from "../../../internal/court-basketball/BASKETBALL_LAYUP_KEYS";
import { BASKETBALL_READY_INTERRUPTS } from "../../../internal/court-basketball/BASKETBALL_READY_INTERRUPTS";
import { BASKETBALL_READY_KEYS } from "../../../internal/court-basketball/BASKETBALL_READY_KEYS";
import { ballHand } from "../../../internal/court-basketball/ballHand";
import { openHand } from "../../../internal/court-basketball/openHand";
import { holdCourtStance } from "../../../internal/court-basketball/holdCourtStance";
import { playCourtGuard } from "../../../internal/court-basketball/playCourtGuard";
import { playCourtRebound } from "../../../internal/court-basketball/playCourtRebound";
import { playCourtRelease } from "../../../internal/court-basketball/playCourtRelease";
import { declareCourtShot } from "../../../internal/court-basketball/declareCourtShot";
import { playCourtShot } from "../../../internal/court-basketball/playCourtShot";
import { playDribble } from "../../../internal/court-basketball/playDribble";
import { playHighHandContest } from "../../../internal/court-basketball/playHighHandContest";
import { playStageCatch } from "../../../internal/court-basketball/playStageCatch";
import { performLayered } from "../../../internal/layered-action/performLayered";
import { floorPoint } from "../../../internal/locomotion/floorPoint";
import { holdsEntryProp } from "../../../internal/motion-compiler/composition/holdsEntryProp";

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
   * @param context The defender, attacker, defended point, spacing and duration.
   * @returns The guarding walk.
   * @mechanics delegated
   */
  export function guard(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCourtGuard>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playCourtGuard(context);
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
   * release it at `stroke`, 0.76 arm lengths ahead of the shoulders. The palms
   * face each other through the push, and a free hand joins without taking the
   * ball. They turn in the follow-through to `strokeEnd`, stay out through
   * `relax` and return by `end`. At a neutral manner `ready` is at 0.37 s,
   * `stroke` at 0.61 s, `strokeEnd` at 0.83 s, `relax` at 1.68 s and the end at
   * 2.02 s. The flight's target and seconds do not follow the pace.
   *
   * @param context The standing performer, the ball in one or both hands and
   *   the aim.
   * @returns The pass, `stroke` decisive.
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
    const { prop, at, flightDuration, manner }: IChestPass = context.params;
    const target: IAutoMovieMotionFrameTarget = floorPoint(at);
    return playCourtRelease(context, {
      ball: prop,
      hands: "both",
      prepare: 0.37,
      attack: 0.24,
      depth: 0.025,
      lean: 6,
      goal: (side, key, held) =>
        held && key !== "strokeEnd"
          ? ballHand(side, prop, BASKETBALL_CHEST_PASS_KEYS[side][key])
          : openHand(side, BASKETBALL_CHEST_PASS_KEYS[side][key], prop),
      elbow: { type: "preset", preset: "akimbo" },
      watch: target,
      aim: {
        type: "target",
        target,
        duration: flightDuration ?? 0.42,
        tolerance: 0,
      },
      manner,
    });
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
   * beside the hip, which a walk or a run beneath carries along. It rides the
   * ball down `stroke` metres over `contact` seconds and lets it go. The floor
   * bounces the ball back into the hand at `palm` `period` seconds after the
   * push began, and it pushes again. The first push follows a gather of one
   * bounce's time (`period - contact`), and the hand holds the last rebound for
   * `contact` seconds before the act ends. The manner does not change the
   * authored seconds. The ball must declare its restitution.
   *
   * No source gives a dribble's cadence, the hand's time on the ball, its
   * place beside the hip or the push's travel, so all four are the author's.
   * Skill and seed change nothing; vary the parameters between dribbles.
   *
   * Events: `push1`, `release1`, then `push` and `release` of each later
   * bounce, then `held`.
   *
   * @param context The ball, hand, count, period, contact, palm place and
   *   stroke.
   * @returns The dribble, `release1` decisive.
   * @mechanics delegated
   */
  export function dribble(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IDribble>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playDribble(context);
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
   * The hand takes the ball at `contact`, and `secured` marks where the give
   * has absorbed the incoming motion. At a neutral tempo the action lasts
   * 1.15 s after the contact. Stand, walk and a new throw or pass can cut in
   * from `secured`.
   *
   * Play it with a `catching` reservation for the ball and the selected hands
   * while the performance lays out the incoming flight.
   *
   * @param context The receiver, launch anchor, ball, hand and flight time.
   * @returns The reception, `contact` decisive.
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
    return playStageCatch(context);
  }

  /**
   * Test whether the performer holds a ball at entry.
   *
   * @param context The performer's occurrence.
   * @param ball The ball's prop subject.
   * @returns Whether the performer holds that ball at the action's start.
   */
  export function holdsBall(
    context: IAutoMovieMotionHumanActionContext,
    ball: string,
  ): boolean {
    return holdsEntryProp(context.entry.holds, ball);
  }

  /**
   * Target the front rim arc with a hand during a dunk.
   *
   * The opening's +Z points toward the court. A lone palm meets the front
   * edge. Paired palms meet the edges 45 degrees either side, as on the
   * stock hoop. The performer's left faces the hoop's negative X. The goal
   * follows a moving rim.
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
    return {
      effector: { type: "hand", side },
      target: {
        type: "ring",
        of: { type: "site", entity: hoop, site: "rimOpening" },
        radius,
        share: hands === 1 ? 0.25 : side === "left" ? 0.375 : 0.125,
      },
      track: "live",
    };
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
   * The palms face forward with the fingers up, 0.10 arm lengths out from the
   * shoulders. At `ready` they are 0.34 arm lengths above the shoulders and
   * 0.175 ahead, with the elbows below them. The held finish is 0.73 above and
   * 0.21 ahead. These proportions and the seconds are provisional. With `at`,
   * the head looks toward that world point. Any action can cut in from `relax`
   * and a staged catch from `stroke`.
   *
   * @param context The entering defender, optional aim point and manner.
   * @returns The contest, `stroke` decisive.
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
    return playHighHandContest(context);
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
   * The shooter dips and gathers the ball in both hands, looks at the target,
   * flicks it off the shooting hand in the air and keeps the arm up (FIBA WABC
   * Level 1 pp. 166–170; Tran and Silverberg 2008). The ball passes exactly
   * through `at`.
   *
   * Events: `gather`, `takeoff`, `release`, `follow`, `touchdown`, and `stood`
   * when `recover` is positive.
   *
   * @param context The standing shooter holding the basketball and shot parameters.
   * @returns The jump shot, `release` decisive.
   * @mechanics delegated
   */
  export function jumpShot(
    context: IAutoMovieMotionHumanActionContext<IJumpShot>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IJumpShot = context.params;
    return playCourtShot(context, {
      ball: p.prop,
      at: p.at,
      hand: p.hand,
      aim:
        p.flightDuration === undefined
          ? { type: "angle", elevation: p.elevation ?? 52 }
          : { type: "target", duration: p.flightDuration },
      jump: {
        launch: aerialCourse({
          apex: p.apex ?? 0.32,
          ...(p.to === undefined ? {} : { to: p.to }),
        }),
        feet: "both",
        depth: p.depth ?? 55,
      },
      push: p.push ?? 0.36,
      ground: [0.45, 0.55],
      air: [0.45, 0.27, 0.28],
      recover: p.recover ?? 0.32,
      keys: BASKETBALL_JUMP_SHOT_KEYS,
      family: "jumpShot",
      manner: p.manner,
    });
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
   * Events: `gather`, `takeoff`, `release`, `follow`, `touchdown`, and `stood`
   * when `recover` is positive.
   *
   * @param context The entering driver holding the basketball and layup parameters.
   * @returns The layup, `release` decisive.
   * @mechanics delegated
   */
  export function layup(
    context: IAutoMovieMotionHumanActionContext<ILayup>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: ILayup = context.params;
    const apex: number = p.apex ?? 0.3;
    /** Declare the layup off the feet named, and off the sole bearing foot when `feet` is a rule. */
    function shot(
      feet: "both" | AutoMovieHumanSide | IAutoMovieMotionHumanSideRule,
    ): ReturnType<typeof declareCourtShot> {
      const running: boolean = feet !== "both";
      return declareCourtShot({
        ball: p.prop,
        at: p.at,
        hand: p.hand,
        aim:
          p.flightDuration === undefined && p.elevation !== undefined
            ? { type: "angle", elevation: p.elevation }
            : { type: "target", duration: p.flightDuration ?? 0.35 },
        jump: {
          launch:
            running && p.to === undefined
              ? { type: "course", apex, start: "support", travel: "entered" }
              : aerialCourse({
                  apex,
                  ...(p.to === undefined ? {} : { to: p.to }),
                }),
          feet,
          depth: p.depth ?? (running ? 48 : 55),
        },
        push: p.push ?? (running ? 0.24 : 0.34),
        ground: [0.4, 0.6],
        air: [0.48, 0.24, 0.28],
        recover: p.recover ?? (running ? 0 : 0.32),
        keys: {
          shoot: BASKETBALL_LAYUP_KEYS.finish,
          guide: BASKETBALL_LAYUP_KEYS.guard,
        },
        family: "jump",
        manner: p.manner,
      });
    }
    if (p.feet !== undefined)
      return performLayered(context, shot(p.feet));
    return performLayered(context, {
      ...shot("both"),
      instead: {
        when: { type: "oneFooted" },
        play: shot({
          type: "lifted",
          other: true,
          otherwise: { type: "dominant", limb: "foot" },
        }),
      },
    });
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
   * Both hands grab overhead while the eyes follow the ball, and bring it under
   * the chin (FIBA WABC Level 1 pp. 235–238). Use `arms: "yield"` with
   * `AutoMovieMotionHumanChain.over` and `stageCatch` to capture a live launched
   * basketball at the apex.
   *
   * Events: `gather`, `takeoff`, `grab`, `touchdown`, `secure`, and `stood`.
   *
   * @param context The standing rebounder and rebound parameters.
   * @returns The rebound jump, `grab` decisive.
   * @mechanics delegated
   */
  export function rebound(
    context: IAutoMovieMotionHumanActionContext<IRebound>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playCourtRebound(context);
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
   * Events: `ready` and `relax`.
   *
   * @param context The standing player and box-out parameters.
   * @returns The box-out seal, `ready` decisive.
   * @mechanics delegated
   */
  export function boxOut(
    context: IAutoMovieMotionHumanActionContext<IBoxOut>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { hold, at, depth, pitch, relax, manner }: IBoxOut = context.params;
    return holdCourtStance(context, {
      set: 0.32,
      hold,
      relax: relax ?? 0.34,
      depth: depth ?? 0.095,
      pitch: pitch ?? 14,
      hands: BASKETBALL_BOXOUT_KEYS,
      ...(at === undefined
        ? {}
        : { watch: { target: floorPoint(at), track: "frozen" } }),
      family: "boxOut",
      interrupts: BASKETBALL_BOXOUT_CUTS,
      manner,
    });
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

    /** The opponent watched as they move, when `at` is absent. */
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
   * Events: `ready` and `relax`.
   *
   * @param context The standing athlete and ready-stance parameters.
   * @returns The ready stance, `ready` decisive.
   * @mechanics delegated
   */
  export function ready(
    context: IAutoMovieMotionHumanActionContext<IReady>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IReady = context.params;
    return holdCourtStance(context, {
      set: p.set ?? 0.28,
      hold: p.hold,
      relax: p.relax ?? 0,
      depth: p.depth ?? 0.1,
      pitch: p.pitch ?? 16,
      hands: BASKETBALL_READY_KEYS,
      ...(p.at !== undefined
        ? { watch: { target: floorPoint(p.at), track: "frozen" } }
        : p.opponent !== undefined
          ? {
              watch: {
                target: { type: "site", entity: p.opponent, site: "sternum" },
                track: "live",
              },
            }
          : {}),
      family: "ready",
      interrupts: BASKETBALL_READY_INTERRUPTS,
      manner: p.manner,
    });
  }
}
