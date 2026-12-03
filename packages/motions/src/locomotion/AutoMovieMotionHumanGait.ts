import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanLexiconPursuitParams,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../authoring/AutoMovieMotionHumanStep";
import { HUMAN_GAIT_CONFRONT } from "../compose/locomotion/HUMAN_GAIT_CONFRONT";
import { HUMAN_GAIT_ESCORT } from "../compose/locomotion/HUMAN_GAIT_ESCORT";
import { HUMAN_GAIT_FOLLOW } from "../compose/locomotion/HUMAN_GAIT_FOLLOW";
import { HUMAN_GAIT_HURRY } from "../compose/locomotion/HUMAN_GAIT_HURRY";
import { HUMAN_GAIT_STROLL } from "../compose/locomotion/HUMAN_GAIT_STROLL";
import { HUMAN_GAIT_SWAGGER } from "../compose/locomotion/HUMAN_GAIT_SWAGGER";
import { HUMAN_GAIT_TRUDGE } from "../compose/locomotion/HUMAN_GAIT_TRUDGE";
import { RUN_INTERRUPTS, RUN_YIELDS } from "../compose/locomotion/run";
import { WALK_FROUDE } from "../compose/locomotion/WALK_FROUDE";
import { WALK_YIELDS } from "../compose/locomotion/WALK_YIELDS";
import { walkCuts } from "../compose/locomotion/walkCuts";
import { walkWalking } from "../compose/locomotion/walkWalking";

/**
 * The gait templates: going somewhere on foot. Each returns its prepared
 * motion.
 */
export namespace AutoMovieMotionHumanGait {
  /** The route and optional carriage controls left open by a stride row. */
  export type IStrideRow = Omit<
    IAutoMovieMotionHumanWalkParams,
    "pace" | "stride" | "armSwing"
  >;

  /** The route and optional stride left open by a carriage row. */
  export type ICarriageRow = Omit<
    IAutoMovieMotionHumanWalkParams,
    "pace" | "armSwing" | "elbows"
  >;

  /** The route and style left open by a running pace row. */
  export type IRunRow = Omit<IAutoMovieMotionHumanRun.IParams, "pace">;

