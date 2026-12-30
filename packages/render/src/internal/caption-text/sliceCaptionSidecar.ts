import type {
  IAutoMovieCaptionEntry,
  IAutoMovieCaptionSidecar,
} from "@automovie/interface";

import { firstCaptionSpanEndingAfter } from "./firstCaptionSpanEndingAfter";

/**
 * Clip the sidecar to a half-open frame interval and rebase to frame zero.
 *
 * Refuse empty intervals or starts outside coverage. Clamp the end to coverage.
 */
export function sliceCaptionSidecar(
  sidecar: IAutoMovieCaptionSidecar,
  frameStart: number,
  frameEnd: number,
): IAutoMovieCaptionSidecar {
  if (frameStart < 0)
    throw new Error(
      `frameStart must be a non-negative integer, but was ${frameStart}`,
    );
  if (frameEnd <= frameStart)
    throw new Error(
      `frameEnd must be an integer > frameStart, but was ${frameEnd}`,
    );
  if (frameStart >= sidecar.frameCount)
    throw new Error(
      `frameStart ${frameStart} is at or beyond the sidecar's ${sidecar.frameCount} frames; the render window exceeds caption coverage`,
    );

  // The window's exclusive end, clamped to the sidecar's frame count.
  const end: number = Math.min(frameEnd, sidecar.frameCount);
  const entries: IAutoMovieCaptionEntry[] = [];
  for (
    let index: number = firstCaptionSpanEndingAfter(
      sidecar.entries,
      frameStart,
    );
    index < sidecar.entries.length && sidecar.entries[index]!.frameStart < end;
    ++index
  ) {
    const entry: IAutoMovieCaptionEntry = sidecar.entries[index]!;
    entries.push({
      ...entry,
      frameStart: Math.max(entry.frameStart, frameStart) - frameStart,
      frameEnd: Math.min(entry.frameEnd, end) - frameStart,
    });
  }
  return {
    target: sidecar.target,
    fps: sidecar.fps,
    frameCount: end - frameStart,
    ...(sidecar.scheduleFindings?.length && {
      scheduleFindings: structuredClone(sidecar.scheduleFindings),
    }),
    entries,
  };
}
