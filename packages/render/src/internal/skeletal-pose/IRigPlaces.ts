import type {
  IAutoMovieLandmarkSet,
  IAutoMovieVector3,
} from "@automovie/interface";
import type * as THREE from "three";

/** Where the links and sites of a drawn rig stand in the scene now. */
export interface IRigPlaces {
  /** Each link behind the root with the one that carries it. Empty for a single rigid body. */
  readonly bones: readonly (readonly [parent: string, child: string])[];

  /** The keypoint pictures that the rig states of itself. */
  readonly sets: readonly IAutoMovieLandmarkSet[];

  /** Whether a link or a site of the rig has this id. */
  has(id: string): boolean;

  /**
   * World position of a point in the frame of a link or a site, or `null` for an
   * unknown id and before the first sample.
   */
  stand(id: string, offset?: IAutoMovieVector3): THREE.Vector3 | null;
}
