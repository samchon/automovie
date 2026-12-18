import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlinch,
  IAutoMovieMotionHumanGive,
  IAutoMovieMotionHumanKnockdown,
  IAutoMovieMotionHumanLexiconStageFightParams,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartAnswerForce,
  IAutoMovieMotionHumanPartLookTilt,
  IAutoMovieMotionHumanPerturb,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStagger,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PUSH_INTERRUPTS } from "../../../internal/human-reaction/balance/PUSH_INTERRUPTS";
import type { KnockdownPhase } from "../../../internal/human-reaction/balance/knockdown/KnockdownPhase";
import { ROLLED } from "../../../internal/human-reaction/balance/knockdown/ROLLED";
import { SEATED } from "../../../internal/human-reaction/balance/knockdown/SEATED";
import type { StaggerPhase } from "../../../internal/human-reaction/balance/stagger/StaggerPhase";
import type { ContactResponsePhase } from "../../../internal/human-reaction/contact-response/ContactResponsePhase";
import { DUCK as FLINCH_DUCK } from "../../../internal/human-reaction/contact-response/flinch/DUCK";
import { LEAN as FLINCH_LEAN } from "../../../internal/human-reaction/contact-response/flinch/LEAN";
import { RETURN as FLINCH_RETURN } from "../../../internal/human-reaction/contact-response/flinch/RETURN";
import { RISE as FLINCH_RISE } from "../../../internal/human-reaction/contact-response/flinch/RISE";
import { SHIFT as FLINCH_SHIFT } from "../../../internal/human-reaction/contact-response/flinch/SHIFT";
import { declareFlinchCover } from "../../../internal/human-reaction/contact-response/flinch/declareFlinchCover";
import { HOLD as GIVE_HOLD } from "../../../internal/human-reaction/contact-response/give/HOLD";
import { LEAN as GIVE_LEAN } from "../../../internal/human-reaction/contact-response/give/LEAN";
import { RETURN as GIVE_RETURN } from "../../../internal/human-reaction/contact-response/give/RETURN";
import { RISE as GIVE_RISE } from "../../../internal/human-reaction/contact-response/give/RISE";
import { SHIFT as GIVE_SHIFT } from "../../../internal/human-reaction/contact-response/give/SHIFT";
import { TILT as GIVE_TILT } from "../../../internal/human-reaction/contact-response/give/TILT";
import { TURN as GIVE_TURN } from "../../../internal/human-reaction/contact-response/give/TURN";
import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanForce } from "../../../primitives/human/authoring/balance/AutoMovieMotionHumanForce";
import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanFrame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanCut } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanStrike } from "../../activity/striking/AutoMovieMotionHumanStrike";
import { AutoMovieMotionHumanEveryday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanFloor } from "../../locomotion/floor/AutoMovieMotionHumanFloor";

/**
 * Reactions of a body that is struck, pushed, grabbed or threatened.
 *
 * - `flinch` and `startle` shrink from a threat, `give` yields at a contact.
 * - `stagger`, `perturb` and `balanceRecovery` answer a push on the feet, and
 *   `slipOnIce` a lost foothold.
 * - `knockdown` takes the body to the floor.
 * - `duck`, `dodge` and `diveForCover` get out of the way.
 *
 * Reactions on the feet keep the arms and the grips the performer entered with.
 * Sync a reaction's start to the contact it answers. To counter without waiting
 * for the recovery, cut from its decisive event.
 */
export namespace AutoMovieMotionHumanReaction {
  /** A startle's inputs: the threat; the startle is always at full size. */
  export type IStartle = Omit<IAutoMovieMotionHumanFlinch.IParams, "intensity">;

  /** A standing performer reacting to an authored loss of balance. */
  export interface IBalanceRecovery {
    /** The disturbance in world newton-seconds. */
    impulse: IAutoMovieVector3;

    /** Seconds on the entry footing before the disturbance. */
    wait: number;

    /** Seconds after the disturbance for any capture steps and the hold. */
    recover: number;
  }

