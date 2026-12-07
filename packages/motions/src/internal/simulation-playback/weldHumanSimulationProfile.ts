import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Exclusion as WeldHumanSimulationProfileExclusion } from "./weld-human-simulation-profile/Exclusion";
import type { ILink } from "./weld-human-simulation-profile/ILink";
import type { IResult as IWeldHumanSimulationProfileResult } from "./weld-human-simulation-profile/IResult";
import type { IWelded } from "./weld-human-simulation-profile/IWelded";
import { WELDS } from "./weld-human-simulation-profile/WELDS";
import { weld } from "./weld-human-simulation-profile/weld";

/**
 * A performer's physical profile as a simulated window solves it: the segments
 * a reference humanoid gives no joint welded into the segment above them.
 *
 * The weld set is the MuJoCo humanoid's (google-deepmind/mujoco,
 * `model/humanoid/humanoid.xml` at 395129bbd3976e9e6163ab5d3c480234f665d55a,
 * Apache-2.0, "Copyright 2021 DeepMind Technologies Limited"): its `hand_right`
 * and `hand_left` bodies carry no joint and ride their lower arms, its `head`
 * carries none and rides the torso, and its feet are leaf bodies with no toes.
 * So each hand with its fingers is welded into its forearm, each foot's toes
 * into the foot, and the neck with the head into the chest (`WELDS`). Each
 * welded segment's colliders and mass are moved into its carrier's frame at the
 * profile's neutral pose, as a MuJoCo body without a joint keeps the pose its
 * model defines relative to its parent, and the combined mass, centre and
 * inertia are the parallel-axis sum (`combinePhysicalMassProperties`). The
 * displayed welded bones keep the kinematic pose's articulation over the solved
 * carrier (`prepareReadHumanSimulatedPose`).
 * Parameter profile: The performer's profile.
 * Returns: A fresh profile with the welds applied, the same total mass, and the
 * bone each of its colliders came from.
 */
export function weldHumanSimulationProfile(
  profile: IAutoMoviePhysicalProfile,
): IWeldHumanSimulationProfileResult {
  // The place of the segment a bone names.
  function place(bone: string): number {
    return profile.segments.findIndex(
      (segment: IAutoMoviePhysicalSegment): boolean => segment.bone === bone,
    );
  }
  const links: readonly ILink[] = profile.joints.map(
    ({ parent, child }: IAutoMoviePhysicalJoint): ILink => ({
      parent: place(parent),
      child: place(child),
    }),
  );
  const roots: readonly number[] = WELDS.map(place).filter(
    (root: number): boolean => root >= 0,
  );

  // The segment above each segment; none for the profile's root.
  const above: (number | undefined)[] = [];
  for (const { parent, child } of links) above[child] ??= parent;

  // The segment each segment rides: a weld's root and every segment below it
  // ride the root's parent segment, any other its own.
  const carriers: readonly number[] = profile.segments.map(
    (_segment: IAutoMoviePhysicalSegment, i: number): number => {
      for (let at: number = i; ; ) {
        const parent: number | undefined = above[at];
        if (parent === undefined) return i;
        if (roots.includes(at)) return parent;
        at = parent;
      }
    },
  );
  function welded(i: number): boolean {
    return carriers[i] !== i;
  }
  function below(i: number): number[] {
    return [
      i,
      ...links
        .filter(({ parent }: ILink): boolean => parent === i)
        .flatMap(({ child }: ILink): number[] => below(child)),
    ];
  }
  if (!roots.some(welded))
    return {
      profile,
      riders: profile.segments.map(
        ({ shapes }: IAutoMoviePhysicalSegment): readonly number[] =>
          shapes.map((): number => -1),
      ),
    };

  const parts: readonly IWelded[] = profile.segments.flatMap(
    (s: IAutoMoviePhysicalSegment, i: number): IWelded[] =>
      welded(i)
        ? []
        : [
            weld(
              s,
              roots
                .filter(
                  (root: number): boolean => welded(root) && carriers[root] === i,
                )
                .flatMap(below)
                .map(
                  (rider: number): IAutoMoviePhysicalSegment =>
                    profile.segments[rider]!,
                ),
            ),
          ],
  );
  const segments: IAutoMoviePhysicalSegment[] = parts.map(
    ({ segment }: IWelded): IAutoMoviePhysicalSegment => segment,
  );

  // The bone of the segment a bone rides.
  function carrier(bone: string): string {
    const i: number = place(bone);
    return i < 0 ? bone : profile.segments[carriers[i]!]!.bone;
  }
  const exclusions: WeldHumanSimulationProfileExclusion[] = [];
  for (const pair of profile.collisionExclusions ?? []) {
    const a: string = carrier(pair.a);
    const b: string = carrier(pair.b);
    if (
      a !== b &&
      !exclusions.some(
        (kept: WeldHumanSimulationProfileExclusion): boolean =>
          (kept.a === a && kept.b === b) || (kept.a === b && kept.b === a),
      )
    )
      exclusions.push({ a, b, reason: pair.reason });
  }
  return {
    riders: parts.map(({ riders }: IWelded): readonly number[] => riders),
    profile: {
      ...profile,
      centerOfMass: AutoMovieEngineVector3.scale(
        segments.reduce(
          (
            sum: IAutoMovieVector3,
            s: IAutoMoviePhysicalSegment,
          ): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(
              sum,
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.add(
                  s.neutral.position,
                  AutoMovieEngineQuaternion.rotateVector(
                    s.neutral.rotation,
                    s.centerOfMass,
                  ),
                ),
                s.mass,
              ),
            ),
          { x: 0, y: 0, z: 0 },
        ),
        1 / profile.mass,
      ),
      segments,
      joints: profile.joints.filter(
        (_joint: IAutoMoviePhysicalJoint, j: number): boolean => {
          const { child }: ILink = links[j]!;
          return child < 0 || !welded(child);
        },
      ),
      collisionExclusions: exclusions,
      provenance: `${profile.provenance} Hands with their fingers, toes, and neck with head welded at the neutral pose (MuJoCo humanoid.xml).`,
    },
  };
}
