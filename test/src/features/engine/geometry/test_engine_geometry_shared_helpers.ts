import { test_engine_geometry_shared_helpers as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_shared_helpers.test";

/**
 * The geometry helpers that other engine code shares.
 *
 * Scenarios:
 *
 * 1. `sum` adds any number of vectors, none giving zero; the distance between
 *    (0, 0, 0) and (2, 3, 6) is 7.
 * 2. A chart edge and its reverse share one key, with the cover turn; a loop
 *    edge's key keeps its turn's magnitude; a vertex pair's key drops order.
 * 3. A chart midpoint of two 1.7e308 coordinates does not overflow.
 * 4. An open chart has one image, 0; on a period of 10, a value of 9 meets an
 *    edge between 0 and 2 at the turns -2, -1 and 0.
 * 5. The horizontal frame's normal is up.
 * 6. A frame's nine numbers read back to the frame.
 * 7. One interpolated component equals that of the whole interpolation.
 * 8. A chain with a top pole is closed at its top only, and its end stations
 *    are its first and last layers'.
 * 9. A face is ended where one of its cycles bounds that end.
 * 10. A refusal throws the admission error with its message.
 */
export function test_engine_geometry_shared_helpers(): void {
  verify();
}
