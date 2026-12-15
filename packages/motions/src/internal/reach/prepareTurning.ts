import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLimits,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanLimits } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanLimits";
import type { IGap } from "./IGap";

/**
 * The least turn of the trunk about the vertical through the hips that
 * brings a target within reach, degrees toward the performer's left, within
 * the trunk's axial range. Turning by `θ` carries the shoulder's horizontal
 * offset `r` from the hips round to azimuth `α_r + θ`, so with `t` the
 * target's offset and `v_y` its height above the shoulder the distance is
 * `|t|^2 + |r|^2 - 2|t||r|cos(α_t - α_r - θ) + v_y^2`; it is within the reach
 * `R` while the angle's cosine is at least
 * `c = (|t|^2 + |r|^2 + v_y^2 - R^2) / (2|t||r|)`, so the least turn is the
 * azimuth gap less `acos(c)`. None where no azimuth reaches (`c > 1`) or the
 * turn passes the range the lumbar and thoracic joints twist through.
 */
export function prepareTurning(
  context: IAutoMovieMotionHumanActionContext,
): (gap: IGap) => number | null {
  // The trunk turns by its lumbar and thoracic twist
  // (`AutoMovieMotionHumanTrunk.turn`), each within its range.
  const { spine, chest }: IAutoMovieMotionHumanLimits["joints"] =
    AutoMovieMotionHumanLimits.of(context).joints;
  const twists: readonly IAutoMovieMotionHumanLimits.IRange[] = [
    spine?.twist,
    chest?.twist,
  ].flatMap((twist: IAutoMovieMotionHumanLimits.IRange | undefined) =>
    twist === undefined ? [] : [twist],
  );
  const leftRoom: number = twists.reduce(
    (sum: number, twist: IAutoMovieMotionHumanLimits.IRange): number =>
      sum + twist.maximum,
    0,
  );
  const rightRoom: number = twists.reduce(
    (sum: number, twist: IAutoMovieMotionHumanLimits.IRange): number =>
      sum + -twist.minimum,
    0,
  );
  return (gap: IGap): number | null => {
    const r: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      gap.shoulder,
      gap.pivot,
    );
    const v: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      gap.target,
      gap.pivot,
    );
    const rh: number = Math.hypot(r.x, r.z);
    const vh: number = Math.hypot(v.x, v.z);
    if (rh === 0 || vh === 0) return null;
    const vy: number = gap.target.y - gap.shoulder.y;
    const c: number =
      (vh * vh + rh * rh + vy * vy - gap.reach * gap.reach) / (2 * vh * rh);
    if (c > 1) return null;
    const raw: number = Math.atan2(v.x, v.z) - Math.atan2(r.x, r.z);
    const phi: number =
      raw - 2 * Math.PI * Math.round(raw / (2 * Math.PI));
    const turn: number =
      Math.sign(phi) * Math.max(0, Math.abs(phi) - Math.acos(Math.max(-1, c)));
    const degrees: number = (turn * 180) / Math.PI;
    if (degrees === 0) return null;
    return Math.abs(degrees) <= (degrees > 0 ? leftRoom : rightRoom)
      ? degrees
      : null;
  };
}
