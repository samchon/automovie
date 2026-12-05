import { AutoMovieEngineMotionTrajectory } from "@automovie/engine";
import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

import type { IPiece as IHumanPropDynamicsPiece } from "./IPiece";
import { spans as humanPropDynamicsSpans } from "./spans";
import { prepareInside as humanPropDynamicsPrepareInside } from "./prepareInside";
import { joined as humanPropDynamicsJoined } from "./joined";

/**
 * A hinged prop's turn under a torque, the integration ended and restarted at
 * each second the torque jumps at, the torque read on each side of it as that
 * side's limit.
 * Parameter inertia: The moment of inertia about the hinge, kg m².
 * Parameter torque: The torque about the hinge at a second, N m. Pure.
 * Parameter start: Start, seconds.
 * Parameter end: End, seconds.
 * Parameter breaks: The seconds the torque jumps at, none when absent.
 * Returns: The trajectory of `[angle, angular speed]`, radians.
 */
export function hinge(
  inertia: number,
  torque: (t: number) => number,
  start: number,
  end: number,
  breaks?: readonly number[],
): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
  const pieces: IHumanPropDynamicsPiece[] = [];
  let x0: readonly number[] = [0, 0];
  for (const [from, to] of humanPropDynamicsSpans(start, end, breaks)) {
    const inside: (t: number) => number = humanPropDynamicsPrepareInside(from, to);
    const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
        f: (
          t: number,
          x: readonly number[],
        ): IAutoMovieIntegrateMotionTrajectory.IRate => ({
          dx: [x[1]!, torque(inside(t)) / inertia],
        }),
        x0,
        start: from,
        end: to,
      });
    pieces.push({ end: to, path });
    x0 = path.at(to).x;
  }
  return humanPropDynamicsJoined(start, end, pieces);
}