  /** One released heel followed by a supported recovery on level ground. */
  export interface IIceSlip {
    /** The heel that slides forward. The other foot keeps its ground plant. */
    side: AutoMovieHumanSide;
    /** Heel travel along the entered heading, in metres. */
    travel: number;
    /** Seconds from loss of traction to the heel's new plant. */
    slip: number;
    /** Seconds to return upright over the two new plants. */
    recover: number;
    /**
     * Peak backward lean, in positive degrees.
     *
     * @exclusiveMinimum 0
     */
    lean: number;
  }

  /**
   * Lose traction at one heel on level ground and recover over both feet.
   *
   * The heel bears while it slides forward and the trunk leans back until the
   * heel is planted again. The other foot stays planted.
   *
   * Events: `slipped` (decisive), `caught` and `recovered`.
   *
   * @param context The entered standing performer and the slip's staging.
   * @returns The prepared slip, or findings for the entry, the travel or the
   *   leg's reach.
   * @mechanics delegated
   */
  export function slipOnIce(
    context: IAutoMovieMotionHumanActionContext<IIceSlip>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { side, travel, slip, recover, lean }: IIceSlip = context.params;
    slipOnIceMotion ??= AutoMovieMotionCompiler.human<
      "slipped" | "caught",
      "recovered"
    >({
      type: "human",
      timing: { type: "input" },
      base: { type: "enteredStanding", props: {} },
      parts: [
        { type: "input", operation: "trunkLean", index: 0 },
        { type: "input", operation: "footSlide", index: 1 },
      ],
      policy: { decisive: "slipped" },
    });
    return slipOnIceMotion(context, {
      timing: {
        phases: [
          { name: "slipped", length: slip, fixed: true },
          { name: "caught", length: recover, fixed: true },
        ],
        names: { end: "recovered" },
      },
      operands: [
        {
          type: "trunkLean",
          props: {
            start: "slipped",
            end: "recovered",
            rise: { start: "slipped", end: "caught" },
            fall: { start: "caught", end: "recovered" },
            toward: { type: "heading", azimuth: 180 },
            angle: lean,
            share: "spine",
          },
        },
        {
          type: "footSlide",
          props: {
            side,
            start: "slipped",
            end: "caught",
            along: { x: 0, y: 0, z: travel },
            part: "heel",
          },
        },
      ],
    });
  }

  /**
   * Regain balance on the feet after a bump or a sudden movement underfoot.
   *
   * The body sways over its footing or steps, as the impulse needs. The authored
   * seconds stay as given.
   *
   * Events: `disturbed` (decisive) and each recovery step's landing.
   *
   * @param context The performer, the impulse and the two staging intervals.
   * @returns The prepared response, or findings for the entry or the impulse.
   * @mechanics delegated
   */
  export function balanceRecovery(
    context: IAutoMovieMotionHumanActionContext<IBalanceRecovery>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { impulse, wait, recover }: IBalanceRecovery = context.params;
    balanceRecoveryMotion ??= AutoMovieMotionCompiler.human<
      "wait" | "disturbed"
    >({
      type: "human",
      timing: { type: "input" },
      base: { type: "enteredStanding", props: {} },
      parts: [{ type: "input", operation: "answerForce", index: 0 }],
      policy: {
        decisive: "disturbed",
        interrupts: AutoMovieMotionHumanCut.table({
          rows: [
            {
              target: "any",
              window: { start: "disturbed", end: 1 },
              blend: "smooth",
              keep: ["grip"],
            },
          ],
        }),
      },
    });
    return balanceRecoveryMotion(context, {
      timing: {
        phases: [
          { name: "wait", length: wait, fixed: true, event: false },
          { name: "disturbed", length: recover, fixed: true },
        ],
      },
      operands: [
        AutoMovieMotionHumanStep.capture<"disturbed" | "end">({
          impulse,
          time: "disturbed",
          end: "end",
        }),
      ],
    });
  }

