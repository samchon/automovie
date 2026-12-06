import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentRecipe,
  IAutoMovieTrackPath,
} from "@automovie/interface";

import {
  AutoMovieArchetypeEnvironment,
} from "../../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment";
import {
  AutoMovieArchetypeEnvironmentRide,
} from "../../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentRide";

/** One nonplanar loop with a level station, a climb and authored banking through the far turn. */
export function locationTrackedRideFixture(
  additions: IAutoMovieEnvironmentRecipe["items"] = {},
): {
  environment: IAutoMovieEnvironment;
  path: IAutoMovieTrackPath.IPrepared;
  carrier: string;
} {
  const path: IAutoMovieTrackPath.IPrepared = AutoMovieArchetypeEnvironmentRide.trackedPath(
    {
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 5 },
        { x: 5, y: 2, z: 10 },
        { x: 12, y: 4, z: 5 },
        { x: 13, y: 3, z: -4 },
        { x: 7, y: 1, z: -10 },
        { x: 0, y: 0, z: -5 },
      ],
      banks: [0, 0, 34, 42, 15, 0, 0],
      closed: true,
    },
  );
  return {
    carrier: "park/coaster/carrier",
    path,
    environment: AutoMovieArchetypeEnvironment.create({
      id: "park",
      items: {
        ...additions,
        coaster: {
          at: { x: 4, y: 0, z: -7 },
          use: AutoMovieArchetypeEnvironmentRide.trackedRide({
            path,
            car: AutoMovieArchetypeEnvironmentRide.coasterCar(),
            boarding: "boarding",
            schedule: [
              { time: 0, distance: 0 },
              { time: 4, distance: 0 },
              { time: 13, distance: path.length },
              { time: 15, distance: path.length },
            ],
            stops: { departure: 0, arrival: path.length },
          }),
        },
      },
    }),
  };
}
