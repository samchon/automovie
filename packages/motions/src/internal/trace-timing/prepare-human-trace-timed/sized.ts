import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { HUMAN_VARIATION_STYLE } from "../../seeded-variation/HUMAN_VARIATION_STYLE";
import { varyQuantity as varyHumanQuantity } from "../../motion-compiler/variation/varyQuantity";
import { HUMAN_VARIATION_DRAW_TRUNCATE } from "../../seeded-variation/HUMAN_VARIATION_DRAW_TRUNCATE";
import { quantity as humanSkillQuantity } from "../../striking-timing/human-skill/quantity";
import type { IHumanTraceSize } from "../../trace-placement/IHumanTraceSize";
import { HUMAN_TRACE_AMPLITUDE } from "../HUMAN_TRACE_AMPLITUDE";

/**
 * The pass's size: a draw of `HUMAN_TRACE_AMPLITUDE`, its spread shrunk until the largest
 * scale the truncated draw can give fits the window. A path scaled by `s`
 * keeps the window's stretched timing within the rate limits while
 * `s <= room`, since each coordinate's rate scales by `s` and its acceleration
 * by `s` over the square of the stretch.
 */
export function sized(
  context: IAutoMovieMotionHumanActionContext,
  path: IAutoMovieMotionHumanTrace.IPath,
  room: number,
): IHumanTraceSize {
  if (path.type === "circle" && typeof path.radius !== "number")
    return { scale: 1, extremes: [1] };
  const range: IAutoMovieMotionHumanVariation.IRange = HUMAN_TRACE_AMPLITUDE;
  const [novice, elite] = range.scatter ?? [0, 0];
  const share: number = range.style ?? HUMAN_VARIATION_STYLE;
  const envelope: number =
    humanSkillQuantity(context.skill, range.axis ?? "path", novice, elite) *
    HUMAN_VARIATION_DRAW_TRUNCATE *
    (Math.sqrt(share) + Math.sqrt(1 - share));
  const fit: number =
    envelope === 0 ? 0 : Math.min(1, (room - 1) / envelope);
  const drawn: IAutoMovieMotionHumanVariation.IQuantified =
    varyHumanQuantity(context, { range });
  const scale: number = 1 + fit * (drawn.value - 1);
  return {
    scale,
    extremes: [1 - fit * envelope, 1 + fit * envelope],
    use: { ...drawn.use, value: scale },
  };
}
