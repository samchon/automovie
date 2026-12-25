import type * as THREE from "three";

import type { AutoMovieRenderFilmResponseStage } from "../../scene/lighting/AutoMovieRenderFilmResponseStage";
import { withFilmSample } from "../environment-lighting/withFilmSample";
import { withPanelSample } from "../environment-lighting/withPanelSample";
import type { IFilmHaze } from "../volumetric-lighting/IFilmHaze";
import { applyFilmMediumPass } from "../volumetric-lighting/applyFilmMediumPass";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import { addFilmSample } from "./addFilmSample";
import { prepareFilmResponseTargets } from "./prepareFilmResponseTargets";

/**
 * Render sample `index` of `count` sub-frame samples of one second, placed by
 * the caller in sample order, and add it to the running average that
 * {@link drawFilmResponseStage} with `accumulated: true` then responds to. The
 * sum itself is `addFilmSample`'s.
 */
export function accumulateFilmResponseSample(
  stage: IFilmResponseStage,
  props: Omit<
    AutoMovieRenderFilmResponseStage.IDrawProps,
    "optics" | "accumulated"
  > &
    AutoMovieRenderFilmResponseStage.IAccumulationSample,
): void {
  const linear: THREE.WebGLRenderTarget = prepareFilmResponseTargets(
    stage,
    props.width,
    props.height,
    props.optics,
  ).linear;
  withFilmSample(props.index, (): void =>
    withPanelSample(props.scene, props.index, props.count, (): void =>
      addFilmSample(stage.sum, {
        ...props,
        linear,
        march: (): IFilmHaze | null =>
          applyFilmMediumPass(stage.medium, { ...props, linear }),
      }),
    ),
  );
}
