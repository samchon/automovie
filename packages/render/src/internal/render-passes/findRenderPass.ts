import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { listRenderPasses } from "./listRenderPasses";

/**
 * The pass of an id among the built-in ones and a subject's own.
 *
 * @throws When there is none, with every id there is.
 */
export function findRenderPass(
  id: string,
  own?: readonly IAutoMovieRenderPass[],
): IAutoMovieRenderPass {
  const passes: readonly IAutoMovieRenderPass[] = listRenderPasses(own);
  const found: IAutoMovieRenderPass | undefined = passes.find(
    (pass: IAutoMovieRenderPass): boolean => pass.id === id,
  );
  if (found === undefined)
    throw new Error(
      `Inspection shade "${id}" is not one of ${passes.map((pass: IAutoMovieRenderPass): string => pass.id).join(", ")}`,
    );
  return found;
}
