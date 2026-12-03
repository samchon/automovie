import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKnockdown,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * The reaction templates: what a body does when struck, pushed or brought
 * down. Each returns its prepared motion; its descriptor is its row of
 * `AutoMovieMotionHumanReactionTable`.
 */
export namespace AutoMovieMotionHumanReaction {
  /** A standing performer reacting to an authored loss of balance. */
  export interface IBalanceRecovery {
    /** The disturbance in world newton-seconds. */
    impulse: IAutoMovieVector3;

    /** Seconds on the entry footing before the disturbance. */
    wait: number;

    /** Seconds after the disturbance for any capture steps and the hold. */
    recover: number;
  }

  /**
   * Regain balance on the feet after a bump or sudden movement underfoot.
   *
   * Enter standing on both feet. The base holds through `disturbed`.
   * The capture command keeps the original footing for an absorbed impulse,
   * or publishes `capture1` and subsequent plants for the recovery steps.
   * The authored wait and recovery remain fixed under manner.
   *
   * @param context The performer, impulse and the two staging intervals.
   * @returns The standing response, decisive when the disturbance arrives.
   * @throws {AutoMovieMotionHumanRefusal} On an unsupported entry, invalid
   *   timing, or an impulse beyond the feet's admitted capture range.
   * @see AutoMovieMotionHumanStep.capture
   * @mechanics delegated
   */
  export function balanceRecovery(
    context: IAutoMovieMotionHumanActionContext<IBalanceRecovery>,
  ): IAutoMovieMotionHumanPrepared {
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
    const { impulse, wait, recover }: IBalanceRecovery = context.params;
    const duration: number = AutoMovieMotionHumanRefusal.Bound.above(
      "recover",
      recover,
      0,
      "s",
    );
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "wait" | "disturbed" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "wait", length: wait, fixed: true, event: false },
        { name: "disturbed", length: duration, fixed: true },
      ],
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.entered(context, { phases });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [
        AutoMovieMotionHumanStep.capture(context, {
          phases,
          impulse,
          time: "disturbed",
        }),
      ],
      decisive: "disturbed",
    });
  }

  /**
   * Go down backward when the legs give way: sit onto the floor, fall back to
   * lie supine, and stay down.
   *
   * The collapse is a buckle, not a dive: the knees and hips fold while the
   * pelvis goes back and down behind the feet (as in the stepping-response
   * failures of Maki and McIlroy 1997, where a push too large for one step ends
   * in a fall). The seat meets the floor about 0.45 s after the blow and the
   * back about 0.65 s later, physical times the manner never stretches, each
   * scattered per fall (provisional, missing: a measured knockdown seat-contact
   * time and a measured time from a seated landing to lying). The way down is
   * `AutoMovieMotionHumanBase.lieDown` through `sit` to `supine`, so the next
   * action rises from the floor; the body then lies `hold` seconds (1 when
   * absent).
   *
   * Events: `seated` (also `stroke`), the decisive instant, and `down` (also
   * `relax`).
   *
   * @param context The occurrence, with the `hold`.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `hold`) for a
   *   negative hold; give 0 or more.
   * @mechanics delegated
   */
  export function knockdown(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKnockdown.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const hold: number = AutoMovieMotionHumanRefusal.Bound.least(
      "hold",
      context.params.hold ?? 1,
      0,
      "s",
    );
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "falling" | "seated" | "stroke" | "down" | "relax" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      names: { seated: "stroke", down: "relax" },
      phases: [
        {
          name: "falling",
          length: {
            type: "range",
            range: {
              key: "knockdown.seated",
              novice: 0.45,
              elite: 0.45,
              unit: "s",
              axis: "timing",
              scatter: [0.1, 0.1],
              source: {
                type: "provisional",
                missing: "a measured knockdown seat-contact time",
              },
            },
          },
          fixed: true,
          event: false,
        },
        {
          name: "seated",
          length: {
            type: "range",
            range: {
              key: "knockdown.roll",
              novice: 0.65,
              elite: 0.65,
              unit: "s",
              axis: "timing",
              scatter: [0.15, 0.1],
              source: {
                type: "provisional",
                missing: "a measured time from a seated landing to lying",
              },
            },
          },
          fixed: true,
        },
        { name: "down", length: hold, still: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      physical: true,
      physicalWindow: { start: 0, end: phases.time("down") },
      // A knocked-down performer stays down for the count.
      interrupts: {},
      // A reaction interrupts whatever the body was doing, at any instant.
      accepts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "any", window: "anytime", blend: "reflex" }],
      }),
      phases,
      base: AutoMovieMotionHumanBase.lieDown(context, {
        phases,
        start: "start",
        route: [
          { posture: "sit", time: "seated" },
          { posture: "supine", time: "down" },
        ],
      }),
      parts: [],
      decisive: "seated",
    });
  }
}
