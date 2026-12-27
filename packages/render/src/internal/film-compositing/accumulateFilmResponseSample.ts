import type * as THREE from "three";

import type { AutoMovieRenderFilmResponseStage } from "../../scene/lighting/AutoMovieRenderFilmResponseStage";
import { withFilmSample } from "../environment-lighting/withFilmSample";
import { withPanelSample } from "../environment-lighting/withPanelSample";
import { listShownObjects } from "../scene-assembly/listShownObjects";
import type { IFilmHaze } from "../volumetric-lighting/IFilmHaze";
import { applyFilmMediumPass } from "../volumetric-lighting/applyFilmMediumPass";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { IFilmTargets } from "./IFilmTargets";
import { addFilmSample } from "./addFilmSample";
import { prepareFilmResponseTargets } from "./prepareFilmResponseTargets";

/**
 * Render sample `index` of `count` sub-frame samples of one second, placed by
 * the caller in sample order, and add it to the running average that
 * {@link drawFilmResponseStage} with `accumulated: true` then responds to. The
 * sum itself is `addFilmSample`'s.
 *
 * @reference [Physically Based Rendering, 4th ed., Box Filter](https://pbr-book.org/4ed/Sampling_and_Reconstruction/Image_Reconstruction).
 *   Here the equal weights apply over the shutter interval. Each admitted
 *   sample costs one scene draw, any declared medium march and one raster
 *   addition. The last divides by count in one more raster pass. Two RGBA
 *   float targets alternate regardless of count. No partial average is
 *   published on failure. The caller restarts at index zero.
 */
export function accumulateFilmResponseSample(
  stage: IFilmResponseStage,
  props: Omit<
    AutoMovieRenderFilmResponseStage.IDrawProps,
    "optics" | "accumulated"
  > &
    AutoMovieRenderFilmResponseStage.IAccumulationSample,
): void {
  // The optics hold for the shutter interval, so the first sample prepares for all.
  const { linear }: IFilmTargets =
    props.index !== 0 && stage.targets !== null
      ? stage.targets
      : prepareFilmResponseTargets(
          stage,
          props.width,
          props.height,
          props.optics,
        );
  const shown: readonly THREE.Object3D[] = listShownObjects(props.scene);
  withFilmSample(props.index, props.count, (): void =>
    withPanelSample(
      props.scene,
      props.index,
      props.count,
      (): void =>
        addFilmSample(stage.sum, {
          ...props,
          linear,
          march: (): IFilmHaze | null =>
            applyFilmMediumPass(stage.medium, { ...props, linear, shown }),
          shown,
        }),
      shown,
    ),
  );
}
