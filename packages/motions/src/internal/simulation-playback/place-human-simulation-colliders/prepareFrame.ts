import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * An obstacle's frame at a film second: its motion's place and heading, or the
 * world frame when it stands still.
 */
export function prepareFrame(
  obstacle: IAutoMovieMotionHumanObstacle,
): (t: number) => IAutoMovieRigidTransform {
  const { motion }: IAutoMovieMotionHumanObstacle = obstacle;
  if (motion === undefined)
    return (): IAutoMovieRigidTransform => ({
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    });
  const turn: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return (t: number): IAutoMovieRigidTransform => {
    const placed: IAutoMovieMotionHumanObstacle.IMotionResult = motion(t);

    // HumanObstacleMotion.footprint turns the own frame by the heading about
    // +Y, x' = x cos h + z sin h and z' = -x sin h + z cos h: the rotation
    // by h about +Y, on the floor.
    return {
      position: { x: placed.position.x, y: 0, z: placed.position.z },
      // The yaw is in degrees, the unit the axis-angle reader takes.
      rotation: turn(placed.yaw),
    };
  };
}
