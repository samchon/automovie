import type { IAutoMovieMotionHumanPerformance, IAutoMoviePhysicalProfile, AutoMovieHumanoidBone, IAutoMovieResolvedBones } from "@automovie/interface";
import { AutoMovieEngineBoneIndex, AutoMovieEngineText } from "@automovie/engine";

import type { IBonesAt } from "./IBonesAt";

/** Bind one display reader per demanded bone set before sampling the grid. */
export function prepareSampledBones(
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
