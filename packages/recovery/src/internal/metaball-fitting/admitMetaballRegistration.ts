import type { IAutoMovieRecoveryRegistration } from "@automovie/interface";

/** Snapshot the declared source registration without applying it again. */
export function admitMetaballRegistration(
  source: string,
  registration: IAutoMovieRecoveryRegistration,
  ids: string[],
): IAutoMovieRecoveryRegistration {
  const { units, handedness, frame, componentPolicy, sourceToRegistered,
    evaluatedPose, uncertainty } = registration;
  if (units !== "mm" || handedness !== "right-handed" || componentPolicy !== "all-evaluated" ||
      !source.trim() || !frame.trim() || !evaluatedPose.trim() ||
      !ids.length || ids.some(id => !id.trim()) || new Set(ids).size !== ids.length ||
      !Array.isArray(sourceToRegistered) || sourceToRegistered.length !== 16 ||
      !sourceToRegistered.every(Number.isFinite) || !Array.isArray(uncertainty) ||
      uncertainty.some(value => typeof value !== "string"))
    throw new RangeError("Invalid registration or duplicate component ID.");
  return { units, handedness, frame, componentPolicy, evaluatedPose,
    sourceToRegistered: [...sourceToRegistered], uncertainty: uncertainty.slice() };
}
