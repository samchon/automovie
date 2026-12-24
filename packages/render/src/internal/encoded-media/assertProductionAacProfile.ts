import type { IAutoMovieProductionAudioProbe } from "@automovie/interface";

import { compareProductionAacProfile } from "./compareProductionAacProfile";
import { refuseProfileFinding } from "./refuseProfileFinding";

/** Refuse a probed audio track by its first difference of {@link compareProductionAacProfile}. */
export function assertProductionAacProfile(
  actual: IAutoMovieProductionAudioProbe,
): void {
  refuseProfileFinding(compareProductionAacProfile(actual));
}
