import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

/*
 * One placed collider segment: the interface contract
 * (`IAutoMovieMotionHumanColliders.IPlaced`), with what its reader prepared for
 * the segment (`undefined` when it prepared none).
 */
export type IHumanColliderPlacementPlaced<Prepared = undefined> =
  IAutoMovieMotionHumanColliders.IPlaced & { prepared: Prepared };
