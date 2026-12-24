import {
  AutoMovieGeometryPhysics,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalProfile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** How far the two sides of each joint stand apart in a pose, in metres and in the profile's order. */
export function readJointGaps(
  profile: IAutoMoviePhysicalProfile,
  poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
): readJointGaps.IGap[] {
  const { preparePhysicalSupportPoint } = AutoMovieGeometryPhysics;
  return profile.joints.map(
    ({ id, parent, child, parentFrame, childFrame }): readJointGaps.IGap => ({
      joint: id,
      gap: AutoMovieGeometryVector3.distance(
        preparePhysicalSupportPoint(parentFrame.position)(poses[parent]!),
        preparePhysicalSupportPoint(childFrame.position)(poses[child]!),
      ),
    }),
  );
}

/** The result of {@link readJointGaps}. */
export namespace readJointGaps {
  /** How far one joint is torn apart. */
  export interface IGap {
    /** Id of the joint. */
    readonly joint: string;

    /** Metres between its point on the parent and its point on the child. */
    readonly gap: number;
  }
}
