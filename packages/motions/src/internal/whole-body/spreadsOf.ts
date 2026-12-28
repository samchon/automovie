import type { IAutoMovieNumberLength } from "@automovie/interface";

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
  // Joints alone need no leg frames. All placements that follow use
  // the same two frames but give them different shares and angles.
  let span: IAutoMovieNumberLength | undefined;
  const measured: Partial<Record<string, IAutoMovieMotionPlacing.ISpread>> = {};
  const spread = (name: string, share: number, angle: number): IAutoMovieMotionPlacing.ISpread => {
    const known = measured[name];
    if (known) return known;
    span ??= limbsOf(body).leg(share);
    const result = { distance: span.share === share ? span : { ...span, share }, angle };
    measured[name] = result;
    return result;
  };
  return {
    /** The hips of a body that stands, and of one that goes, dances or runs. */
    get hips() { return spread("hips", 0.043, 8); },
    get going() { return spread("going", 0.054, 12); },

    /** Hips that pass over places which a scene states, where the reach of both legs decides more. */
    get over() { return spread("over", 0.108, 20); },

    /** The chest, which leans as the back lets it. */
    get chest() { return spread("chest", 0.043, 15); },

    /** A sole that passes near the ground, and one that swings high. */
    get sole() { return spread("sole", 0.032, 20); },
    get swinging() { return spread("swinging", 0.065, 40); },

    /** A hand that hangs or swings along. */
    get hand() { return spread("hand", 0.054, 40); },

    /** A palm that lies on the own body. */
    get laid() { return spread("laid", 0.022, 45); },
  } as const satisfies Record<string, IAutoMovieMotionPlacing.ISpread>;
}
