import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";

/** The smallest box holding two boxes, either of which may be absent. */
export function uniteSubjectBounds(
  a: IAutoMovieRenderViewerSubjectBounds | null,
  b: IAutoMovieRenderViewerSubjectBounds | null,
): IAutoMovieRenderViewerSubjectBounds | null {
  if (a === null || b === null) return a ?? b;
  return {
    min: {
      x: Math.min(a.min.x, b.min.x),
      y: Math.min(a.min.y, b.min.y),
      z: Math.min(a.min.z, b.min.z),
    },
    max: {
      x: Math.max(a.max.x, b.max.x),
      y: Math.max(a.max.y, b.max.y),
      z: Math.max(a.max.z, b.max.z),
    },
  };
}
