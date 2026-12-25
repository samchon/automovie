import type { IAutoMoviePlayback } from "@automovie/interface";

/**
 * Measure the window of a page that ends below the picture's column, with the
 * picture's place in it. What stands beside the picture may be longer; it
 * scrolls.
 *
 * @param canvas The canvas the pictures are shown on.
 */
export function measureInspectorPage(
  canvas: HTMLCanvasElement,
): IMeasuredInspectorPage {
  const view: Window = canvas.ownerDocument.defaultView ?? window;
  const column: Element = canvas.closest(".am-layout > *") ?? canvas;
  return {
    width: view.innerWidth,
    height: column.getBoundingClientRect().bottom + view.scrollY,
    picture: { width: canvas.clientWidth, height: canvas.clientHeight },
  };
}

/** A window and the picture in it, in CSS pixels. */
interface IMeasuredInspectorPage extends IAutoMoviePlayback.ISize {
  /** The picture's place. */
  readonly picture: IAutoMoviePlayback.ISize;
}
