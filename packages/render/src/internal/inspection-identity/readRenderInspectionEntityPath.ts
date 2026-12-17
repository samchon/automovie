import type { AutoMovieRenderInspectionPath } from "../../scene/inspection/AutoMovieRenderInspectionPath";
import { inspectionEntityPathOfImplementation } from "./inspectionEntityPathOfImplementation";

/**
 * Return a unique identity below root. Repeated named siblings take #k in
 * depth-first child order; unnamed nodes add their child index. A supplied
 * frontier cache is reused while the graph remains unchanged.
 *
 * @throws {Error} When the object is not the root or beneath it.
 */
export function readRenderInspectionEntityPath(
  props: AutoMovieRenderInspectionPath.IEntityPathOfProps,
): string {
  return inspectionEntityPathOfImplementation(
    props.root,
    props.object,
    props.frontiers,
  );
}
