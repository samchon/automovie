import { vclose } from "@automovie/config";
import type { IAutoMovieRenderDrawView } from "@automovie/render";
import assert from "node:assert/strict";

import { prepareArchetypeStationViews } from "./prepareArchetypeStationViews";

/** Let a production view of the same key win once merged over the station views. */
export function test_integration_archetypes_station_view_production_override(): void {
  const fixture: ReturnType<typeof prepareArchetypeStationViews> = prepareArchetypeStationViews();
  const own: IAutoMovieRenderDrawView = { position: { x: 1, y: 2, z: 3 }, target: { x: 1, y: 2, z: 0 } };
  const key: string = "station/ground/living/center-x-plus";
  assert.ok(vclose(
    fixture.resolve(key, { ...fixture.views, [key]: (): IAutoMovieRenderDrawView => own }).position,
    own.position,
  ));
}
