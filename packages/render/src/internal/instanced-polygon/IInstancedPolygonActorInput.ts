import type { IAutoMovieHumanSkeleton } from "@automovie/interface";

import type { IInstancedPolygonTrack } from "./IInstancedPolygonTrack";
import type { PolygonTrackDetailLevel } from "./PolygonTrackDetailLevel";

/** One individually performed actor admitted into an instanced track batch. */
export interface IInstancedPolygonActorInput {
  /** Stable actor identifier. */
  readonly id: string;

  /**
   * Key identifying identical rest body geometry. Actors sharing a
   * `geometryKey` and `detailLevel` reuse one flattened mesh and batch into a
   * single `THREE.InstancedMesh`; cohorts with multiple distinct keys batch
   * into one `THREE.BatchedMesh`.
   */
  readonly geometryKey: string;

  /** Bind bones and opening placements used to build the actor's bind-local parts. */
  readonly opening: Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed">;

  /** Prepared display rows sampled on the GPU. */
  readonly track: IInstancedPolygonTrack;

  /** Fixed shot detail level selected at preparation (`"full"` by default). */
  readonly detailLevel?: PolygonTrackDetailLevel;
}
