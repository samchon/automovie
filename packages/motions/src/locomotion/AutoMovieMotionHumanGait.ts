import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanApproach,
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
import { RUN_INTERRUPTS, RUN_YIELDS } from "../compose/locomotion/run";
import { WALK_FROUDE } from "../compose/locomotion/WALK_FROUDE";
import { walkWalking } from "../compose/locomotion/walkWalking";

/**
 * The gait templates: going somewhere on foot. Each returns its prepared
 * motion.
 */
export namespace AutoMovieMotionHumanGait {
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
      interrupts: AutoMovieMotionHumanStep.cuts(),
      yields: AutoMovieMotionHumanStep.yields(),
      decisive: "arrive",
      phases,
      base,
      parts: [],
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
