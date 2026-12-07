import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareMobile } from "./prepareMobile";

/**
 * One joint of the profile.
 */
export interface IJoint {
  /** The joint. */
  joint: IAutoMoviePhysicalJoint;

  /** The index of its parent segment's bone. */
  parent: number;

  /** Its child frame's rotation, inverted. */
  anchor: IAutoMovieQuaternion;

  /** Its rotation admitted to the joint's own set. */
  project: ReturnType<
    typeof AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation
  >;

  /** Its rotation from the parent frame to the child frame, in a pose record. */
  relative: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalJointRelativeRotation
  >;

  /** Its record on its own free axes; none for one read otherwise. */
  mobile: ReturnType<typeof prepareMobile> | undefined;
}
