import type { IAutoMovieAnalysisRun } from "@automovie/interface";
import type * as THREE from "three";

import type { IBuildAnalysisOverlayObjectProps } from "../../internal/diagnostic-overlays/IBuildAnalysisOverlayObjectProps";
import { buildAnalysisOverlay } from "../../internal/diagnostic-overlays/buildAnalysisOverlay";
import type { IAutoMovieRenderAnalysisOverlayObject } from "./IAutoMovieRenderAnalysisOverlayObject";

/** Public operations for an analysis result's point overlay. */
export namespace AutoMovieRenderAnalysisOverlay {
  /** Inputs for drawing one selected metric from an analysis run. */
  export interface IBuildProps {
    /** Solved run containing the selected metric and spatial samples. */
    run: IAutoMovieAnalysisRun;
    /** Metric key whose spatial field is drawn. */
    metric: string;
    /**
     * Point size in world metres when this call creates the material. Without
     * it a point has six pixels at every distance.
     */
    size?: number;
    /** Ramp domain; defaults to the selected samples' minimum and maximum. */
    domain?: IBuildPropsDomain;
    /** Optional caller-owned point material. */
    material?: THREE.PointsMaterial;
  }

  /** The domain object of {@link IBuildProps}. */
  export type IBuildPropsDomain = {
    /** Metric value at the ramp's start. */
    min: number;

    /** Metric value at the ramp's end. */
    max: number;
  };

  /** Build and return a drawable point field for one solved analysis metric. */
  export function build(
    props: IBuildAnalysisOverlayObjectProps,
  ): IAutoMovieRenderAnalysisOverlayObject {
    return buildAnalysisOverlay(props);
  }
}
