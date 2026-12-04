import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { humanTraceSurfaces } from "../../compose/internal/humanTraceSurfaces";

/*
 * The tracing part's contact windows on a site frame's entity, one over
 * each stretch the path lies on the surface (action seconds), no load: a
 * path lies on a surface without bearing the body. A stretch of no length
 * opens none.
 */
export function prepareHumanTraceContacts(
  frame: IAutoMovieMotionFrameTarget,
  part: `${AutoMovieHumanSide}Hand` | `${AutoMovieHumanSide}Foot`,
): (
  spans: readonly humanTraceSurfaces.ISpan[],
  duration: number,
) => IAutoMovieMotionHumanContactWindow[] {
  if (frame.type !== "site" || frame.entity === undefined)
    return (): IAutoMovieMotionHumanContactWindow[] => [];
  const subject: string = frame.entity;
  return (
    spans: readonly humanTraceSurfaces.ISpan[],
    duration: number,
  ): IAutoMovieMotionHumanContactWindow[] =>
    spans
      .filter(({ start, end }: humanTraceSurfaces.ISpan): boolean => end > start)
      .map(
        ({
          start,
          end,
        }: humanTraceSurfaces.ISpan): IAutoMovieMotionHumanContactWindow => ({
          kind: "bear",
          part,
          load: 0,
          support: { kind: "prop", subject },
          start: start / duration,
          end: end / duration,
        }),
      );
}
