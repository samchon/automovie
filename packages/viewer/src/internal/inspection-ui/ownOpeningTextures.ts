import type { IAutoMovieRenderAllocations } from "@automovie/render";

import { releaseInspectorSteps } from "../inspection/releaseInspectorSteps";

/**
 * Three creates empty textures outside its material manager in the constructor
 * and again when restoring the context. Bracket its synchronous restore listener
 * with the same two readings, even when other renderers use this canvas.
 */
export function ownOpeningTextures(
  gl: Pick<WebGL2RenderingContext, "deleteTexture">,
  allocations: IAutoMovieRenderAllocations,
  canvas: EventTarget,
): { finish(): () => void } {
  const owned = new Set<object>();
  const existing = new Set<object>();
  function begin(): void {
    existing.clear();
    for (const { handle } of allocations.list()) existing.add(handle);
  }
  function end(): void {
    for (const { type, handle } of allocations.list())
      if (type === "texture" && !existing.has(handle)) owned.add(handle);
    existing.clear();
  }
  function lost(): void {
    existing.clear();
    owned.clear();
  }
  begin();
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", begin);
  return {
    finish(): () => void {
      end();
      canvas.addEventListener("webglcontextrestored", end);
      return (): void => {
        const steps: (() => void)[] = [
          (): void => canvas.removeEventListener("webglcontextlost", lost),
          (): void => canvas.removeEventListener("webglcontextrestored", begin),
          (): void => canvas.removeEventListener("webglcontextrestored", end),
        ];
        if (owned.size) {
          const retained: Set<object> = new Set(owned);
          owned.clear();
          try {
            for (const { handle } of allocations.list())
              if (retained.has(handle))
                steps.push((): void => gl.deleteTexture(handle as WebGLTexture));
          } catch (error) {
            steps.push((): void => {
              throw error;
            });
          }
        }
        releaseInspectorSteps(steps);
      };
    },
  };
}
