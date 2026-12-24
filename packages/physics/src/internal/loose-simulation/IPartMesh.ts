import type { ILooseMesh } from "./ILooseMesh";

/** The points and the cells of one loose part as they are now. */
export interface IPartMesh {
  /** Number of the body. */
  readonly body: number;

  /** Number of the loose part. */
  readonly loose: number;

  /** Its points and cells. */
  readonly mesh: ILooseMesh;
}
