import {
  AutoMovieRenderPass,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderPass,
} from "@automovie/render";

/**
 * The pass of an id among those of a subject, or undefined when it has none, as
 * for a request the scene is about to refuse.
 */
export function findInspectorPass(
  instance: Pick<IAutoMovieRenderDrawScene, "passes">,
  id: string,
  prepared?: ReadonlyMap<string, IAutoMovieRenderPass>,
): IAutoMovieRenderPass | undefined {
  if (prepared !== undefined) return prepared.get(id);
  return AutoMovieRenderPass.list(instance.passes).find(
    (pass: IAutoMovieRenderPass): boolean => pass.id === id,
  );
}
