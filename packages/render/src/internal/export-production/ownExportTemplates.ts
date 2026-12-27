import type { IAutoMovieExportSource } from "@automovie/interface";

import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";

/**
 * Own the models prepared while a generation is pinned. A caller's ready
 * target stays outside this collection. Release the generation last, even
 * after a failed preparation or a failed model disposal.
 */
export function ownExportTemplates(
  generation: Pick<IAutoMovieExportSource.IGeneration, "release">,
  templates: Iterable<Pick<IAutoMovieRenderPreparedModel, "dispose">>,
): () => void {
  return restoreSceneRenderModeOnce((): void => {
    const actions: (() => void)[] = [];
    for (const template of templates)
      actions.push((): void => template.dispose(true));
    actions.push((): void => generation.release());
    restoreRenderModeState(actions);
  });
}
