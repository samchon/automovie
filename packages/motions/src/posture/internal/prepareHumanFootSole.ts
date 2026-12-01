import {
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

import { HumanFoot } from "./HumanFoot";
import { humanFootOffset } from "./humanFootOffset";
import { HumanFootOutline } from "./HumanFootOutline";

/*
 * Prepare a flat-toed foot's ankle-local sole points for changing placements.
 * Parameter body: The unchanged canonical body owning rest joints and sole frames.
 * Parameter side: The foot.
 * Returns: Fresh world sole points in the original socket-then-outline order.
 *
 * The ankle-local points are constants of the immutable body record, so the
 * reader is made once per body and side and shared; each call still returns
 * new points.
 */
export function prepareHumanFootSole(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (foot: IAutoMovieMotionHumanFoot.IPlacement) => IAutoMovieVector3[] {
  let sides: Partial<Record<AutoMovieHumanSide, Reader>> | undefined =
    READERS.get(body);
  if (sides === undefined) {
    sides = {};
    READERS.set(body, sides);
  }
  return (sides[side] ??= prepare(body, side));
}

/*
 * A placed foot's world sole points.
 */
type Reader = (
  foot: IAutoMovieMotionHumanFoot.IPlacement,
) => IAutoMovieVector3[];

/*
 * Each body's sole readers by side.
 */
const READERS: WeakMap<
  IAutoMovieMotionHumanBody,
  Partial<Record<AutoMovieHumanSide, Reader>>
> = new WeakMap();

function prepare(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): Reader {
  const ankle: IAutoMovieVector3 = body.rest.get(`${side}Foot`)!;
  const local: IAutoMovieVector3[] = [
    ...HumanFoot.SOCKETS.map(
      (socket: IAutoMovieMotionHumanFoot.Socket): IAutoMovieVector3 =>
        humanFootOffset(body, side, socket),
    ),
    ...HumanFootOutline(body, side).map(
      (frame: IAutoMovieHumanoidSurfaces.IFrame): IAutoMovieVector3 =>
        frame.bone === `${side}Foot`
          ? frame.point
          : AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.subtract(
                body.rest.get(frame.bone)!,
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
