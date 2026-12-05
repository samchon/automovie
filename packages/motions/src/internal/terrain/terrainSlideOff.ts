import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanSupport, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanBase } from "@automovie/interface";
import { HUMAN_SUPPORT_SLIDE_OFF } from "../ground-contact/support-transitions/HUMAN_SUPPORT_SLIDE_OFF";

import { AutoMovieMotionHumanTerrain } from "../../terrain/AutoMovieMotionHumanTerrain";

/**
 * Slide off the edge of a surface, plant both feet on the floor and stand.
 */
export function terrainSlideOff(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IRow>,
): IAutoMovieMotionHumanPrepared {
  const params: IAutoMovieMotionHumanBase.ISupportStances = {
    ...context.params,
    stances: HUMAN_SUPPORT_SLIDE_OFF.stances.map(
      (stance: IAutoMovieMotionHumanSupport.IStance, index: number):
        IAutoMovieMotionHumanSupport.IStance => {
        if (index === 2) return stance;
        const { prefer: _prefer, ...supported } = stance;
        return supported;
      },
    ),
    ends: { kind: "standing" },
  };
  return AutoMovieMotionHumanTerrain.support({ ...context, params });
}
