import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A footprint's heading turned no further from the line to its hip than the
 * ankle can lean sideways when the foot lifts.
 *
 * @param leeway How far across the foot the hip may lie, metres: the leg's
 * height times the tangent of `ROLL`.
 * @returns The heading, degrees, by the footprint's heading, degrees; its ankle,
 * world metres; the hip over it when the foot lifts, world metres; and whether a
 * hip behind the foot (a backward step) leans the leg the other way.
 */
export function prepareWalkHeadingLeaned(
  leeway: number,
): (
  heading: number,
  point: IAutoMovieVector3,
  hip: IAutoMovieVector3,
  behind: boolean,
) => number {
  return (heading, point, hip, behind) => {
    const reach: number = Math.hypot(hip.x - point.x, hip.z - point.z);
    if (reach <= leeway) return heading;
    const band: number = (Math.asin(leeway / reach) * 180) / Math.PI;
    const line: number = AutoMovieEngineMath.wrapDegrees(
      heading - (Math.atan2(hip.x - point.x, hip.z - point.z) * 180) / Math.PI,
    );
    const off: number =
      behind && Math.abs(line) > 90
        ? AutoMovieEngineMath.wrapDegrees(line - 180)
        : line;
    return heading + Math.max(-band, Math.min(band, off)) - off;
  };
}
