import type { IDisplayCompositor } from "./IDisplayCompositor";

/**
 * Release only the compositor's own textures, geometry and material, once.
 * A closed compositor refuses resizing and rendering; a repeated disposal
 * keeps the first one's success or failure and never retries a release.
 */
export function disposeDisplayCompositor(compositor: IDisplayCompositor): void {
  if (compositor.resizing !== undefined) throw compositor.resizing;
  if (compositor.disposed) {
    if (compositor.disposalFailure !== undefined)
      throw compositor.disposalFailure.error;
    return;
  }
  compositor.disposed = true;
  const failures: unknown[] = [];
  for (const resource of [
    ...compositor.sources,
    compositor.backing,
    compositor.geometry,
    compositor.material,
  ]) {
    try {
      resource.dispose();
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length !== 0) {
    const error: unknown =
      failures.length === 1
        ? failures[0]
        : new AggregateError(
            failures,
            "Display compositor resource disposal failed.",
          );
    compositor.disposalFailure = { error };
    throw error;
  }
}
