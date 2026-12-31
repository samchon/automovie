import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import type { IPreparedRenderPasses } from "./IPreparedRenderPasses";
import { prepareRenderPasses } from "./prepareRenderPasses";

/**
 * The pass of an id among the built-in ones and a subject's own.
 *
 * @throws When there is none, with every id there is.
 */
export function findRenderPass(
  id: string,
  own?: readonly IAutoMovieRenderPass[],
): IAutoMovieRenderPass {
  const { passes, positions }: IPreparedRenderPasses = prepareRenderPasses(own);
  const at: number | undefined = positions.get(id);
  if (at === undefined)
    throw new Error(
      `Inspection shade "${id}" is not one of ${passes.map((pass: IAutoMovieRenderPass): string => pass.id).join(", ")}`,
    );
  return passes[at]!;
}
