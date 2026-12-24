import type { IAutoMovieRigBreaking } from "@automovie/interface";

import type { ILooseBreaks } from "./ILooseBreaks";

/** Read what a joint or a loop of a rig bears, or `null` when nothing is stated. */
export function readBreaks(
  stated: IAutoMovieRigBreaking | undefined,
): ILooseBreaks | null {
  return stated
    ? { force: stated.force ?? Infinity, moment: stated.moment ?? Infinity }
    : null;
}
