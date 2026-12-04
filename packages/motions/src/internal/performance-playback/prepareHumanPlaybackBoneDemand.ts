import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HumanPerformanceRead } from "../../perform/internal/HumanPerformanceRead";
import type { HumanPerformanceSimulation } from "../../perform/internal/HumanPerformanceSimulation";
import { prepareReadHumanBones } from "../../perform/internal/prepareReadHumanFrame";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareShownHumanPlaybackPose } from "./prepareShownHumanPlaybackPose";

/** Project a demand directly unless a bake needs the complete base pose. */
export function prepareHumanPlaybackBoneDemand(
  person: IAutoMovieMotionHumanSegment.IPerson,
  windows: readonly HumanPerformanceSimulation.IReading[],
): IAutoMovieMotionHumanPerformance.IDisplayedPerformer["prepareBones"] {
  const { body, subject }: IAutoMovieMotionHumanPerformer = person.performer;
  const shown: ReturnType<typeof prepareShownHumanPlaybackPose> =
    prepareShownHumanPlaybackPose(windows, subject);
  if (shown === undefined)
    return (requested) => prepareReadHumanBones(person, requested);
  const base: (t: number) => IAutoMoviePose =
    HumanPerformanceRead.preparePoseOf(person);
  return (requested?: readonly AutoMovieHumanoidBone[]) => {
    const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      requested,
    );
    return (t: number): IAutoMovieResolvedBones => bones(shown(t, base(t)));
  };
}
