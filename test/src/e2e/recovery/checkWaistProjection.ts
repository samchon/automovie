import { AutoMovieGeometryLoftViewFullSource } from "@automovie/geometry";
import { AutoMovieHumanBodyLaw } from "@automovie/human";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { checkAssembledWaist } from "./checkAssembledWaist";

/** Project the published trunk source, before assembly or skin deformation. */
export function checkWaistProjection(
  parameters: IAutoMovieHumanParameters,
): void {
  const defined = AutoMovieHumanBodyLaw.define(parameters);
  if (!defined.success) assert.fail(JSON.stringify(defined.errors));
  const { lane, prepared } = defined.value;
  const waist = prepared.trunk?.sections.get("waist");
  const trunk = lane.sourceParts.get("trunk");
  assert.ok(waist && trunk);
  const view = AutoMovieGeometryLoftViewFullSource.create(trunk);
  if (!view.success) assert.fail(JSON.stringify(view.errors));
  const station = view.value.pointAt(waist.y);
  if (!station.success) assert.fail(JSON.stringify(station.errors));
  const scale: number = prepared.trunkInputs.scale;
  const front: number[] = [];
  const side: number[] = [];
  // A full turn includes all four profile guides. Registered X is forward
  // and Z is left. The independent cameras resolve 2 and 4 mm per pixel.
  for (let i = 0; i < 256; ++i) {
    const point: IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> =
      station.value(i * Math.PI / 128);
    if (!point.success) assert.fail(JSON.stringify(point.errors));
    const [x, y, z] = point.value;
    front.push(z / (2 * scale));
    side.push(x / (4 * scale));
    // Only the front view supplied a height. Project it into the side view.
    assert.ok(Math.abs(500 - y / (4 * scale) - 250) < 1e-9);
  }
  // Exact synthetic marks allow only floating-point error in the projection.
  assert.ok(Math.abs(Math.max(...front) - Math.min(...front) - 140) < 1e-9);
  assert.ok(Math.abs(Math.max(...side) - Math.min(...side) - 50) < 1e-9);
  checkAssembledWaist(lane, scale);
}
