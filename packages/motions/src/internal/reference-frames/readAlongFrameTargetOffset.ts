import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { IDENTITY } from "./IDENTITY";
import { readFrameTargetAffordance } from "./readFrameTargetAffordance";

/** Move from the middle of a long site toward its +X, by a share of its length. */
export function readAlongFrameTargetOffset(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop" | "subject">,
  { along, ...middle }: IAutoMovieMotionFrameTargetSite & { along: number },
): IAutoMovieResult<IAutoMovieMotionFrameTargetOffset, IAutoMovieMotionError, null> {
  const share: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "target.along",
    along,
    { kind: "range", minimum: -0.5, maximum: 0.5, unit: "" },
  );
  if (!share.success) return share;
  const site: ReturnType<typeof readFrameTargetAffordance<"length">> =
    readFrameTargetAffordance(context, middle, "length");
  return site.success
    ? {
        ...site,
        value: {
          type: "offset",
          of: middle,
          transform: {
            position: { x: share.value * site.value.length, y: 0, z: 0 },
            rotation: IDENTITY,
          },
        },
      }
    : site;
}
