import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { admitPhysicalGeometryPrediction } from "./admitPhysicalGeometryPrediction";
import { readPhysicalContact } from "./readPhysicalContact";
import { readPhysicalGeometryContactReceipt } from "./readPhysicalGeometryContactReceipt";

/**
 * Read contact when both shapes are supplied at the query.
 *
 * What the caller already prepared replaces its preparation here. The pair
 * reader is asked for only after the boxes admit the pair.
 */
export function readNativePhysicalGeometryContact(
  a: IAutoMoviePreparePhysicalGeometry.ICollider,
  b: IAutoMoviePreparePhysicalGeometry.ICollider,
  t: number,
  prediction: number = 0,
  prepared?: IAutoMoviePreparePhysicalGeometry.IPrepared,
): IAutoMovieContactReceipt | null {
  admitPhysicalGeometryPrediction(prediction);
  const boundsA: IAutoMoviePhysicalShapeBounds.IResult = prepared?.a ??
    AutoMovieGeometryPhysics.preparePhysicalShapeBounds(a.shape, true)(a.pose);
  const boundsB: IAutoMoviePhysicalShapeBounds.IResult = prepared?.b ??
    AutoMovieGeometryPhysics.preparePhysicalShapeBounds(b.shape, true)(b.pose);
  const gap: IAutoMoviePreparePhysicalGeometry.IGap = { near: 0, far: 0, distance: 0 };
  return readPhysicalGeometryContactReceipt(
    a,
    b,
    t,
    prediction,
    boundsA,
    boundsB,
    () => readPhysicalContact(a, b, prediction, gap, prepared?.read?.()),
    gap,
  );
}
