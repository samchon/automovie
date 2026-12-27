import type { IAutoMovieRenderSoftPropFrame } from "@automovie/interface";

import type { IAutoMovieRenderDrawnSource } from "../../film/IAutoMovieRenderDrawnSource";
import type { IAutoMovieRenderSceneSoftProps } from "../../scene/assembly/IAutoMovieRenderSceneSoftProps";
import { buildSceneSoftProps } from "../soft-surface/buildSceneSoftProps";

/** Draw the soft surfaces that a reader gives for each placement. */
export function mountSoftPropSource(
  stage: Pick<IAutoMovieRenderDrawnSource.IStage, "scene">,
  read: (
    placed: IAutoMovieRenderDrawnSource.IPlacement,
  ) => readonly IAutoMovieRenderSoftPropFrame[],
): IAutoMovieRenderDrawnSource.IMounted {
  const props: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(
    stage.scene,
  );
  return {
    update: (placed): void => props.update(read(placed)),
    dispose: props.dispose,
  };
}
