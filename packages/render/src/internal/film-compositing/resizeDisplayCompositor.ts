import { admitDisplayCompositorSize } from "./admitDisplayCompositorSize";
import { assertDisplayCompositorOpen } from "./assertDisplayCompositorOpen";
import type { IDisplayCompositor } from "./IDisplayCompositor";

/**
 * Resize the compositor's owned copies only; drawing-buffer pixels remain the
 * source unit. The new extent publishes only after every old copy retires. A
 * failed retirement closes the compositor, keeps its old extent and the
 * cause, and retires the remaining quad resources once each, without retries.
 */
export function resizeDisplayCompositor(
  compositor: IDisplayCompositor,
  width: number,
  height: number,
): void {
  assertDisplayCompositorOpen(compositor);
  admitDisplayCompositorSize(width, height);
  if (compositor.width === width && compositor.height === height) return;
  compositor.resizing = new Error("Display-copy retirement is still running.");
  try {
    const failures: unknown[] = [];
    for (const texture of [...compositor.sources, compositor.backing]) {
      try {
        texture.dispose();
      } catch (error) {
        failures.push(error);
      }
    }
    if (failures.length !== 0) {
      compositor.disposed = true;
      for (const resource of [compositor.geometry, compositor.material]) {
        try {
          resource.dispose();
        } catch (error) {
          failures.push(error);
        }
      }
      const error: unknown =
        failures.length === 1
          ? failures[0]
          : new AggregateError(failures, "Display-copy resize disposal failed.");
      compositor.disposalFailure = { error };
      throw error;
    }
    compositor.width = width;
    compositor.height = height;
    for (const texture of [...compositor.sources, compositor.backing]) {
      texture.image = { width, height };
      texture.needsUpdate = true;
    }
  } finally {
    compositor.resizing = undefined;
  }
}
