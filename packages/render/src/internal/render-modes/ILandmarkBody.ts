import type {
  IAutoMovieLandmarkSet,
  IAutoMovieVector3,
} from "@automovie/interface";
import type * as THREE from "three";

/** One drawn body with the landmark set that is drawn of it. */
export interface ILandmarkBody {
  /** Inspection path of the body. */
  readonly path: string;

  /** The object that draws it. */
  readonly object: THREE.Object3D;

  /** Its set. */
  readonly set: IAutoMovieLandmarkSet;

  /** Whether the body has a joint, a site or a part of this id. */
  has(joint: string): boolean;

  /** World position of a point in the frame of such a joint, or `null` without one. */
  stand(joint: string, offset?: IAutoMovieVector3): THREE.Vector3 | null;
}
