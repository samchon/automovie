import type { IAutoMovieAnalysisRun } from "@automovie/interface";
import * as THREE from "three";

import type { IBuildAnalysisOverlayObjectPropsDomain } from "./IBuildAnalysisOverlayObjectPropsDomain";

export interface IBuildAnalysisOverlayObjectProps {
  /**
   * Run to draw.
   */
  run: IAutoMovieAnalysisRun;
  /**
   * Metric key whose spatial field is drawn.
   */
  metric: string;
  /**
   * Point size in world metres for the material this call creates. Without it
   * a point has six pixels at every distance. A lent material keeps its own
   * size, because the caller that built it already decided.
   */
  size?: number;
  /**
   * Explicit ramp domain; defaults to the drawn samples' own range.
   */
  domain?: IBuildAnalysisOverlayObjectPropsDomain;
  /**
   * Point material; a vertex-coloured default is created when absent.
   */
  material?: THREE.PointsMaterial;
}
