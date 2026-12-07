import type { IAutoMovieMark } from "@automovie/interface";
import type * as THREE from "three";

/**
 * Marks that share one frame, with the scene object that frame belongs to and
 * the colour each is drawn in.
 */
export interface IAutoMovieRenderInspectionMarkSet {
  /**
   * The object whose local frame the marks' coordinates are in, or `null` for
   * world coordinates.
   */
  anchor: THREE.Object3D | null;

  /**
   * The marks with the sRGB hex colour each is drawn in, the flag colour
   * already applied.
   */
  marks: IAutoMovieRenderInspectionMarkSet.IColoredMark[];
}

/** The coloured marks of a mark set. */
export namespace IAutoMovieRenderInspectionMarkSet {
  /** One mark and the colour it is drawn in. */
  export interface IColoredMark {
    /** The mark. */
    mark: IAutoMovieMark;

    /** The sRGB hex colour, the flag colour already applied. */
    color: number;
  }
}
