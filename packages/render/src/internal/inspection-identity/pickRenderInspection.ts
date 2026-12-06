import type { IAutoMovieInspectionPick } from "@automovie/interface";
import { pickInspection } from "../diagnostic-overlays/pickInspection";
import type { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";

/**
 * Read drawn surfaces under one camera point in depth order.
 *
 * Read the settled scene before inspection changes layers or materials.
 * Include transparent hits and note unreadable surfaces as skipped.
 */
export function pickRenderInspection(props: AutoMovieRenderInspection.IPickProps): IAutoMovieInspectionPick {
  return pickInspection(props);
}
