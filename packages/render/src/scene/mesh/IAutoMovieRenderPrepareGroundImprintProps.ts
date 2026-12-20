import type { AutoMovieGeometryGroundImprint } from "@automovie/geometry";
import type * as THREE from "three";

/** What `AutoMovieRenderGroundImprint.prepare` draws a pressed ground from. */
export interface IAutoMovieRenderPrepareGroundImprintProps {
  /**
   * The prepared imprint, as `AutoMovieGeometryGroundImprint.prepare`,
   * `AutoMovieMotionLegged.imprint` or the vehicle imprint returns it.
   */
  imprint: AutoMovieGeometryGroundImprint.IPrepared;

  /**
   * The spacing of the imprint material's sample grid, metres: the same
   * `material.spacing` the imprint was prepared with, so each drawn vertex is
   * one of its samples.
   *
   * @exclusiveMinimum 0
   */
  spacing: number;

  /**
   * The world plan rectangle drawn, metres. Each side is a whole number of
   * `spacing` from world zero, and the rectangle spans at least one cell.
   */
  bounds: IAutoMovieRenderPrepareGroundImprintProps.IBounds;

  /** The ground's material, owned by the caller. */
  material: THREE.Material;
}

/** The parts of {@link IAutoMovieRenderPrepareGroundImprintProps}. */
export namespace IAutoMovieRenderPrepareGroundImprintProps {
  /** A world plan rectangle on the sample grid. */
  export interface IBounds {
    /** Least world `x`, metres. */
    minX: number;

    /** Greatest world `x`, metres. */
    maxX: number;

    /** Least world `z`, metres. */
    minZ: number;

    /** Greatest world `z`, metres. */
    maxZ: number;
  }
}
