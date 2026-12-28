import {
  AutoMovieRenderPass,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderPass,
} from "@automovie/render";

/**
 * Index a subject's render passes once by id so per-frame lookups avoid
 * rebuilding the pass list.
 */
export function prepareInspectorPasses(
  passes: IAutoMovieRenderDrawScene["passes"],
): {
  readonly defaultPass: IAutoMovieRenderPass;
  readonly byId: ReadonlyMap<string, IAutoMovieRenderPass>;
} {
  const listed: readonly IAutoMovieRenderPass[] = AutoMovieRenderPass.list(passes);
  const byId: Map<string, IAutoMovieRenderPass> = new Map();
  for (const pass of listed) byId.set(pass.id, pass);
  return {
    defaultPass: listed[0]!,
    byId,
  };
}
