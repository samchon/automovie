import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRigLink,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsFluidDrag } from "../../services/AutoMoviePhysicsFluidDrag";
import { createFinding } from "../findings/createFinding";
import { measureLinksDragArea } from "./measureLinksDragArea";
import { soleSphereRadius } from "./soleSphereRadius";

const ANY_DIRECTION: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/**
 * Normalize a whole-body measured drag (`coefficient * area`) from its
 * measurement stream direction into a per-link drag multiplier
 * `own = (coefficient * area) / shown` over the solids' projected area at rest.
 *
 * Returns `links` unchanged when no drag is stated or when the stated one cannot be laid
 * on the links. Each reason of the second kind is reported.
 */
export function normalizeLinksDrag(
  props: AutoMoviePhysicsFluidDrag.INormalizeProps,
): readonly IAutoMovieRigLink[] {
  const { drag, links, frames } = props;
  if (drag === null) return links;
  // The body is still pushed, so what is lost is the measurement alone.
  const lose = (
    kind: "missing" | "range",
    value: number | readonly number[] | null,
    expected: string,
    reason: string,
    fix: string,
  ): readonly IAutoMovieRigLink[] => {
    props.report?.(
      createFinding(
        "AutoMoviePhysicsFluidDrag.normalizeLinks",
        kind,
        value,
        expected,
        `${reason} The body is pushed as one without a measurement.`,
        fix,
        "warning",
      ),
    );
    return links;
  };
  if (drag.coefficient < 0 || drag.area <= 0)
    return lose(
      "range",
      [drag.coefficient, drag.area],
      "a drag coefficient of zero or more over an area above zero",
      `A drag coefficient of ${drag.coefficient} over ${drag.area} square metres is no measured drag.`,
      "State the coefficient and the area over which it was measured.",
    );
  const out: IAutoMovieVector3 | undefined =
    drag.out ?? (soleSphereRadius(links) === null ? undefined : ANY_DIRECTION);
  if (out === undefined)
    return lose(
      "missing",
      null,
      "the side from which the stream came when the drag was measured",
      "The measured drag belongs to one side of the body, and nobody states which.",
      "State the `out` of the drag.",
    );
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
  if (!measured.success) return links;
  const shown: number = measured.value;
  if (shown <= 0)
    return lose(
      "range",
      [out.x, out.y, out.z],
      "a side to which the body shows an area",
      "The body shows nothing to the side on which its drag was measured.",
      "State the side of the measurement, or give the body a solid that shows there.",
    );
  const { coefficient, area } = drag;
  const product: number = coefficient * area;
  // On overflow divide the larger factor first. On underflow divide the smaller
  // one first, so a representable multiplier need not pass through either limit.
  const own: number = product === Infinity
    ? (Math.max(coefficient, area) / shown) * Math.min(coefficient, area)
    : product < Number.MIN_VALUE / Number.EPSILON
      ? (Math.min(coefficient, area) / shown) * Math.max(coefficient, area)
      : product / shown;
  if (AutoMovieGeometryMath.overflowsBinary64(own) || (own === 0 && coefficient > 0))
    return lose(
      "range",
      shown,
      "a shown area that can carry the measured drag",
      `No number holds the multiplier on ${shown} square metres that gives the measured drag.`,
      "Check the coefficient, its area and the size of the solids.",
    );
  return links.map((link: IAutoMovieRigLink): IAutoMovieRigLink =>
    link.solids.length === 0
      ? link
      : { ...link, flow: { ...link.flow, drag: own } },
  );
}
