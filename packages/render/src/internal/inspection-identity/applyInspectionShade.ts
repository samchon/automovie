import { applyInspectionShadeImplementation } from "../diagnostic-overlays/applyInspectionShadeImplementation";
import type { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";

/** Apply a named inspection shade and return update and restore operations. */
export function applyInspectionShade(props: AutoMovieRenderInspection.IApplyShadeProps): AutoMovieRenderInspection.IApplyShadeResult {
  return applyInspectionShadeImplementation(props.scene, props.shade);
}
