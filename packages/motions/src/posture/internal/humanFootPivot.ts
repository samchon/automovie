import type { IHumanFootOffsetBody } from "./IHumanFootOffsetBody";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanFoot, IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";
import { HumanFootRotation } from "./HumanFootRotation";
import { humanFootOffset } from "./humanFootOffset";
import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";

/*
 * The foot placed by pivoting about a sole point fixed on the floor.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter pivot: Which sole point stays on the floor.
 * Parameter at: Where that point is, world metres.
 * Parameter heading: The foot's heading, degrees.
 * Parameter pitch: The pitch, degrees, positive toes up.
 * Parameter toes: The toe joint flexion, degrees; zero when absent.
 * Parameter roll: The foot roll, degrees; zero when absent.
 * Returns: The foot's placement.
 */
export function humanFootPivot(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
  pivot: IAutoMovieMotionHumanFoot.IPivotPoint,
  at: IAutoMovieVector3,
  heading: number,
  pitch: number,
  toes: number = 0,
  roll: number = 0,
): IAutoMovieMotionHumanFoot.IPlacement {
  const r: IAutoMovieQuaternion = HumanFootRotation(heading, pitch, roll);
  let local: IAutoMovieVector3;
  switch (pivot.type) {
    case "socket":
      local = humanFootOffset(body, side, pivot.socket, toes);
      break;
    case "offset":
      local = pivot.offset;
      break;
    default:
      throw new Error("A foot pivot needs a socket or an ankle-local offset");
  }
  return {
    ankle: AutoMovieEngineVector3.subtract(
      at,
      AutoMovieEngineQuaternion.rotateVector(r, local),
    ),
    rotation: r,
  };
}
