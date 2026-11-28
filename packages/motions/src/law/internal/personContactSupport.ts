import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/*
 * The tagged destination of a supporting person. Older plans publish one
 * untagged site; the type gives each saved form the other site as `never`, so
 * its `bone` tells them apart.
 */
export function personContactSupport(
  input: IAutoMovieMotionHumanContactWindow.PersonSupport,
):
  | IAutoMovieMotionHumanContactWindow.IPersonBone
  | IAutoMovieMotionHumanContactWindow.IPersonRegion {
  if (input.type !== undefined) return input;
  return input.bone === undefined
    ? { ...input, type: "region" }
    : { ...input, type: "bone" };
}
