/**
 * Internal symbol attaching a deferred raw signed-distance/winding probe to
 * `prepareGarmentDistance` readers so subdivision loops avoid calling winding
 * and allocating `out` vectors when sign cannot alter any decision.
 */
export const garmentProbe: unique symbol = Symbol("garmentProbe");
