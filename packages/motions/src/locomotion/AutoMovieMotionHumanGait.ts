import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDescriptor,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * The gait templates: going somewhere on foot. Each returns its prepared
 * motion, and a `describe` function what the grammar reads of it.
 */
export namespace AutoMovieMotionHumanGait {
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
   * @todo `manner`, `station`, `cadence`, `on` and a `toward` facing's `turn` are
   *   not read: `AutoMovieMotionHumanStep.locomote` takes none of them yet.
   */
  export function walk(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkParams>,
  ): IAutoMovieMotionHumanPrepared {
    const p: IAutoMovieMotionHumanWalkParams = context.params;
    const travel: IAutoMovieMotionHumanStep.IMeasureLocomote = {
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
    };
    const phases: IAutoMovieMotionHumanPhases<"travel" | "start" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "travel",
          length: AutoMovieMotionHumanRefusal.unwrap(
            AutoMovieMotionHumanStep.measureLocomote(context, travel),
          ).duration,
          event: false,
        },
      ],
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
      base: AutoMovieMotionHumanStep.locomote(context, {
        ...travel,
        phases,
        start: "start",
        end: "end",
      }),
      parts: [],
    });
  }

  /**
   * What the grammar reads about {@link walk} before it prepares one.
   *
   * Another gait, a stop or a jump may cut a walk at any second, since a stance
   * foot is always planted and each plans from the entry's feet. A standing
   * action waits for the last landing. An overlay may take the head, the hands
   * and the arms it would swing. No refusal.
   *
   * @returns The descriptor.
   */
  export function describeWalk(): IAutoMovieMotionHumanDescriptor<IAutoMovieMotionHumanWalkParams> {
    return {
      name: "walk",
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
    };
  }
}
