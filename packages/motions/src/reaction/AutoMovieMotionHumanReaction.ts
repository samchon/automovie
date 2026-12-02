import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKnockdown,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * The reaction templates: what a body does when struck, pushed or brought
 * down. Each returns its prepared motion; its descriptor is its row of
 * `AutoMovieMotionHumanReactionTable`.
 */
export namespace AutoMovieMotionHumanReaction {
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
              source: { type: "provisional", missing: "a measured knockdown seat-contact time" },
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
