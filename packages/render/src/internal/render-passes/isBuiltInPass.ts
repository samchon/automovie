import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { RENDER_PASSES } from "./RENDER_PASSES";

/** Whether an id names a pass every subject has. */
export function isBuiltInPass(id: string): boolean {
  return RENDER_PASSES.some(
    (pass: IAutoMovieRenderPass): boolean => pass.id === id,
  );
}
