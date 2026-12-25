import type { IDrawingContext } from "./IDrawingContext";

/**
 * Largest side of a picture the graphics device draws, stores and shows whole,
 * in pixels.
 */
export function readDrawingLimit(context: IDrawingContext): number {
  const viewport: ArrayLike<number> | null = context.getParameter(
    context.MAX_VIEWPORT_DIMS,
  ) as ArrayLike<number> | null;
  return Math.min(
    finite(context.getParameter(context.MAX_TEXTURE_SIZE)),
    finite(context.getParameter(context.MAX_RENDERBUFFER_SIZE)),
    // A lost context answers null, and draws nothing until it is restored.
    finite(viewport?.[0] ?? 0),
    finite(viewport?.[1] ?? 0),
  );
}

function finite(value: unknown): number {
  const count: number = Number(value);
  return Number.isFinite(count) ? count : 0;
}
