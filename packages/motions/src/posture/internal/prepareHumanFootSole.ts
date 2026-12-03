import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "./prepareHumanFootOffset";
import { HumanFootOutline } from "./HumanFootOutline";
import { HUMAN_FOOT_SOCKETS } from "./HUMAN_FOOT_SOCKETS";

/*
 * Prepare a flat-toed foot's ankle-local sole points for changing placements.
 * Parameter body: The unchanged canonical body owning rest joints and sole frames.
 * Parameter side: The foot.
 * Returns: Fresh world sole points in the original socket-then-outline order.
 */
export function prepareHumanFootSole(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (foot: IAutoMovieMotionHumanFoot.IPlacement) => IAutoMovieVector3[] {
  const index: number = AutoMovieEngineBoneIndex[`${side}Foot`];
  const ankle: IAutoMovieVector3 = body.rest[index]!;
  const local: IAutoMovieVector3[] = [
    ...HUMAN_FOOT_SOCKETS.map(
      (socket: IAutoMovieMotionHumanFoot.Socket): IAutoMovieVector3 =>
        prepareHumanFootOffset(body, side, socket)(),
    ),
    ...HumanFootOutline(body, side).map(
      (frame: IAutoMovieHumanoidSurfaces.IFrame): IAutoMovieVector3 =>
        AutoMovieEngineBoneIndex[frame.bone] === index
          ? frame.point
          : AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.subtract(
                body.rest[AutoMovieEngineBoneIndex[frame.bone]]!,
                ankle,
              ),
              frame.point,
            ),
    ),
  ];
  return (foot: IAutoMovieMotionHumanFoot.IPlacement): IAutoMovieVector3[] =>
    local.map(
      (point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          foot.ankle,
          AutoMovieEngineQuaternion.rotateVector(foot.rotation, point),
        ),
    );
}
