import type {
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanPutDownPlacement,
} from "@automovie/interface";

/**
 * The tagged placement of a put-down. Untagged destinations predate the tag;
 * the type gives each saved form the other destinations as `never`, so its
 * own destination field tells them apart.
 */
export function admitPutDown(
  params: IAutoMovieMotionHumanPutDown.IParams,
): IAutoMovieMotionHumanPutDownPlacement {
  if (params.type !== undefined) return params;
  if (params.to !== undefined) return { ...params, type: "world" };
  if (params.on !== undefined) return { ...params, type: "bone" };
  return { ...params, type: "socket" };
}
