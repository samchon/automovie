import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanImpulse,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSimulationMember } from "../../internal/simulation-playback/IHumanSimulationMember";

/*
 * A performance's impulses on a simulated window's performers, as the solver's
 * impulses on its grid.
 *
 * An impulse at film second `s` lands on the boundary that opens step `k =
 * round((s - start) * rate) + 1`, the engine's convention that step k's impulse
 * is applied once before its first native step
 * (`IAutoMoviePhysicalSimulationInput.IInput.impulses`). Its point is the
 * site's world point in the displayed pose at that boundary: a region's point
 * (`AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace`) or a bone-local point; it acts on
 * the profile segment that carries the site's bone, the bone's own or its
 * nearest ancestor's.
 * Parameter forces: Every force of the performance.
 * Parameter members: The simulated performers, in the window's order.
 * Parameter clock: The window's first film second, interval count and rate.
 * Returns: The solver's impulses, in the performance's order.
 */
export function placeHumanSimulationImpulses(
  forces: readonly IAutoMovieMotionHumanForce[],
  members: readonly IHumanSimulationMember[],
  clock: placeHumanSimulationImpulses.IClock,
): IAutoMoviePhysicalSimulationInput.IInput["impulses"] {
  const { start, count, rate }: placeHumanSimulationImpulses.IClock = clock;
  const end: number = start + count / rate;
  const carriers: readonly ReturnType<
    typeof placeHumanSimulationImpulses.prepareCarrier
  >[] = members.map(
    ({
      body,
      profile,
    }: IHumanSimulationMember): ReturnType<
      typeof placeHumanSimulationImpulses.prepareCarrier
    > => placeHumanSimulationImpulses.prepareCarrier(body, profile),
  );
  return forces.flatMap(
    (
      force: IAutoMovieMotionHumanForce,
    ): IAutoMoviePhysicalSimulationInput.IInput["impulses"] => {
      if (
        force.kind !== "impulse" ||
        !(start <= force.time) ||
        !(force.time < end)
      )
        return [];
      const place: number = members.findIndex(
        ({ subject }: IHumanSimulationMember): boolean =>
          subject === force.subject,
      );
      return place === -1
        ? []
        : [
            struck(
              force,
              members[place]!,
              carriers[place]!,
              Math.min(count, Math.round((force.time - start) * rate) + 1),
            ),
          ];
    },
  );
}

/*
 * Companion types and helpers of placeHumanSimulationImpulses.
 */
export namespace placeHumanSimulationImpulses {
  /*
   * A window's grid: its first film second, interval count and intervals per
   * second.
   */
  export interface IClock {
    /*
     * First film second, step zero.
     */
    start: number;

    /*
     * Intervals in the window.
     */
    count: number;

    /*
     * Intervals per second.
     */
    rate: number;
  }

  /*
   * The profile segment carrying a rig bone: its own, or its nearest
   * ancestor's.
   * Parameter body: The body, for its rig's parents.
   * Parameter profile: The profile whose segments carry the bone.
   * Returns: Of the rig bone, the segment's bone; the rig's root when no
   * ancestor carries one.
   */
  export function prepareCarrier(
    body: IAutoMovieMotionHumanBody,
    profile: IAutoMoviePhysicalProfile,
  ): (bone: AutoMovieHumanoidBone) => AutoMovieHumanoidBone {
    const segments: readonly (number | undefined)[] = places(profile);
    return (bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone => {
      let index: number = AutoMovieEngineBoneIndex[bone];
      let at: IAutoMovieBone = body.bones[index]!;
      while (segments[index] === undefined && at.parent !== null) {
        index = AutoMovieEngineBoneIndex[at.parent];
        at = body.bones[index]!;
      }
      return at.bone;
    };
  }

  /*
   * By the bone's index, the place of its segment in a profile; none for a bone
   * without one.
   */
  export function places(
    profile: IAutoMoviePhysicalProfile,
  ): readonly (number | undefined)[] {
    const out: (number | undefined)[] = [];
    profile.segments.forEach(
      ({ bone }: IAutoMoviePhysicalSegment, i: number): void => {
        out[AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone]] = i;
      },
    );
    return out;
  }
}

/*
 * One impulse on its performer, at its step.
 */
function struck(
  impulse: IAutoMovieMotionHumanImpulse,
  { body, bones }: IHumanSimulationMember,
  carrier: ReturnType<typeof placeHumanSimulationImpulses.prepareCarrier>,
  step: number,
): IAutoMoviePhysicalSimulationInput.IInput["impulses"][number] {
  const site: IAutoMovieMotionHumanImpulse["at"] = impulse.at;
  const bone: AutoMovieHumanoidBone =
    site.type === "region"
      ? body.surfaces.regions[site.region].bone
      : site.bone;
  const frame: IAutoMovieResolvedBone =
    bones[step - 1]![AutoMovieEngineBoneIndex[bone]]!;
  const point: IAutoMovieVector3 =
    site.type === "region"
      ? AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          body.surfaces.regions[site.region],
        )(frame).point
      : AutoMovieEngineVector3.add(
          frame.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            frame.worldRotation,
            site.point,
          ),
        );
  return {
    step,
    body: impulse.subject,
    bone: carrier(bone),
    impulse: { ...impulse.impulse },
    point,
  };
}
