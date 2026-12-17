import type { AutoMovieRenderInspectionPath } from "../../scene/inspection/AutoMovieRenderInspectionPath";
import { inspectionPathOfImplementation } from "./inspectionPathOfImplementation";

/**
 * Return the object path below root, joining nonempty names with /. The root
 * itself has an empty path; unnamed objects add no segment, while a name
 * containing / contributes those segments.
 *
 * @throws {Error} When the object is not the root or beneath it.
 */
export function readRenderInspectionPath(
  props: AutoMovieRenderInspectionPath.IPathOfProps,
): string {
  return inspectionPathOfImplementation(props.root, props.object);
}
