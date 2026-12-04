import type { IAutoMovieCaptionEntry, IAutoMovieCaptionSidecar } from "@automovie/interface";

/**
 * Clip a sidecar to a frame window and rebase its entries to chunk-local
 * frame indices. Invalid or uncovered starts still throw.
 *
 * @param sidecar The whole-render caption sidecar.
 * @param frameStart The inclusive start frame.
 * @param frameEnd The exclusive end frame.
 * @returns The clipped sidecar for that chunk.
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

  const end: number = clampWindowEnd(frameEnd, sidecar.frameCount);
  const entries: IAutoMovieCaptionEntry[] = [];
  for (
    let index: number = firstSpanEndingAfter(sidecar.entries, frameStart);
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
    entries,
  };
}

/*
 * The window's exclusive end, clamped to the sidecar's frame count.
 */
function clampWindowEnd(frameEnd: number, frameCount: number): number {
  return frameEnd < frameCount ? frameEnd : frameCount;
}

/*
 * Index of the first span whose exclusive end exceeds `frame`, by bisection.
 */
function firstSpanEndingAfter(
  entries: readonly IAutoMovieCaptionEntry[],
  frame: number,
): number {
  let low: number = 0;
  let high: number = entries.length;
  while (low < high) {
    const middle: number = (low + high) >>> 1;
    if (entries[middle]!.frameEnd > frame) high = middle;
    else low = middle + 1;
  }
  return low;
}
