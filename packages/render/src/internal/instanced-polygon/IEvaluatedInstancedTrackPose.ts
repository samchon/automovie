import type { IEvaluatedInstancedTrackPart } from "./IEvaluatedInstancedTrackPart";

/** Evaluated root and part poses from a packed instanced display track. */
export interface IEvaluatedInstancedTrackPose {
  /** Evaluated actor root transform and chest compression in metres. */
  readonly root: {
    readonly position: readonly [number, number, number];
    readonly rotation: readonly [number, number, number, number];
    readonly compression: number;
  };

  /** Evaluated rigid parts in track order. */
  readonly parts: readonly IEvaluatedInstancedTrackPart[];
}
