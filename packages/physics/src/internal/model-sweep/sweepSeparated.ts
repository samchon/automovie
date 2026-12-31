import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { difference } from "./difference";

/**
 * Whether two boxes stay apart by the room that one takes on its whole way: the disc about its
 * hinge, or its travel along each axis. The sum of the coordinates bounds the disc's radius.
 * Keep equality and every unresolved interval for the projection test.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): a turn bounded by the disc of its motion
 */
export function sweepSeparated(
  moving: IAutoMoviePhysicalShapeBox, fixed: IAutoMoviePhysicalShapeBox,
  pivot: IAutoMovieVector3 | null, direction: IAutoMovieVector3, travel: number,
): boolean {
  const center: IAutoMovieVector3 = moving.transform.position;
  const origin: IAutoMovieVector3 = pivot ?? center;
  let reach: number = upperSum(radius(moving), radius(fixed));
  if (pivot)
    for (const key of ["x", "y", "z"] as const)
      reach = upperSum(reach, difference(center[key], pivot[key]));
  else reach = upperSum(reach, upperProduct(
    upperSum(upperSum(Math.abs(direction.x), Math.abs(direction.y)), Math.abs(direction.z)), travel,
  ));
  return (["x", "y", "z"] as const).some((key): boolean => {
    const [a, b]: [number, number] = [
      origin[key],
      fixed.transform.position[key],
    ];
    return -upperSum(Math.min(a, b), -Math.max(a, b)) > reach;
  });

  function radius({ halfExtents: v }: IAutoMoviePhysicalShapeBox): number {
    return upperSum(upperSum(v.x, v.y), v.z);
  }
}
