import type { IAutoMovieSubjectBox, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { prepareArchetypeStationViews } from "./prepareArchetypeStationViews";

/** Put the wardrobe corner's eye at the first point on its diagonal 0.3 m clear of the wardrobe. */
export function test_integration_archetypes_station_view_wardrobe_corner(): void {
  const fixture: ReturnType<typeof prepareArchetypeStationViews> = prepareArchetypeStationViews();
  const eye: IAutoMovieVector3 = fixture.views["station/ground/bedroom/corner-x-plus-z-minus"]!(0).position;
  // The walk from (9, 0) toward the anchor (7, 2) keeps x + z = 9.
  assert.ok(Math.abs(eye.x + eye.z - 9) <= 1e-9);
  assert.ok(Math.abs(planDistance(fixture.box, eye) - 0.3) <= 1e-9);
  assert.ok(planDistance(fixture.box, { x: eye.x + 1e-6, y: eye.y, z: eye.z - 1e-6 }) < 0.3);
}

/** The plan distance from a point to a box's plan rectangle, zero inside it. */
function planDistance(box: IAutoMovieSubjectBox, point: IAutoMovieVector3): number {
  return Math.hypot(Math.max(box.min.x - point.x, 0, point.x - box.max.x), Math.max(box.min.z - point.z, 0, point.z - box.max.z));
}
