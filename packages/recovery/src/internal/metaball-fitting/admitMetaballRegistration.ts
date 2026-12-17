import type { IAutoMovieRecoveryRegistration } from "@automovie/interface";

/** Snapshot the declared source registration without applying it again. */
export function admitMetaballRegistration(
  source: string,
  registration: IAutoMovieRecoveryRegistration,
  ids: string[],
): IAutoMovieRecoveryRegistration {
  const { units, handedness, frame, componentPolicy, sourceToRegistered,
    evaluatedPose, uncertainty } = registration;
  if (!source.trim() || !frame.trim() || !evaluatedPose.trim() ||
      !ids.length || ids.some((id: string): boolean => !id.trim()) || new Set(ids).size !== ids.length)
    throw new RangeError("Invalid registration or duplicate component ID.");
  return {
    units,
    handedness,
    frame,
    componentPolicy,
    evaluatedPose,
    sourceToRegistered: [...sourceToRegistered],
    uncertainty: uncertainty.slice(),
  };
}
