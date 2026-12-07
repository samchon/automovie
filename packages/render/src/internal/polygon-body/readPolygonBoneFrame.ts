import type { IAutoMovieHumanBonePlacement } from "@automovie/interface";
import { Vector3 } from "three";

import type { IHumanPolygonActorFrame } from "./IHumanPolygonActorFrame";
import { admitPolygonRotation } from "./admitPolygonRotation";

/**
 * Copy one source joint frame for arithmetic without mutating the evaluated
 * pose.
 */
export function readPolygonBoneFrame(
  placement: IAutoMovieHumanBonePlacement,
): IHumanPolygonActorFrame {
  if (placement.position.length !== 3 || placement.rotation.length !== 4)
    throw new Error(`Invalid polygon placement: ${placement.bone}`);
  return {
    position: new Vector3(...placement.position),
    rotation: admitPolygonRotation(...placement.rotation, placement.bone),
  };
}
