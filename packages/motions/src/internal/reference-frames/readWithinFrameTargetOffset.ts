import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetWithin,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { IDENTITY } from "./IDENTITY";
import { readFrameTargetAffordance } from "./readFrameTargetAffordance";

/** Go into a socket against its +Y, by the stated depth or the socket's own. */
export function readWithinFrameTargetOffset(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop" | "subject">,
  target: IAutoMovieMotionFrameTargetWithin,
): IAutoMovieResult<IAutoMovieMotionFrameTargetOffset, IAutoMovieMotionError, null> {
  const mouth: IAutoMovieMotionFrameTarget = target.of;
  const depth: IAutoMovieResult<number, IAutoMovieMotionError, null> =
    target.depth !== undefined
      ? admitHumanNumericRange("target.depth", target.depth, {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "m",
          open: "minimum",
        })
      : mouth.type === "site"
        ? ownDepth(mouth)
        : refuseHumanMotion({
            kind: "parameter",
            axis: "target.depth",
            value: target.depth,
            performer: context.subject,
            reason: "the mouth is not a socket's own site, so no depth is declared for it",
            fix: "state the depth, or name the socket's site",
          });
  return depth.success
    ? {
        ...depth,
        value: {
          type: "offset",
          of: mouth,
          transform: {
            position: { x: 0, y: -depth.value, z: 0 },
            rotation: IDENTITY,
          },
        },
      }
    : depth;

  function ownDepth(
    site: Extract<IAutoMovieMotionFrameTarget, { type: "site" }>,
  ): IAutoMovieResult<number, IAutoMovieMotionError, null> {
    const socket: ReturnType<typeof readFrameTargetAffordance<"depth">> =
      readFrameTargetAffordance(context, site, "depth");
    return socket.success ? { ...socket, value: socket.value.depth } : socket;
  }
}
