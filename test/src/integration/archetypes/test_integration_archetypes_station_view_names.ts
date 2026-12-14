import type { IAutoMovieSpaceObservationStation } from "@automovie/interface";
import assert from "node:assert/strict";

import { prepareArchetypeStationViews } from "./prepareArchetypeStationViews";

/** Name ten living-room and nine bedroom views in code-unit order, each with a pose. */
export function test_integration_archetypes_station_view_names(): void {
  const fixture: ReturnType<typeof prepareArchetypeStationViews> = prepareArchetypeStationViews();
  const names: string[] = Object.keys(fixture.views);
  assert.equal(fixture.furnished.length, 19);
  assert.equal(names.filter((key: string): boolean => key.startsWith("station/ground/living/")).length, 10);
  assert.equal(names.filter((key: string): boolean => key.startsWith("station/ground/bedroom/")).length, 9);
  assert.deepEqual(names, [...fixture.keys].sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)));
  assert.ok(fixture.furnished.every(({ pose }: IAutoMovieSpaceObservationStation): boolean => pose !== null));
}
