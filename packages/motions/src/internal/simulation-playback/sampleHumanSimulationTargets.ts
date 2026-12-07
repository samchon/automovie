import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IClock } from "./place-human-simulation-impulses/IClock";
import { prepareAdmitHumanSimulationTargets } from "./prepareAdmitHumanSimulationTargets";
import type { IResult } from "./sample-human-simulation-targets/IResult";
import { prepareSampledBones } from "./sample-human-simulation-targets/prepareSampledBones";
import { weldHumanSimulationProfile } from "./weldHumanSimulationProfile";

/** Sample welded target bones and retain only the site frames used by impulses. */
export function sampleHumanSimulationTargets(
  displayed: IAutoMovieMotionHumanPerformance.IDisplayedPerformer,
  demands: ReadonlyMap<number, ReadonlySet<AutoMovieHumanoidBone>>,
  { start, count, rate }: IClock,
): IResult {
  const { profile, riders }: ReturnType<typeof weldHumanSimulationProfile> =
    weldHumanSimulationProfile(displayed.body.profile);
  const admit: ReturnType<typeof prepareAdmitHumanSimulationTargets> =
    prepareAdmitHumanSimulationTargets(profile);
  const bonesAt: (step: number) => IAutoMovieResolvedBones =
    prepareSampledBones(displayed, profile, demands, start, rate);
  const impulseFrames: IAutoMovieResolvedBones[] = [];
  const targets: IResult["targets"] = Array.from(
    { length: count + 1 },
    (_: unknown, step: number): IResult["targets"][number] => {
      const bones: IAutoMovieResolvedBones = bonesAt(step);
      const sites: ReadonlySet<AutoMovieHumanoidBone> | undefined =
        demands.get(step);
      if (sites !== undefined) {
        const frames: (IAutoMovieResolvedBone | undefined)[] = [];
        for (const bone of sites) {
          const i: number = AutoMovieEngineBoneIndex[bone];
          frames[i] = bones[i];
        }
        impulseFrames[step] = frames;
      }
      return admit(bones);
    },
  );
  return { profile, riders, targets, impulseFrames };
}
