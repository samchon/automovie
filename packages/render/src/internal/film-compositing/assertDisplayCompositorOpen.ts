import type { IDisplayCompositor } from "./IDisplayCompositor";

/**
 * Refuse a compositor whose copies are retiring or that is closed, so a
 * closed compositor cannot recreate allocations under a completed
 * retirement. A compositor whose disposal failed throws that failure again.
 */
export function assertDisplayCompositorOpen(
  compositor: Pick<IDisplayCompositor, "resizing" | "disposed" | "disposalFailure">,
): void {
  if (compositor.resizing !== undefined) throw compositor.resizing;
  if (!compositor.disposed) return;
  if (compositor.disposalFailure !== undefined)
    throw compositor.disposalFailure.error;
  throw new Error("This display compositor is disposed.");
}
