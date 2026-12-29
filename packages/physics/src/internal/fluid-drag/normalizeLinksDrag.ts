import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRigLink,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsFluidDrag } from "../../services/AutoMoviePhysicsFluidDrag";
import { measureLinksDragArea } from "./measureLinksDragArea";
import { soleSphereRadius } from "./soleSphereRadius";

const ANY_DIRECTION: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/**
 * Normalize a whole-body measured drag (`coefficient * area`) from its
 * measurement stream direction into a per-link drag multiplier
 * `own = (coefficient * area) / shown` over the solids' projected area at rest.
 *
 * Returns `links` unchanged when `drag === null`, when no stream direction is
 * stated for a non-spherical body, or when the solids show zero drag area
 * along that direction.
 */
export function normalizeLinksDrag(
  props: AutoMoviePhysicsFluidDrag.INormalizeProps,
): readonly IAutoMovieRigLink[] {
  const { drag, links, frames } = props;
  if (drag === null || drag.coefficient < 0 || drag.area <= 0) return links;
  const out: IAutoMovieVector3 | undefined =
    drag.out ?? (soleSphereRadius(links) === null ? undefined : ANY_DIRECTION);
  if (out === undefined) return links;
  const measured = measureLinksDragArea({
    links,
    frames,
    out,
    flow: { drag: 1 },
  });
  if (props.report) {
    if (!measured.success) for (const error of measured.errors) props.report(error);
    if (measured.warnings) for (const warning of measured.warnings) props.report(warning);
  }
  if (!measured.success || measured.value <= 0) return links;
  const shown: number = measured.value;
  const own: number = (drag.coefficient * drag.area) / shown;
  // A projected area too small for the requested load can overflow the multiplier.
  if (AutoMovieGeometryMath.overflowsBinary64(own)) return links;
  return links.map((link: IAutoMovieRigLink): IAutoMovieRigLink =>
    link.solids.length === 0
      ? link
      : { ...link, flow: { ...link.flow, drag: own } },
  );
}
