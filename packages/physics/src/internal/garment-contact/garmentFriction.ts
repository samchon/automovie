import { AutoMovieGeometryResultOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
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
  const errors: IAutoMovieGeometryError[] = [];
  for (const name of [
    "start",
    "before",
    "projected",
    "supportTravel",
  ] as const) {
    const point: IAutoMovieVector3 = input[name];
    if (![point.x, point.y, point.z].every(Number.isFinite))
      errors.push(...refuseGeometry("measurement", "Expected finite coordinates.", { path: name }).errors);
  }
  if (!(Number.isFinite(coefficient) && coefficient >= 0))
    errors.push(...refuseGeometry("measurement", "Invalid friction coefficient.", { path: "coefficient" }).errors);
  if (errors.length) return { success: false, value: null, errors };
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
    !predicted.every(Number.isFinite) ||
    ![relative.x, relative.y, relative.z].every(Number.isFinite)
  )
    return refuseGeometry("measurement", "Unrepresentable relative travel.", { path: "supportTravel" });
  return {
    success: true,
    value: { x: predicted[0]!, y: predicted[1]!, z: predicted[2]! },
  };
}
