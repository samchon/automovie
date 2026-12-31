import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMesh } from "./ILooseMesh";

/** The points and the cells of one loose part as they are now. */
export interface IPartMesh {
  /** Number of the body. */
  readonly body: number;

  /** Number of the loose part. */
  readonly loose: number;

  /** Its points and cells. */
  readonly mesh: ILooseMesh;

  /** Local data from the same solve when a different part was cut. Never read from memory. */
  readonly previous?: {
    readonly matter: ILooseMatter;
    readonly masses: Float64Array;
    readonly radii: Float64Array;
    readonly loads: Float64Array;
    readonly displaced: Float64Array | undefined;
  };
}
