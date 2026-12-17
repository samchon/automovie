import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

/**
 * The action a finding lies in, as its message names it.
 */
export function humanVerdictFindingPlace(
  finding: IAutoMovieMotionHumanVerdicts.IFinding,
): string {
  return finding.act === "" ? "" : `.${finding.act}#${finding.instance}`;
}
