import type { IAutoMovieMark } from "@automovie/interface";
import * as THREE from "three";
import type { IAutoMovieRenderInspectionPath } from "../../scene/IAutoMovieRenderInspectionPath";

interface IMeasureInspectionPathsPropsMark {
  mark: IAutoMovieMark;
  anchor: THREE.Object3D | null;
}

export interface IMeasureInspectionPathsProps {
  /**
   * Drawn objects with their paths.
   */
  objects: readonly IAutoMovieRenderInspectionPath[];

  /**
   * Drawn marks with the object their frame belongs to, `null` for world space.
   */
  marks: readonly IMeasureInspectionPathsPropsMark[];

  /**
   * Whether a path is measured.
   */
  choose: (path: string) => boolean;
}
