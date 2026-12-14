import { vclose } from "@automovie/config";
import assert from "node:assert/strict";

import { prepareArchetypeStationViews } from "./prepareArchetypeStationViews";

/** Stand each eye at the 1.4 m reading height where the wall centrelines and 0.25 m clearance put it. */
export function test_integration_archetypes_station_view_eye_heights(): void {
  const fixture: ReturnType<typeof prepareArchetypeStationViews> = prepareArchetypeStationViews();
  for (const [key, position] of [
    ["station/ground/living/center-x-plus", { x: 2.5, y: 1.4, z: 2 }],
    // The -x -z corner walks (2.5t, 2t) until z reaches 0.25.
    ["station/ground/living/corner-x-minus-z-minus", { x: 0.3125, y: 1.4, z: 0.25 }],
    ["station/ground/living/threshold-ground/front", { x: 2.5, y: 1.4, z: 0.25 }],
    ["station/ground/living/threshold-ground/inner", { x: 4.75, y: 1.4, z: 2 }],
    ["station/ground/bedroom/center-z-minus", { x: 7, y: 1.4, z: 2 }],
    ["station/ground/bedroom/corner-x-minus-z-minus", { x: 5.25, y: 1.4, z: 0.25 }],
    ["station/ground/bedroom/threshold-ground/inner", { x: 5.25, y: 1.4, z: 2 }],
  ] as const) {
    const view = fixture.views[key];
    assert.ok(view !== undefined, key);
    assert.ok(vclose(view(0).position, position), `${key}: ${JSON.stringify(view(0).position)}`);
  }
}
