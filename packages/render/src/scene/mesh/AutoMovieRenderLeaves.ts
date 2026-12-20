import { prepareLeafFlutter } from "../../internal/leaf-flutter/prepareLeafFlutter";
import type { IAutoMovieRenderLeavesObject } from "./IAutoMovieRenderLeavesObject";
import type { IAutoMovieRenderPrepareLeavesProps } from "./IAutoMovieRenderPrepareLeavesProps";

/** Public operations for leaves that turn in a shot's wind. */
export namespace AutoMovieRenderLeaves {
  /**
   * Teach each kind of leaf to turn on its stem in the shot's wind.
   *
   * Each leaf turns rigidly about its base by the tip's turn
   * `AutoMoviePhysicsWind.sway` gives its stem at its place, read in the vertex
   * program from the film second alone, so a frame drawn alone, in order or
   * after a seek is the same. The colour, depth, normal, mask and shadow passes
   * all turn it, and its bounds grow by the farthest a vertex moves. Contact,
   * collision, clearance and placement read the rest mesh, and inspection
   * reports a turned mesh within its bound instead of reading it. An exported
   * glTF keeps its leaves at rest.
   *
   * Still air turns nothing: no material is copied and no program compiled.
   */
  export function prepare(
    props: IAutoMovieRenderPrepareLeavesProps,
  ): IAutoMovieRenderLeavesObject {
    return prepareLeafFlutter(props);
  }
}
