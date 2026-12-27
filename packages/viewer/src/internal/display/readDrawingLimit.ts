import type { IDrawingContext } from "./IDrawingContext";

/**
 * Largest side of a picture the graphics device draws, stores and shows whole,
 * in pixels.
 */
export function readDrawingLimit(context: IDrawingContext): number {
  const viewport: ArrayLike<number> | null = context.getParameter(
    context.MAX_VIEWPORT_DIMS,
  ) as ArrayLike<number> | null;
  // A lost context answers null, and draws nothing until it is restored.
  return Math.min(
    Number(context.getParameter(context.MAX_TEXTURE_SIZE) ?? 0),
    Number(context.getParameter(context.MAX_RENDERBUFFER_SIZE) ?? 0),
    viewport?.[0] ?? 0,
    viewport?.[1] ?? 0,
  );
}