  /**
   * Flinch from a threat and come back.
   *
   * The trunk leans and the hips shift away from the `target` (straight back
   * when absent), the neck ducks, and each free hand closes into a fist before
   * the face. A hand that holds a prop keeps its grip. The rise takes the
   * startle's 0.2 s (Brown et al. 1991), which no manner stretches.
   *
   * Events: `strokeStart`, `stroke` at the peak (decisive) and `relax`.
   *
   * @param context The occurrence, with the threat, the `intensity` (the
   *   manner's, or 1, when absent) and the manner.
   * @returns The prepared flinch.
   * @mechanics delegated
   */
  export function flinch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFlinch.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { target, manner }: IAutoMovieMotionHumanFlinch.IParams =
      context.params;
    const intensity: number = context.params.intensity ?? manner?.intensity ?? 1;
    const window: {
      start: "start";
      end: "end";
      rise: { start: "start"; end: ContactResponsePhase };
      fall: { start: ContactResponsePhase; end: "end" };
    } = {
      start: "start",
      end: "end",
      rise: { start: "start", end: "stroke" },
      fall: { start: "relax", end: "end" },
    };
    flinchMotion ??= AutoMovieMotionCompiler.human<ContactResponsePhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "trunkLean", index: 0 },
        { type: "input", operation: "add", index: 1 },
        { type: "inputs", index: 0 },
      ],
      policy: {
        decisive: "stroke",
        interrupts: AutoMovieMotionHumanCut.table({
          rows: [
            { target: "guard", window: "fromStroke", blend: "smooth" },
            { target: "defend", window: "fromStroke", blend: "quick" },
            {
              target: "any",
              window: "fromStroke",
              blend: "smooth",
              keep: ["grip"],
            },
            { target: "stagger", window: "anytime", blend: "reflex" },
            { target: "knockdown", window: "anytime", blend: "reflex" },
            { target: "borne", window: "anytime", blend: "reflex" },
          ],
        }),
        accepts: AutoMovieMotionHumanCut.table({
          rows: [{ target: "any", window: "anytime", blend: "reflex" }],
        }),
      },
    });
    return flinchMotion(context, {
      timing: {
        manner,
        phases: [
          {
            name: "strokeStart",
            length: { type: "range", range: FLINCH_RISE },
            fixed: true,
          },
          { name: "stroke", length: 0 },
          { name: "relax", length: { type: "range", range: FLINCH_RETURN } },
        ],
      },
      operands: [
        {
          type: "trunkLean",
          props: {
            ...window,
            toward:
              target === undefined
                ? { type: "heading", azimuth: 180 }
                : {
                    type: "target",
                    target: AutoMovieMotionHumanFrame.of({ target }),
                    away: true,
                  },
            angle: { type: "range", range: FLINCH_LEAN, share: intensity },
            share: "hips",
            shift: { shares: { stature: intensity }, factor: FLINCH_SHIFT },
          },
        },
        {
          type: "add",
          props: {
            ...window,
            angles: {
              neck: [
                {
                  type: "jointRange",
                  share: { type: "range", range: FLINCH_DUCK, share: intensity },
                },
                0,
                0,
              ],
            },
          },
        },
      ],
      groups: [[declareFlinchCover("left"), declareFlinchCover("right")]],
    });
  }

  /**
   * Go down backward as the legs give way: onto the seat, then the back.
   *
   * The body buckles rather than dives (the stepping failures of Maki and
   * McIlroy 1997). The way down keeps its physical time at every manner. The
   * body then lies for `hold` seconds, 1 when absent.
   *
   * Events: `seated` (also `stroke`, decisive) and `down` (also `relax`).
   *
   * @param context The occurrence, with the `hold` and the manner.
   * @returns The prepared fall, or findings for the floor it lands on.
   * @mechanics delegated
   */
  export function knockdown(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKnockdown.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { hold = 1, manner }: IAutoMovieMotionHumanKnockdown.IParams =
      context.params;
    knockdownMotion ??= AutoMovieMotionCompiler.human<
      KnockdownPhase,
      "stroke" | "relax"
    >({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "lieDown", index: 0 },
      parts: [],
      policy: {
        physical: true,
        decisive: "seated",
        interrupts: {},
        accepts: AutoMovieMotionHumanCut.table({
          rows: [{ target: "any", window: "anytime", blend: "reflex" }],
        }),
      },
    });
    return knockdownMotion(context, {
      timing: {
        manner,
        phases: [
          {
            name: "falling",
            length: { type: "range", range: SEATED },
            fixed: true,
            event: false,
          },
          {
            name: "seated",
            length: { type: "range", range: ROLLED },
            fixed: true,
          },
          { name: "down", length: hold, still: true },
        ],
        names: { seated: "stroke", down: "relax" },
      },
      operands: [
        {
          type: "lieDown",
          props: {
            start: "start",
            route: [
              { posture: "sit", time: "seated" },
              { posture: "supine", time: "down" },
            ],
          },
        },
      ],
    });
  }

  /**
   * Answer the forces on the body as it enters, or the acceleration of the
   * support it stands on.
   *
   * The body sways, steps or falls, as the forces decide or as `outcome` asks.
   * `resist`, `yield` and `thrown` answer a partner's grip.
   *
   * @param context The occurrence, with its forces, the outcome and the manner.
   * @returns The prepared answer. An outcome that the forces cannot produce
   *   reports the range that could.
   * @mechanics delegated
   */
  export function perturb(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPerturb.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const {
      outcome = "auto",
      partner,
      fulcrum,
      on,
      manner,
    }: IAutoMovieMotionHumanPerturb.IParams = context.params;
    const operation: IAutoMovieMotionHumanPartAnswerForce<
      "answer" | "start" | "end"
    > = {
      type: "answerForce",
      props: {
        start: "start",
        end: "end",
        outcome:
          outcome === "auto"
            ? undefined
            : outcome === "yield" || outcome === "thrown"
              ? "drawn"
              : outcome,
        over:
          outcome === "thrown" && partner !== undefined && fulcrum !== undefined
            ? { by: partner, fulcrum, on }
            : undefined,
      },
    };
    perturbMotion ??= AutoMovieMotionCompiler.human<"answer">({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "answerForce", index: 0 }],
      policy: {
        physical: true,
        interrupts: PUSH_INTERRUPTS,
        accepts: AutoMovieMotionHumanCut.table({
          rows: [{ target: "any", window: "anytime", blend: "reflex" }],
        }),
      },
    });
    return perturbMotion(context, {
      timing: {
        manner,
        phases: [
          {
            name: "answer",
            length: { type: "operation", operation },
            event: false,
          },
        ],
      },
      operands: [operation],
    });
  }

  /**
   * Catch a push with recovery steps.
   *
   * The body leaves its stance at `speed`, away from `target` (a place ahead
   * when absent), takes the fewest steps that catch it and comes upright. The
   * manner's tempo scales only the righting after the first landing.
   *
   * Events: `tipped` in the first swing, and `caught` (also `stroke` and
   * `relax`, decisive) at its landing.
   *
   * @param context The occurrence, with the push's source, its speed and the
   *   manner.
   * @returns The prepared recovery. A push no steps catch reports the fastest
   *   one they would.
   * @mechanics delegated
   */
  export function stagger(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { target, speed, manner }: IAutoMovieMotionHumanStagger.IParams =
      context.params;
    const operation: IAutoMovieMotionHumanPartAnswerForce<
      StaggerPhase | "start" | "end"
    > = AutoMovieMotionHumanForce.respond<StaggerPhase | "start" | "end">({
      start: "start",
      end: "end",
      outcome: "step",
      push: {
        speed,
        from:
          target === undefined
            ? undefined
            : AutoMovieMotionHumanFrame.of({ target }),
      },
    });
    staggerMotion ??= AutoMovieMotionCompiler.human<StaggerPhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "enteredStanding", props: {} },
      parts: [{ type: "input", operation: "answerForce", index: 0 }],
      policy: {
        physical: true,
        decisive: "caught",
        interrupts: PUSH_INTERRUPTS,
        accepts: AutoMovieMotionHumanCut.table({
          rows: [{ target: "any", window: "anytime", blend: "reflex" }],
        }),
      },
    });
    return staggerMotion(context, {
      timing: {
        manner,
        phases: [
          {
            name: "pushed",
            length: { type: "operation", operation, end: "tipped" },
            fixed: true,
            event: false,
          },
          {
            name: "tipped",
            length: {
              type: "operation",
              operation,
              start: "tipped",
              end: "caught",
            },
            fixed: true,
          },
          { name: "caught", length: 0 },
          { name: "stroke", length: 0 },
          {
            name: "relax",
            length: { type: "operation", operation, start: "caught" },
          },
        ],
      },
      operands: [operation],
    });
  }

  /**
   * Be shoved by the hand at `target` and step out of it.
   *
   * It is a `stagger` at 0.8 m/s (provisional, missing: a measured stage
   * shove's push speed).
   *
   * @param context The occurrence, with the shoving hand as `target`.
   * @returns The prepared recovery.
   * @mechanics delegated
   */
  export function shoved(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["shoved"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return stagger({
      ...context,
      params: { ...context.params, speed: 0.8 },
    });
  }

  /**
   * Give way at a contact with the feet kept, and come back.
   *
   * The head turns and tilts, or the trunk leans and shifts, away from the
   * contact (a slap, a push) or toward it (a pull). `intensity` scales the size
   * and not the time.
   *
   * Events: `strokeStart` (decisive), `stroke` at the peak and `relax`.
   *
   * @param context The occurrence, with the contact's source, the part, the way
   *   and the intensity.
   * @returns The prepared give.
   * @mechanics delegated
   */
  export function give(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGive.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const {
      part = "head",
      way = "away",
      intensity = 1,
    }: IAutoMovieMotionHumanGive.IParams = context.params;
    const away: boolean = way === "away";
    const target: IAutoMovieMotionFrameTarget | undefined =
      context.params.target === undefined
        ? undefined
        : AutoMovieMotionHumanFrame.of({ target: context.params.target });
    const window: {
      start: "start";
      end: "end";
      rise: { start: "start"; end: ContactResponsePhase };
      fall: { start: ContactResponsePhase; end: "end" };
    } = {
      start: "start",
      end: "end",
      rise: { start: "start", end: "stroke" },
      fall: { start: "relax", end: "end" },
    };
    const turn = (
      toward: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanPartLookTilt<ContactResponsePhase | "start" | "end"> => ({
      type: "lookTilt",
      props: {
        ...window,
        roll: { type: "range", range: GIVE_TILT, share: intensity },
        yaw: { type: "range", range: GIVE_TURN, share: intensity },
        toward,
      },
    });
    const operation: IAutoMovieMotionHumanOperand<
      ContactResponsePhase | "start" | "end"
    > =
      part === "trunk"
        ? {
            type: "trunkLean",
            props: {
              ...window,
              toward:
                target === undefined
                  ? { type: "heading", azimuth: away ? 180 : 0 }
                  : { type: "target", target, away },
              angle: { type: "range", range: GIVE_LEAN, share: intensity },
              share: "hips",
              shift: { shares: { stature: intensity }, factor: GIVE_SHIFT },
            },
          }
        : target === undefined
          ? turn("left")
          : {
              type: "sided",
              by: { type: "toward", target, ...(away ? { other: true } : {}) },
              left: turn("left"),
              right: turn("right"),
            };
    giveMotion ??= AutoMovieMotionCompiler.human<ContactResponsePhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "inputs", index: 0 }],
      policy: {
        decisive: "strokeStart",
        interrupts: AutoMovieMotionHumanCut.table({
          rows: [
            { target: "any", window: "fromStroke", blend: "smooth" },
            { target: "stagger", window: "anytime", blend: "reflex" },
            { target: "knockdown", window: "anytime", blend: "reflex" },
          ],
        }),
        accepts: AutoMovieMotionHumanCut.table({
          rows: [{ target: "any", window: "anytime", blend: "reflex" }],
        }),
      },
    });
    return giveMotion(context, {
      timing: {
        phases: [
          { name: "strokeStart", length: { type: "range", range: GIVE_RISE } },
          {
            name: "stroke",
            length: { type: "range", range: GIVE_HOLD },
            still: true,
          },
          { name: "relax", length: { type: "range", range: GIVE_RETURN } },
        ],
      },
      groups: [[operation]],
    });
  }

  /**
   * Sell a slap: `give` with the head, away from the striking hand.
   *
   * @param context The occurrence, with the striking hand as `target`.
   * @returns The prepared reaction.
   * @mechanics delegated
   */
  export function slapped(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["slapped"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return give({
      ...context,
      params: { ...context.params, part: "head", way: "away" },
    });
  }

  /**
   * Be grabbed: `give` with the trunk, toward the grabbing hand.
   *
   * @param context The occurrence, with the grabbing hand as `target`.
   * @returns The prepared reaction.
   * @mechanics delegated
   */
  export function grabbed(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["grabbed"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return give({
      ...context,
      params: { ...context.params, part: "trunk", way: "toward" },
    });
  }

  /**
   * Lean out of a threat's line with the feet kept: `give` with the trunk, away.
   *
   * @param context The occurrence, with the threat as `target`.
   * @returns The prepared lean.
   * @mechanics delegated
   */
  export function leanBack(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["leanBack"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return give({
      ...context,
      params: { ...context.params, part: "trunk", way: "away" },
    });
  }

  /**
   * Startle at a threat: `flinch` at the reflex's own size, which no manner
   * shrinks (Brown et al. 1991).
   *
   * @param context The occurrence, with the threat as `target`.
   * @returns The prepared startle.
   * @mechanics delegated
   */
  export function startle(
    context: IAutoMovieMotionHumanActionContext<IStartle>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return flinch({
      ...context,
      params: { ...context.params, intensity: 1 },
    });
  }

  /**
   * Duck under a threat: a partial crouch held 0.3 s (provisional).
   *
   * Events: the crouch's `descend`, `lowest` and `ascend`.
   *
   * @param context The occurrence, with the crouch's heels, balance and manner.
   * @returns The prepared duck.
   * @mechanics delegated
   */
  export function duck(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["duck"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanEveryday.crouch({
      ...context,
      params: { ...context.params, depth: "partial", hold: 0.3 },
    });
  }

  /**
   * Dive for cover onto the floor, face down, and stay three seconds
   * (provisional).
   *
   * Events: those of `AutoMovieMotionHumanFloor.lieDown` to `prone`.
   *
   * @param context The occurrence, with the lie-down's position and manner.
   * @returns The prepared dive.
   * @mechanics delegated
   */
  export function diveForCover(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["diveForCover"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanFloor.lieDown({
      ...context,
      params: { ...context.params, kind: "prone", hold: 3 },
    });
  }

  /**
   * Dodge out of a threat's line: one guard step to the right.
   *
   * Events: those of `AutoMovieMotionHumanStrike.step`.
   *
   * @param context The occurrence, with the step's length, turn and guard.
   * @returns The prepared step.
   * @mechanics delegated
   */
  export function dodge(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["dodge"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanStrike.step({
      ...context,
      params: { ...context.params, direction: "right", steps: 1 },
    });
  }
}

let slipOnIceMotion:
  | ReturnType<typeof AutoMovieMotionCompiler.human<"slipped" | "caught", "recovered">>
  | undefined;
let balanceRecoveryMotion:
  | ReturnType<typeof AutoMovieMotionCompiler.human<"wait" | "disturbed">>
  | undefined;
let flinchMotion:
  | ReturnType<typeof AutoMovieMotionCompiler.human<ContactResponsePhase>>
  | undefined;
let knockdownMotion:
  | ReturnType<typeof AutoMovieMotionCompiler.human<KnockdownPhase, "stroke" | "relax">>
  | undefined;
let perturbMotion:
  | ReturnType<typeof AutoMovieMotionCompiler.human<"answer">>
  | undefined;
let staggerMotion:
  | ReturnType<typeof AutoMovieMotionCompiler.human<StaggerPhase>>
  | undefined;
let giveMotion:
  | ReturnType<typeof AutoMovieMotionCompiler.human<ContactResponsePhase>>
  | undefined;
