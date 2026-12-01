import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * The gait templates: going somewhere on foot. Each returns its prepared
 * motion; its descriptor is its row of `AutoMovieMotionHumanGaitTable`.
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
          ).seconds,
          event: false,
        },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanStep.locomote(context, {
        ...travel,
        phases,
        from: "start",
        to: "end",
      }),
      parts: [],
    });
  }
}
