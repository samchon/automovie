import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { Quaternion, Vector3 } from "three";

import type { AutoMovieRenderHumanPolygon } from "../../scene/AutoMovieRenderHumanPolygon";
import type { IHumanPolygonActorFrame } from "./IHumanPolygonActorFrame";
import { admitPolygonRotation } from "./admitPolygonRotation";

/**
 * Read the actor parent frame in shot world or use the fixed identity frame.
 */
export function readPolygonActorFrame(
  actorFrameAt: AutoMovieRenderHumanPolygon.IPresentation["actorFrameAt"],
  seconds: number,
): IHumanPolygonActorFrame {
  if (actorFrameAt === undefined)
    return { position: new Vector3(), rotation: new Quaternion() };
  const { position, rotation }: IAutoMovieRigidTransform =
    actorFrameAt(seconds);
  return {
    position: new Vector3(position.x, position.y, position.z),
    rotation: admitPolygonRotation(
      rotation.x,
      rotation.y,
      rotation.z,
      rotation.w,
      "actor frame",
    ),
  };
}
