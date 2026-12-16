import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareBoneDemands } from "../body-kinematics/prepareBoneDemands";
import type { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareReadHumanBones } from "../frame-composition/prepareReadHumanBones";
import {
  prepareHumanPerformancePoseOf,
} from "../human-performance-reading/prepareHumanPerformancePoseOf";
import type { IHumanSimulationReading } from "../simulation-playback/IHumanSimulationReading";
import { prepareShownHumanPlaybackPose } from "./prepareShownHumanPlaybackPose";

/** Project a demand directly unless a bake needs the complete base pose. */
export function prepareHumanPlaybackBoneDemand(
  state: IHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  windows: readonly IHumanSimulationReading[],
): IAutoMovieMotionHumanPerformance.IDisplayedPerformer["prepareBones"] {
  const { body, subject }: IAutoMovieMotionHumanPerformer = person.performer;
  const bind: typeof preparePoseBones = state.displayBones ??= prepareBoneDemands();
  const shown: ReturnType<typeof prepareShownHumanPlaybackPose> =
    prepareShownHumanPlaybackPose(windows, subject);
  if (shown === undefined)
    return (requested) => prepareReadHumanBones(person, requested, bind(body, requested));
  const base: (t: number) => IAutoMoviePose =
    prepareHumanPerformancePoseOf(person);
  return (requested?: readonly AutoMovieHumanoidBone[]) => {
    const bones: ReturnType<typeof preparePoseBones> = bind(
      body,
      requested,
    );
    return (t: number): IAutoMovieResolvedBones => bones(shown(t, base(t)));
  };
}
