import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { admitPhysicalGeometryPrediction } from "./admitPhysicalGeometryPrediction";
import { readPhysicalContact } from "./readPhysicalContact";
import { readPhysicalGeometryContactReceipt } from "./readPhysicalGeometryContactReceipt";

/** Read contact when both shapes are supplied at the query. */
export function readNativePhysicalGeometryContact(
  a: IAutoMoviePreparePhysicalGeometry.ICollider,
  b: IAutoMoviePreparePhysicalGeometry.ICollider,
  t: number,
  prediction: number = 0,
): IAutoMovieContactReceipt | null {
  admitPhysicalGeometryPrediction(prediction);
  const boundsA: IAutoMoviePhysicalShapeBounds.IResult =
    AutoMovieGeometryPhysics.preparePhysicalShapeBounds(a.shape, true)(a.pose);
  const boundsB: IAutoMoviePhysicalShapeBounds.IResult =
    AutoMovieGeometryPhysics.preparePhysicalShapeBounds(b.shape, true)(b.pose);
  return readPhysicalGeometryContactReceipt(
    a,
    b,
    t,
    prediction,
    boundsA,
    boundsB,
    () => readPhysicalContact(a, b, prediction),
  );
}
