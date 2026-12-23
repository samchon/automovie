import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";

/** Whether a host gives the same room as before. */
export function equalsInspectorSize(
  before: IAutoMovieViewerInspectorSceneHost.ISize | undefined,
  size: IAutoMovieViewerInspectorSceneHost.ISize,
): boolean {
  return (
    before !== undefined &&
    before.width === size.width &&
    before.height === size.height &&
    before.pixelRatio === size.pixelRatio &&
    before.caption === size.caption
  );
}