  /**
   * Walk at the slow pace with slightly shortened steps and reduced arm swing.
   *
   * @param context The route and remaining walk options.
   * @returns The {@link walk} row with provisional stride 0.9 and arm swing 0.8.
   * @throws {AutoMovieMotionHumanRefusal} As {@link walk}.
   */
  export function stroll(
    context: IAutoMovieMotionHumanActionContext<IStrideRow>,
  ): IAutoMovieMotionHumanPrepared {
    return walk({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_STROLL },
    });
  }

  /**
   * Walk briskly with longer steps and larger arm swings.
   *
   * @param context The route and remaining walk options.
   * @returns The fast {@link walk} row with provisional stride 1.1 and arm swing 1.3.
   * @throws {AutoMovieMotionHumanRefusal} As {@link walk}.
   */
  export function hurry(
    context: IAutoMovieMotionHumanActionContext<IStrideRow>,
  ): IAutoMovieMotionHumanPrepared {
    return walk({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_HURRY },
    });
  }

  /**
   * Walk at the slow pace with short steps and small arm swings.
   *
   * @param context The route and remaining walk options.
   * @returns The {@link walk} row with provisional stride 0.8 and arm swing 0.4.
   * @throws {AutoMovieMotionHumanRefusal} As {@link walk}.
   */
  export function trudge(
    context: IAutoMovieMotionHumanActionContext<IStrideRow>,
  ): IAutoMovieMotionHumanPrepared {
    return walk({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_TRUDGE },
    });
  }

  /**
   * Walk at the normal pace with larger arm swings and elbows held out.
   *
   * @param context The route and remaining walk options.
   * @returns The {@link walk} row with provisional arm swing 1.5 and elbows 20 degrees out.
   * @throws {AutoMovieMotionHumanRefusal} As {@link walk}.
   */
  export function swagger(
    context: IAutoMovieMotionHumanActionContext<ICarriageRow>,
  ): IAutoMovieMotionHumanPrepared {
    return walk({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_SWAGGER },
    });
  }

  /**
   * Run at the easy continuous pace of the jog.
   *
   * @param context The route and remaining run options.
   * @returns The jog row of {@link run}, with its footfalls and cuts.
   * @throws {AutoMovieMotionHumanRefusal} As {@link run}.
   */
  export function jog(
    context: IAutoMovieMotionHumanActionContext<IRunRow>,
  ): IAutoMovieMotionHumanPrepared {
    return run({ ...context, params: { ...context.params, pace: "jog" } });
  }

  /**
   * Run at the sprint pace.
   *
   * @param context The route and remaining run options.
   * @returns The sprint row of {@link run}, with its footfalls and cuts.
   * @throws {AutoMovieMotionHumanRefusal} As {@link run}.
   */
  export function sprint(
    context: IAutoMovieMotionHumanActionContext<IRunRow>,
  ): IAutoMovieMotionHumanPrepared {
    return run({ ...context, params: { ...context.params, pace: "sprint" } });
  }

  /**
   * Run to a floor point at the chosen pace, with a flight between foot plants.
   *
   * The gait command sets the footfalls and contacts. A stand can follow the
   * last footfall. A walk, run, jump or dunk can take over before then.
   * The trunk, head, arms and hands are available to overlays during travel.
   *
   * @param context The occurrence, including the destination and running pace.
   * @returns The prepared run with its footfalls and transition windows.
   */
  export function run(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRun.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const base: IAutoMovieMotionHumanStep.IGaitPart =
      AutoMovieMotionHumanStep.gait(context, {
        gait: context.params.pace ?? "run",
      });
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "travel", length: base.end, fixed: true, event: false }],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: RUN_INTERRUPTS,
      yields: RUN_YIELDS,
      phases,
      base,
      parts: [],
    });
  }

  /**
   * Walk up to a target and stop facing it at the chosen chest-relative gap.
   *
   * The step command sets the route, support contacts and arrival time. It
   * publishes toe-offs, heel strikes, `lastFootfall`, `arrive` and, when the
   * approach waits, `depart`. Standing actions can take over at the last
   * footfall.
   *
   * @param context The occurrence with the target, gap and route options.
   * @returns The prepared approach with its footfalls and arrival.
   * @throws {AutoMovieMotionHumanRefusal} As {@link AutoMovieMotionHumanStep.approach}
   *   refuses.
   */
  export function approach(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const base: IAutoMovieMotionHumanStep.IGaitPart =
      AutoMovieMotionHumanStep.approach(context, context.params);
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "travel", length: base.end, fixed: true, event: false }],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: walkCuts,
      yields: WALK_YIELDS,
      decisive: "arrive",
      phases,
      base,
      parts: [],
    });
  }

  /**
   * Follow a person from behind at social distance.
   *
   * Matches the person's walking pace while they move. Compose the person
   * being followed first so the approach can read their planned route.
   *
   * @param context The person and the remaining approach options.
   * @returns The tracking row of {@link approach}, decisive at `arrive`.
   * @throws {AutoMovieMotionHumanRefusal} As {@link approach}.
   */
  export function follow(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPursuitParams["follow"]
    >,
  ): IAutoMovieMotionHumanPrepared {
    return approach({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_FOLLOW },
    });
  }

  /**
   * Walk to a person's left side at personal distance, matching their pace.
   *
   * @param context The person, composed first, and the remaining approach options.
   * @returns The left-side tracking row of {@link approach}.
   * @throws {AutoMovieMotionHumanRefusal} As {@link approach}.
   */
  export function escort(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPursuitParams["escort"]
    >,
  ): IAutoMovieMotionHumanPrepared {
    return approach({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_ESCORT },
    });
  }

  /**
   * Walk up to a person and stop in front of them at the face-to-face gap.
   *
   * @param context The person and the remaining approach options, including tracking.
   * @returns The front-side row of {@link approach}.
   * @throws {AutoMovieMotionHumanRefusal} As {@link approach}.
   */
  export function confront(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPursuitParams["confront"]
    >,
  ): IAutoMovieMotionHumanPrepared {
    return approach({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_CONFRONT },
    });
  }

  /**
   * Walk to a floor point in whole steps, ending with the feet side by side.
   *
   * The feet follow `AutoMovieMotionHumanStep.locomote`'s walk along `via` to
   * `to` at the `pace`, facing the way or as `facing` asks and turning to `face`
   * by the last step. Its length is the steps' own.
   *
   * Events: `leftHeelStrike1`, `rightHeelStrike1` and on.
   *
   * @param context The occurrence, with the destination `to`, the waypoints
   *   `via`, the `pace`, `facing`, `face`, `stride`, `armSwing` and `elbows`.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanStep.locomote`
   *   refuses.
   * For a manner, station, cadence, support or authored turn, the gait
   * command plans the timing and contacts together.
   */
  export function walk(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkParams>,
  ): IAutoMovieMotionHumanPrepared {
    const motion: IAutoMovieMotionHumanStep.IPreparedLocomotion = prepareWalk(context);
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "travel", length: motion.end, fixed: true, event: false }],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "stand", window: "anytime", blend: "deliberate" },
          { target: "walk", window: "anytime", blend: "deliberate" },
          { target: "run", window: "anytime", blend: "deliberate" },
          { target: "approach", window: "anytime", blend: "deliberate" },
          { target: "jump", window: "anytime", blend: 0.15 },
          { target: "look", window: { start: 1, end: 1 }, blend: "deliberate" },
          { target: "gesture", window: { start: 1, end: 1 }, blend: "deliberate" },
          { target: "rest", window: { start: 1, end: 1 }, blend: "deliberate" },
          { target: "sit", window: { start: 1, end: 1 }, blend: "deliberate" },
        ],
      }),
      yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
      phases,
      base: motion.place({ phases, start: "start", end: "end" }),
      parts: [],
    });
  }

  function prepareWalk(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkParams>,
  ): IAutoMovieMotionHumanStep.IPreparedLocomotion {
    const p: IAutoMovieMotionHumanWalkParams = context.params;
    if (
      p.manner !== undefined ||
      p.station !== undefined ||
      p.cadence !== undefined ||
      p.on !== undefined ||
      (p.facing?.type === "toward" && p.facing.turn !== undefined) ||
      (context.tempo !== undefined && context.tempo !== 1)
    ) {
      const part: IAutoMovieMotionHumanStep.IGaitPart =
        AutoMovieMotionHumanStep.gait(context, {
          gait: walkWalking(WALK_FROUDE[p.pace ?? "normal"]),
          ...(p.on === undefined ? {} : { on: p.on }),
        });
      return {
        end: part.end,
        place: (): IAutoMovieMotionHumanPreparedPart => part,
      };
    }
    return AutoMovieMotionHumanStep.prepareLocomote(context, {
      mode: "walk",
      path: [...(p.via ?? []), p.to],
      speed: p.pace ?? "normal",
      ...(p.facing === undefined
        ? {}
        : {
            facing:
              p.facing.type === "yaw"
                ? p.facing
                : {
                    type: "world",
                    transform: {
                      position: p.facing.toward,
                      rotation: { x: 0, y: 0, z: 0, w: 1 },
                    },
                  },
          }),
      ...(p.face === undefined ? {} : { face: p.face }),
      ...(p.stride === undefined ? {} : { stride: p.stride }),
      ...(p.armSwing === undefined ? {} : { armSwing: p.armSwing }),
      ...(p.elbows === undefined ? {} : { elbows: p.elbows }),
    });
  }
}
