import type { IAutoMovieRenderAllocations } from "@automovie/render";

/**
 * The renderer creates empty textures directly on the shared context before
 * any scene can draw. Its material manager never sees or deletes them.
 * Take only those created during this synchronous constructor.
 */
export function ownOpeningTextures(
  gl: Pick<WebGL2RenderingContext, "deleteTexture">,
  allocations: IAutoMovieRenderAllocations,
): { finish(): () => void } {
  const existing = new Set(allocations.list().map(({ handle }) => handle));
  return {
    finish(): () => void {
      const owned = new Set(allocations.list()
        .filter(({ type, handle }) => type === "texture" && !existing.has(handle))
        .map(({ handle }) => handle));
      return (): void => {
        if (!owned.size) return;
        // Disposal or context loss may already have retired some handles.
        for (const { handle } of allocations.list())
          if (owned.has(handle)) gl.deleteTexture(handle as WebGLTexture);
        owned.clear();
      };
    },
  };
}
