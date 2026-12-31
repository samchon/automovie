import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingSlot } from "./ICrossingSlot";
import type { ICrossingSurface } from "./ICrossingSurface";
import { boxCrossingPart } from "./boxCrossingPart";
import { measureCrossingExtent } from "./measureCrossingExtent";
import { takeCrossingPart } from "./takeCrossingPart";

/** Put a shape at a place, as it is or bent. Only its box is worked on here. */
export function placeCrossingShape({
  shape,
  frame,
  positions,
  error = 0,
}: AutoMoviePhysicsSurfaceCrossing.IPlaceProps): ICrossingSurface {
  const slot: ICrossingSlot = takeCrossingPart({ shape, error });
  slot.place.set(frame);
  if (positions !== undefined) {
    if (positions.length !== slot.shape.stated.positions.length)
      throw new RangeError("A bent surface must retain its vertex count.");
    const copy: Float64Array = new Float64Array(positions.length);
    slot.extent = measureCrossingExtent(positions, slot.shape.usedVertices, copy);
    slot.local = copy;
  }
  if (slot.shape.stated.indices.length !== 0) boxCrossingPart(slot);
  return { shape, slot };
}
