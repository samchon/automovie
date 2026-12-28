import { prepareWindBend } from "../../internal/wind-bend/prepareWindBend";
import type { IAutoMovieRenderPrepareWindBendProps } from "./IAutoMovieRenderPrepareWindBendProps";
import type { IAutoMovieRenderWindBendObject } from "./IAutoMovieRenderWindBendObject";

/** Public operations for flexible plate meshes that turn in a declared wind. */
export namespace AutoMovieRenderWindBend {
  /**
   * Bind flexible plate meshes to turn on their anchors in a declared wind.
   *
   * Each connected piece turns rigidly about its anchor by the tip's turn
   * `AutoMoviePhysicsWind.sway` gives its beam at its place, read in the vertex
   * program from the film second alone, so a frame drawn alone, in order or
   * after a seek is the same. The colour, depth, normal, mask and shadow passes
   * all turn it, and its bounds grow by the farthest a vertex moves. Contact,
   * collision, clearance and placement read the rest mesh, and inspection
   * reports a turned mesh within its bound instead of reading it. An exported
   * glTF keeps the mesh at rest.
   *
   * Still air turns nothing: no material is copied and no program compiled.
   */
  export function prepare(
    props: IAutoMovieRenderPrepareWindBendProps,
  ): IAutoMovieRenderWindBendObject {
    return prepareWindBend(props);
  }
}
