import type {
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieVector3,
} from "@automovie/interface";

import { unwrap } from "./unwrap";

/**
 * The heading faced at a floor point, nearest the starting heading.
 */
export function prepareFaced(
  facing: IAutoMovieMotionHumanWalkFacing.IFacing,
  yaw: number,
): (point: IAutoMovieVector3) => number {
  if (facing.type === "yaw") {
    const faced: number = unwrap(facing.yaw, yaw);
    return (): number => faced;
  }
  const { toward }: typeof facing = facing;
  const turn: number = facing.turn ?? 0;
  return ({ x, z }: IAutoMovieVector3): number =>
    unwrap(
      (Math.atan2(toward.x - x, toward.z - z) * 180) / Math.PI + turn,
      yaw,
    );
}
