import type { IAutoMovieBuiltEnvironment, IAutoMovieBuiltSpace } from "@automovie/interface";
import { AutoMovieRenderInspectionCamera } from "@automovie/render";
import assert from "node:assert/strict";

import { prepareArchetypeStationViews } from "./prepareArchetypeStationViews";

/** Refuse a space id holding a space, and one two buildings share, naming the space and station. */
export function test_integration_archetypes_station_view_space_refusal(): void {
  const { environment, building }: ReturnType<typeof prepareArchetypeStationViews> = prepareArchetypeStationViews();
  const renamed: IAutoMovieBuiltEnvironment = {
    ...building,
    spaces: building.spaces.map((space: IAutoMovieBuiltSpace): IAutoMovieBuiltSpace => ({
      ...space,
      id: space.id === "ground/bedroom" ? "ground/bed room" : space.id,
    })),
  };
  assert.throws(
    () => AutoMovieRenderInspectionCamera.stationViews({ ...environment, builtEnvironments: [renamed] }),
    /space "ground\/bed room" station "center-x-minus"/,
  );
  assert.throws(
    () => AutoMovieRenderInspectionCamera.stationViews({ ...environment, builtEnvironments: [building, { ...building, id: "set/annex" }] }),
    /space "ground\/living" station "center-x-minus"/,
  );
}
