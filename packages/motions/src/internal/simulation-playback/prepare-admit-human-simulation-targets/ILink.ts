import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * One joint, its segments by their bones' indices.
 */
export interface ILink {
  /** The joint. */
  joint: IAutoMoviePhysicalJoint;

  /** The segment above it. */
  parent: number;

  /** The segment below it. */
  child: number;

  /** Its child frame's rotation, inverted. */
  anchor: IAutoMovieQuaternion;

  /** The joint's rotation projection. */
  project: ReturnType<typeof AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation>;

  /** The parent frame's anchor point in world space. */
  parentPoint: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalSupportPoint>;
}
