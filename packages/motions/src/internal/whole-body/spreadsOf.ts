import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { limbsOf } from "./limbsOf";

/**
 * How far a part of a body that is led may lie from its place, as shares of its leg, and still
 * count as there.
 *
 * What bears the body and the joints decide first, so a part that weighs little and swings free may
 * lie farther off than the trunk.
 */
export function spreadsOf(body: IAutoMovieMotionBody) {
  const { leg } = limbsOf(body);
  return {
    /** The hips of a body that stands, and of one that goes, dances or runs. */
    hips: { distance: leg(0.043), angle: 8 },
    going: { distance: leg(0.054), angle: 12 },

    /** Hips that pass over places which a scene states, where the reach of both legs decides more. */
    over: { distance: leg(0.108), angle: 20 },

    /** The chest, which leans as the back lets it. */
    chest: { distance: leg(0.043), angle: 15 },

    /** A sole that passes near the ground, and one that swings high. */
    sole: { distance: leg(0.032), angle: 20 },
    swinging: { distance: leg(0.065), angle: 40 },

    /** A hand that hangs or swings along. */
    hand: { distance: leg(0.054), angle: 40 },

    /** A palm that lies on the own body. */
    laid: { distance: leg(0.022), angle: 45 },
  } as const satisfies Record<string, IAutoMovieMotionPlacing.ISpread>;
}
