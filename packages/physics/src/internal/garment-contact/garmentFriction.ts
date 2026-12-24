import {
  AutoMovieGeometryResultOperations,
  AutoMovieGeometryVector3,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentContact as Contact } from "../../garment/AutoMoviePhysicsGarmentContact";
import { prepareApplySoftBodyFriction } from "../soft-body-friction/prepareApplySoftBodyFriction";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const add = AutoMovieGeometryVector3.add;

/** Move the old cloth point by the same displacement as the support before measuring slip. */
export function garmentFriction(
  input: Contact.IFriction,
): IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> {
  const { start, before, projected, supportTravel, coefficient } = input;
  if (coefficient < 0)
    return refuseGeometry("measurement", "Invalid friction coefficient.", { path: "coefficient" });
  const relative: IAutoMovieVector3 = add(start, supportTravel);
  const predicted: Float64Array = Float64Array.of(
    projected.x,
    projected.y,
    projected.z,
  );
  prepareApplySoftBodyFriction(coefficient)({
    particle: 0,
    predicted,
    position: Float64Array.of(relative.x, relative.y, relative.z),
    before: [before.x, before.y, before.z],
  });
  if (
    Math3.overflowsBinary64(predicted[0]!) ||
    Math3.overflowsBinary64(predicted[1]!) ||
    Math3.overflowsBinary64(predicted[2]!) ||
    Math3.overflowsBinary64(relative.x) ||
    Math3.overflowsBinary64(relative.y) ||
    Math3.overflowsBinary64(relative.z)
  )
    return refuseGeometry("measurement", "Unrepresentable relative travel.", { path: "supportTravel" });
  return {
    success: true,
    value: { x: predicted[0]!, y: predicted[1]!, z: predicted[2]! },
  };
}
