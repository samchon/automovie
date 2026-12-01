import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanKnockdown,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A knockdown: the legs give way and the body goes down backward, sitting onto
 * the floor and falling back to lie supine.
 *
 * The collapse is a buckle, not a dive: the knees and hips fold while the
 * pelvis goes back and down behind the feet (as in the stepping-response
 * failures of Maki and McIlroy 1997, where a push too large for one step ends
 * in a fall). The seat meets the floor `SEATED` after the blow, about the
 * free-fall time of the pelvis from its height slowed by the buckling legs,
 * and the back rests on the floor `ROLL` later; both are physical times the
 * manner never stretches, each scattered from one fall to the next. The way down is the floor transition from sitting
 * onto the back (`AutoMovieMotionHumanBase.lieDown`, route `sit` then
 * `supine`): the feet keep their place until the seat lands, every pose rests
 * its lowest collider on the floor, and the plan ends lying, so the next
 * action rises from the floor. The body then lies `hold` seconds.
 *
 * Events: `seated` (also `stroke`) as the seat lands and `down` (also `relax`)
 * as the back does. Nothing cancels it: a knocked-down performer stays down
 * for the count. The fall's balance is judged over its physical window.
 */
export const knockdown: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanKnockdown.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "knockdown",
    physical: true,
    interrupts: {},
    // A reaction interrupts whatever the body was doing, at any instant.
    accepts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "any", window: "anytime", blend: "reflex" }],
    }),
    plan: act,
  });

/*
 * Seconds from the blow to the seat's contact: the pelvis's free fall from
 * its standing height slowed by the buckling legs, the same at every skill,
 * scattered from one fall to the next.
 */
const SEATED: IAutoMovieMotionHumanVariation.IRange = {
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
};

/*
 * Seconds from the seat's contact to the back's.
 */
const ROLL: IAutoMovieMotionHumanVariation.IRange = {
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
};

/*
 * A knockdown's act: down to sitting and onto the back over the physical
 * fall, then the lie held.
 * Parameter context: The authored hold.
 * Returns: The act.
 * When the hold is negative.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKnockdown.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const hold: number = AutoMovieMotionHumanRefusal.Bound.least(
    "hold",
    context.params.hold ?? 1,
    0,
    "s",
  );
  const phases: IAutoMovieMotionHumanPhases<KnockdownInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      names: { seated: "stroke", down: "relax" },
      phases: [
        {
          name: "falling",
          length: { type: "range", range: SEATED },
          fixed: true,
          event: false,
        },
        {
          name: "seated",
          length: { type: "range", range: ROLL },
          fixed: true,
        },
        { name: "down", length: hold, still: true },
      ],
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.lieDown(context, {
      phases,
      from: "start",
      route: [
        { posture: "sit", at: "seated" },
        { posture: "supine", at: "down" },
      ],
    }),
    decisive: "seated",
    physical: { from: 0, to: phases.at("down") },
    parts: [],
  };
}

/*
 * The knockdown's instants.
 */
type KnockdownInstant =
  | "start"
  | "falling"
  | "seated"
  | "stroke"
  | "down"
  | "relax"
  | "end";
