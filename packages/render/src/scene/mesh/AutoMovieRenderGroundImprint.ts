import { prepareGroundImprintMesh } from "../../internal/ground-imprint/prepareGroundImprintMesh";
import type { IAutoMovieRenderGroundImprintObject } from "./IAutoMovieRenderGroundImprintObject";
import type { IAutoMovieRenderPrepareGroundImprintProps } from "./IAutoMovieRenderPrepareGroundImprintProps";

/** Public operations for drawing footprints and other presses in the ground. */
export namespace AutoMovieRenderGroundImprint {
  /**
   * Draw a prepared imprint as the ground over a rectangle of its sample grid.
   *
   * Each vertex is one sample of the grid the imprint lowers, and its height is
   * the support `imprint.at(seconds)` binds there, so the drawn depressions are
   * the ones the feet, hooves and tyres stand in. Between samples the mesh is
   * two flat triangles per cell, where the support interpolates bilinearly.
   * Normals come from `computeVertexNormals` over the drawn positions.
   *
   * The surface at a second depends on that second alone: `apply` counts the
   * prints started by then and binds the support again only when the count
   * changes, so a seek and sequential playback draw the same ground and a
   * second without a new print uploads nothing.
   *
   * A rectangle off the grid is drawn out to the next samples, and the mesh names
   * its moved sides as a fault, which `AutoMovieRenderInspection.observePlacedScene`
   * reports. A spacing that is not positive, or a rectangle without a cell, throws.
   */
  export function prepare(
    props: IAutoMovieRenderPrepareGroundImprintProps,
  ): IAutoMovieRenderGroundImprintObject {
    return prepareGroundImprintMesh(props);
  }
}
