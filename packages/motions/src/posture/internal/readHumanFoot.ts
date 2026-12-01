import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFootOutline } from "./HumanFootOutline";
import { humanFootSockets } from "./humanFootSockets";
import { HUMAN_FOOT_BEARING } from "./HUMAN_FOOT_BEARING";

/*
 * Read actual foot sockets and outlines on one displayed body.
 * Parameter body: The unchanged body supplying its sole frames.
 * Parameter bones: Its unchanged displayed bone map for this one evaluation.
 * Returns: Bound base and socket readers.
 */
export function readHumanFoot(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
): IReading {
  function sockets(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanFoot.ISocket[] {
    return humanFootSockets(body, bones, side);
  }
  return {
    sockets,
    base: (
      sides: readonly AutoMovieHumanSide[] = ["left", "right"],
    ): IAutoMovieVector3[] =>
      sides.flatMap((side: AutoMovieHumanSide): IAutoMovieVector3[] => {
        const corners: IAutoMovieVector3[] = HumanFootOutline(body, side).map(
          (frame: IAutoMovieHumanoidSurfaces.IFrame): IAutoMovieVector3 =>
            AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
              frame,
              bones[AutoMovieEngineBoneIndex[frame.bone]]!,
            ),
        );
        const points: IAutoMovieVector3[] = corners.length
          ? corners
          : sockets(side).map(
              (socket: IAutoMovieMotionHumanFoot.ISocket): IAutoMovieVector3 =>
                socket.point,
            );
        let low: number = Infinity;
        for (const point of points) low = Math.min(low, point.y);
        return points.filter(
          (point: IAutoMovieVector3): boolean =>
            point.y <= low + HUMAN_FOOT_BEARING,
        );
      }),
  };
}

/*
 * Borrowed geometry readers for one unchanged displayed body evaluation.
 */
interface IReading {
  /*
   * The original bearing base; sides keep their given order and default to
   * both.
   */
  base(sides?: readonly AutoMovieHumanSide[]): IAutoMovieVector3[];
  /*
   * A side's placed sockets, heel first.
   */
  sockets(
    side: AutoMovieHumanSide,
  ): readonly IAutoMovieMotionHumanFoot.ISocket[];
}
