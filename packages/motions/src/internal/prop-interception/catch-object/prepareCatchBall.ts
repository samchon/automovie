import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The ball as a sphere at its centre.
 */
export function prepareCatchBall(
  subject: string,
  radius: number,
): (
  centre: IAutoMovieVector3,
) => IAutoMovieMotionHumanColliders.IExternal {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const shapes: IAutoMovieMotionHumanColliders.IExternal["shapes"] = [
    {
      kind: "sphere",
      id: "ball",
      material: "ball",
      radius,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation },
    },
  ];
  return (
    centre: IAutoMovieVector3,
  ): IAutoMovieMotionHumanColliders.IExternal => ({
    subject,
    part: "ball",
    pose: { position: centre, rotation },
    shapes,
  });
}
