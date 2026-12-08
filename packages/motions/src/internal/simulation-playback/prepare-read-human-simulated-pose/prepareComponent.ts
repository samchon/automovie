import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * A quaternion's component along an axis.
 */
export function prepareComponent(
  axis: IAutoMoviePhysicalJoint["axes"][number]["axis"],
): (q: IAutoMovieQuaternion) => number {
  switch (axis) {
    case "x":
      return ({ x }: IAutoMovieQuaternion): number => x;
    case "y":
      return ({ y }: IAutoMovieQuaternion): number => y;
    case "z":
      return ({ z }: IAutoMovieQuaternion): number => z;
  }
}
