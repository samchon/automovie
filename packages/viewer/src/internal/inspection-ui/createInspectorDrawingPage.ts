import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";

/**
 * Copy pictures from the canvas they are drawn on to a canvas of the page, pixel
 * for pixel.
 *
 * @param canvas The canvas on the page.
 * @param source The canvas drawn on. A picture lies in its lower left corner,
 *   where WebGL starts to count.
 * @throws {Error} When the browser gives the page's canvas no 2D context.
 */
export function createInspectorDrawingPage(
  canvas: IDrawingPageCanvas,
  source: CanvasImageSource & { readonly height: number },
): IAutoMovieViewerInspectorSceneHost.IPage {
  const context: IDrawingPageContext | null = canvas.getContext("2d");
  if (context === null)
    throw new Error(
      "The inspector's canvas gives no 2D context to show pictures with.",
    );
  return {
    open: ({ width, height }: AutoMovieViewerDisplay.IDrawingExtent): void => {
      canvas.width = width;
      canvas.height = height;
    },
    place: ({
      x,
      y,
      width,
      height,
    }: IAutoMovieViewerInspectorSceneHost.IArea): void => {
      // A picture with an alpha replaces the one before it.
      context.clearRect(x, y, width, height);
      context.drawImage(
        source,
        0,
        source.height - height,
        width,
        height,
        x,
        y,
        width,
        height,
      );
    },
  };
}

/** The part of a page's canvas pictures are copied to. */
interface IDrawingPageCanvas {
  /** Width of its pixels. */
  width: number;

  /** Height of its pixels. */
  height: number;

  /** Its 2D context, or null when it has another kind. */
  getContext(kind: "2d"): IDrawingPageContext | null;
}

/** The part of a 2D context a copy needs. */
type IDrawingPageContext = Pick<
  CanvasRenderingContext2D,
  "clearRect" | "drawImage"
>;
