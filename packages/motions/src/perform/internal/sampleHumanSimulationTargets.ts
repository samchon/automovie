import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanSimulationMember } from "../../internal/simulation-playback/IHumanSimulationMember";
import { prepareAdmitHumanSimulationTargets } from "../../internal/simulation-playback/prepareAdmitHumanSimulationTargets";
import { weldHumanSimulationProfile } from "./weldHumanSimulationProfile";

/*
 * One performer's sampled displayed bones as the solver takes them: the profile
 * the window solves, welded at its neutral pose (`weldHumanSimulationProfile`:
 * the hands with their fingers, the toes, and the neck with the head), and each
 * step's segment frames inside that profile's joints
 * (`prepareAdmitHumanSimulationTargets`).
 * Parameter body: The performer's body.
 * Parameter bones: The displayed bones at each step of the window.
 * Returns: The solved profile with the bones its colliders ride from, and the
 * targets by step.
 */
export function sampleHumanSimulationTargets(
  body: IAutoMovieMotionHumanBody,
  bones: readonly IAutoMovieResolvedBones[],
): sampleHumanSimulationTargets.IResult {
  const { profile, riders }: weldHumanSimulationProfile.IResult =
    weldHumanSimulationProfile(body.profile);
  return {
    profile,
    riders,
    targets: bones.map(prepareAdmitHumanSimulationTargets(profile)),
  };
}

/*
 * Companion types of sampleHumanSimulationTargets.
 */
export namespace sampleHumanSimulationTargets {
  /*
   * The profile a window solves for a performer and its targets.
   */
  export type IResult = Pick<
    IHumanSimulationMember,
    "profile" | "riders" | "targets"
  >;
}
