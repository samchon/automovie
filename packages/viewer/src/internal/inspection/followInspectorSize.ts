import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import type { IInspectorLive } from "./IInspectorLive";

/**
 * Follow the host's drawing size: when every side and the pixel ratio are
 * positive and finite and differ from the size the renderer has, resize the
 * renderer's drawing buffer, leaving the canvas's layout to the page, and mark
 * the mount for a redraw.
 * Returns: Whether the size can be drawn at.
 */
export function followInspectorSize(
  now: IFollowInspectorSizeMount,
  size: IAutoMovieViewerInspectorSceneHost.ISize,
): boolean {
  const drawable: boolean = [size.width, size.height, size.pixelRatio].every(
    (value: number): boolean => value > 0,
  );
  if (
    drawable &&
    (now.size === undefined ||
      now.size.width !== size.width ||
      now.size.height !== size.height ||
      now.size.pixelRatio !== size.pixelRatio)
  ) {
    now.renderer.setPixelRatio(size.pixelRatio);
    now.renderer.setSize(size.width, size.height, false);
    now.size = size;
    now.dirty = true;
  }
  return drawable;
}

/** The part of a mount `followInspectorSize` reads and keeps. */
interface IFollowInspectorSizeMount extends Pick<
  IInspectorLive,
  "size" | "dirty"
> {
  /** The renderer whose drawing buffer follows the size. */
  readonly renderer: Pick<
    IAutoMovieViewerInspectorSceneHost.IRenderer,
    "setPixelRatio" | "setSize"
  >;
}
