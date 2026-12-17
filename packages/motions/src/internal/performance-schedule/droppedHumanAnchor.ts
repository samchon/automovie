import type { IAutoMovieMotionError } from "@automovie/interface";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";

/** An authored cue went missing because an earlier producer could not run. */
export function droppedHumanAnchor(
  anchor: string,
  cause: IAutoMovieMotionError.IDroppedAction,
  where: Partial<Pick<IAutoMovieMotionError, "performer" | "act" | "instance">> = {},
): IAutoMovieMotionError {
  const producer = `${cause.performer}.${cause.act}#${cause.instance}`;
  return {
    ...toHumanMotionError({
      ...where,
      kind: "participant",
      axis: "of",
      value: anchor,
      reason: `anchor ${anchor} is unavailable because ${producer} was refused`,
      fix: `repair ${producer} before using ${anchor}`,
    }),
    causedBy: cause,
  };
}
