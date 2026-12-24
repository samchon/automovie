import type { IAutoMovieRigPose } from "@automovie/interface";

/**
 * State a pose of `pairRig` by the degrees of its joint.
 *
 * @param root Where `a` stands. Absent, it stays at the origin.
 */
export function pairPose(
  turns: Readonly<Record<"flexion" | "abduction" | "twist", number>>,
  root: IAutoMovieRigPose["root"] = null,
): IAutoMovieRigPose {
  return {
    root,
    values: Object.entries(turns).map(
      ([axis, value]): IAutoMovieRigPose.IValue => ({
        coordinate: { of: "b", axis },
        value,
      }),
    ),
  };
}
