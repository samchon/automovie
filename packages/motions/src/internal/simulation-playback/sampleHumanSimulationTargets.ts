import { AutoMovieEngineBoneIndex, AutoMovieEngineText } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformance,
  IAutoMoviePhysicalProfile,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IClock } from "./place-human-simulation-impulses/IClock";
import { prepareAdmitHumanSimulationTargets } from "./prepareAdmitHumanSimulationTargets";
import type { IResult } from "./sample-human-simulation-targets/IResult";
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

/** Bind one display reader per demanded bone set before sampling the grid. */
function prepareSampledBones(
  displayed: IAutoMovieMotionHumanPerformance.IDisplayedPerformer,
  profile: IAutoMoviePhysicalProfile,
  demands: ReadonlyMap<number, ReadonlySet<AutoMovieHumanoidBone>>,
  start: number,
  rate: number,
): (step: number) => IAutoMovieResolvedBones {
  const names: Set<string> = new Set(
    profile.segments.map(({ bone }): string => bone),
  );
  for (const { parent, child } of profile.joints) {
    names.add(parent);
    names.add(child);
  }
  const whole: number = displayed.body.bones.length;
  if (
    names.size >= whole ||
    [...names].some(
      (bone: string): boolean => !Object.hasOwn(AutoMovieEngineBoneIndex, bone),
    )
  ) {
    const allAt: IBonesAt = displayed.prepareBones();
    return (step: number): IAutoMovieResolvedBones => allAt(start + step / rate);
  }
  const required: readonly AutoMovieHumanoidBone[] = [
    ...names,
  ] as AutoMovieHumanoidBone[];
  const ordinary: IBonesAt = displayed.prepareBones(required);
  const readers: Map<string, IBonesAt> = new Map();
  const byStep: Map<number, IBonesAt> = new Map();
  let allAt: IBonesAt | undefined;
  for (const [step, sites] of demands) {
    const extras: AutoMovieHumanoidBone[] = [...sites]
      .filter((bone: AutoMovieHumanoidBone): boolean => !names.has(bone))
      .sort(AutoMovieEngineText.compareCodeUnits);
    if (extras.length === 0) continue;
    const key: string = extras.join(" ");
    let read: IBonesAt | undefined = readers.get(key);
    if (read === undefined) {
      read =
        names.size + extras.length >= whole
          ? (allAt ??= displayed.prepareBones())
          : displayed.prepareBones([...required, ...extras]);
      readers.set(key, read);
    }
    byStep.set(step, read);
  }
  return (step: number): IAutoMovieResolvedBones =>
    (byStep.get(step) ?? ordinary)(start + step / rate);
}

type IBonesAt = ReturnType<
  IAutoMovieMotionHumanPerformance.IDisplayedPerformer["prepareBones"]
>;
