import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePhysicalProfile as P,
} from "@automovie/interface";

import { PhysicalFixtures } from "./PhysicalFixtures";
import { springOf } from "./springOf";

/** Support and actuator declarations for the recovery cases. */
export namespace PhysicalSupportFixtures {
  /**
   * A body that stands on its declared supports under one bounded policy.
   *
   * @param supports The contact segments of each support, by the segment that
   *   ends its leg.
   */
  export function body(
    profile: P,
    duration: number,
    supports: Readonly<Record<string, readonly string[]>>,
  ): IAutoMoviePhysicalSimulationInput.IBody {
    const endpoints: IAutoMoviePhysicalSegment[] = Object.keys(supports).map(
      (bone: string): IAutoMoviePhysicalSegment => {
        const segment: IAutoMoviePhysicalSegment | undefined = profile.segments.find(
          (found): boolean => found.bone === bone,
        );
        if (segment === undefined)
          throw new Error(`${profile.id} has no segment ${bone} to stand on`);
        return segment;
      },
    );
    if (endpoints.length === 0)
      throw new Error(`${profile.id} declares no support`);
    const pattern: IAutoMovieFootfallPattern = {
      id: "declared-supports",
      minimumSupports: 1,
      limbs: endpoints.map(
        (
          segment: (typeof endpoints)[number],
          index: number,
        ): {
          bone: string;
          contacts: string[];
          chain: string[];
          reach?: { root: string; middle: string; tip: string };
          phase: number;
          duty: number;
          offset: { forward: number; left: number };
          stride: { speed: number; length: number }[];
        } => {
          const chain: string[] = [segment.bone];
          let parent: string | undefined = profile.joints.find(
            (joint: (typeof profile.joints)[number]): boolean =>
              joint.child === segment.bone,
          )?.parent;
          while (parent && parent !== profile.segments[0]!.bone) {
            chain.unshift(parent);
            parent = profile.joints.find(
              (joint: (typeof profile.joints)[number]): boolean =>
                joint.child === parent,
            )?.parent;
          }
          return {
            bone: segment.bone,
            contacts: [...supports[segment.bone]!],
            chain,
            // Only a leg of two links has the one bend this witness reads.
            ...(chain.length === 3 ? { reach: { root: chain[0]!, middle: chain[1]!, tip: chain[2]! } } : {}),
            phase: index / endpoints.length,
            duty: 0.6,
            offset: {
              forward: segment.neutral.position.x,
              left: segment.neutral.position.z,
            },
            stride: [
              { speed: 0, length: 0.6 },
              { speed: 2, length: 0.6 },
            ],
          };
        },
      ),
    };
    const result: IAutoMoviePhysicalSimulationInput.IBody =
      PhysicalFixtures.body(profile.id, profile, duration);
    for (const target of result.targets) target.strength = 1;
    // The whole body answers as one spring of ten radians per second.
    const { stiffness, damping } = springOf(profile.mass, {
      frequency: 10,
      dampingRatio: 0.75,
    });
    result.rootStiffness = stiffness;
    result.rootDamping = damping;
    // @todo The limits below, the longest step, its time and the gains of the
    //   feet wait for `physics` to take a frequency, a damping ratio and a
    //   strength for each joint and to compute them from the inertia, the length
    //   of the leg and the motion of the capture point.
    result.maximumRootForce = 25 * profile.mass;
    result.rootTorque = {
      stiffness: 5 * profile.mass,
      damping: profile.mass,
      maximumTorque: 6 * profile.mass,
    };
    result.balance = {
      pattern,
      maximumStep: 0.6,
      duration: 0.25,
      height: 0.1,
      stiffness: 500,
      damping: 60,
      maximumForce: 500,
      margin: 0.01,
    };
    return result;
  }
}
