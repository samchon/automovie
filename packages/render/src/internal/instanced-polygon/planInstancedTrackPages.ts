import type { IInstancedPolygonTrack } from "./IInstancedPolygonTrack";
import type { IInstancedTrackPagePlan } from "./IInstancedTrackPagePlan";
import type { IInstancedTrackPagingPlan } from "./IInstancedTrackPagingPlan";

/**
 * Plan RGBA32F texture dimensions and time-window pages for a cohort of
 * individually performed actor tracks.
 *
 * Follows the power-aligned RGBA32F 2D texture sizing of
 * `three.js/src/objects/Skeleton.js:computeBoneTexture` and
 * `three.js/src/objects/BatchedMesh.js:_initMatricesTexture`: each row occupies
 * 2 RGBA32F texels (32 bytes), width stays an even number up to
 * `maxTextureSize`, and takes exceeding one texture's height or byte budget
 * split into consecutive pages that overlap by one boundary frame so
 * interpolation across page transitions never reads out of bounds. A page over the
 * byte budget holds the two frames that a blend needs.
 */
export function planInstancedTrackPages(
  tracks: readonly IInstancedPolygonTrack[],
  maxTextureSize: number = 4096,
  maxPageBytes: number = 64 * 1024 * 1024,
): IInstancedTrackPagingPlan {
  if (tracks.length === 0)
    throw new Error("planInstancedTrackPages requires at least one track.");
  const maxWidth: number = Math.max(2, Math.floor(maxTextureSize / 2) * 2);
  const maxTexelsBySize: number = maxWidth * maxTextureSize;

  let maxFrames: number = 1;
  let texelsPerFrame: number = 0;
  let actorSeconds: number = 0;
  for (const track of tracks) {
    if (track.frames < 1)
      throw new Error("Instanced polygon track requires at least one frame.");
    if (track.offsets.length < 1)
      throw new Error("Instanced polygon track requires at least one sample offset.");
    maxFrames = Math.max(maxFrames, track.frames);
    texelsPerFrame += track.offsets.length * (track.order.length + 1) * 2;
    const span: number =
      track.duration !== undefined
        ? Math.max(0, track.duration - track.start)
        : Math.max(1, track.frames - 1) / track.rate;
    actorSeconds += span > 0 ? span : 1 / track.rate;
  }

  // Two frames are blended, so a page holds both, even where they pass the budget.
  const maxPageTexels: number = Math.min(
    maxTexelsBySize,
    Math.max(
      Math.floor(maxPageBytes / 16),
      texelsPerFrame * Math.min(2, maxFrames),
    ),
  );
  const maxFramesPerPage: number = Math.floor(maxPageTexels / texelsPerFrame);
  if (maxFramesPerPage < 1 || (maxFrames > 1 && maxFramesPerPage < 2))
    throw new Error(
      `Instanced track cohort requires ${texelsPerFrame} texels/frame, and one texture holds ${maxPageTexels}.`,
    );

  const pages: IInstancedTrackPagePlan[] = [];
  let startFrame: number = 0;
  while (startFrame < maxFrames) {
    const endFrame: number = Math.min(
      maxFrames - 1,
      startFrame + maxFramesPerPage - 1,
    );
    const frameCount: number = endFrame - startFrame + 1;
    const actorBaseTexels: number[] = [];
    let pageTexels: number = 0;
    for (const track of tracks) {
      actorBaseTexels.push(pageTexels);
      const actorEnd: number = Math.min(track.frames - 1, endFrame);
      const actorStart: number = Math.min(actorEnd, startFrame);
      const actorFrames: number = actorEnd - actorStart + 1;
      pageTexels +=
        actorFrames * track.offsets.length * (track.order.length + 1) * 2;
    }
    const width: number =
      pageTexels <= maxWidth
        ? Math.max(2, Math.ceil(pageTexels / 2) * 2)
        : maxWidth;
    const height: number = Math.ceil(pageTexels / width);
    pages.push({
      page: pages.length,
      startFrame,
      endFrame,
      frameCount,
      width,
      height,
      bytes: width * height * 16,
      actorBaseTexels,
    });
    if (endFrame >= maxFrames - 1) break;
    // Overlap the seam frame so interpolation between endFrame and endFrame + 1
    // stays resident within the next page without cross-page reads.
    startFrame = endFrame;
  }

  const totalBytes: number = pages.reduce(
    (sum: number, page: IInstancedTrackPagePlan): number => sum + page.bytes,
    0,
  );
  return {
    maxTextureSize,
    maxPageBytes,
    texelsPerFrame,
    totalBytes,
    bytesPerActorSecond: actorSeconds > 0 ? totalBytes / actorSeconds : 0,
    pages,
  };
}
