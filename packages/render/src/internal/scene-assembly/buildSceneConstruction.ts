import { buildConstruction as buildConstructionImplementation } from "./buildConstruction";
import type { AutoMovieRenderSceneLayout } from "../../scene/AutoMovieRenderSceneLayout";

/**
 * Display caller-supplied generating polylines in model metres without
 * refitting. Closed lines omit the repeated endpoint. The builder owns one
 * material and one geometry per line, registers allocations before attachment
 * and transfers an idempotent asynchronous disposer. Public disposal attempts
 * every owned resource; it does not certify physical GPU-driver retirement.
 * The caller owns mounting.
 */
export function buildSceneConstruction(
  props: AutoMovieRenderSceneLayout.IBuildConstructionProps,
): AutoMovieRenderSceneLayout.IConstructionDisplay {
  return buildConstructionImplementation(props.lines, props.options);
}
