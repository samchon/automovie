/** One evaluated part transform from a packed instanced display track. */
export interface IEvaluatedInstancedTrackPart {
  /** Bone or part name. */
  readonly bone: string;

  /** Interpolated model-space translation `[x, y, z]`. */
  readonly position: readonly [number, number, number];

  /** Shortest-arc nlerp unit quaternion `[x, y, z, w]`. */
  readonly rotation: readonly [number, number, number, number];
}
