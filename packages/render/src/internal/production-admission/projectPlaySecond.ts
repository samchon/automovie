import type {
  IAutoMovieMotionInterval,
  IAutoMovieProductionReader,
} from "@automovie/interface";

/**
 * Where one second of a play's own clock is seen, or `null` where the cut leaves it out.
 *
 * An interval without length has no projection, so the second is read as an end of the
 * part of the motion after it or before it.
 *
 * @param whole The interval of the whole motion.
 */
export function projectPlaySecond(
  production: Pick<IAutoMovieProductionReader, "project">,
  entryId: string,
  whole: IAutoMovieMotionInterval,
  second: number,
): number | null {
  const after: IAutoMovieProductionReader.IProjection | null = production.project(
    entryId,
    { start: second, end: Math.max(second, whole.end) },
  ).value;
  if (after?.source.start === second) return after.start;
  const before: IAutoMovieProductionReader.IProjection | null = production.project(
    entryId,
    { start: Math.min(second, whole.start), end: second },
  ).value;
  return before?.source.end === second ? before.end : null;
}
