import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingShape } from "./ICrossingShape";
import type { ICrossingSlot } from "./ICrossingSlot";

/** Fill a slot with a part, or make a new one for it. */
export function takeCrossingPart(
  part: AutoMoviePhysicsSurfaceCrossing.IPart,
  slot?: ICrossingSlot,
): ICrossingSlot {
  const shape: ICrossingShape = part.shape as ICrossingShape;
  const taken = {
    shape,
    labels: part.labels === undefined ? null : Float64Array.from(part.labels),
    group: part.group,
    search: slot === undefined || slot.search || slot.group !== part.group,
    extent: shape.extent,
    local: shape.stated.positions,
    error: part.error,
    part: null,
    posed: false,
  };
  return slot === undefined
    ? { ...taken, place: new Float64Array(12), box: new Float64Array(6), boxed: false }
    : Object.assign(slot, taken);
}
