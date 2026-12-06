import {
  AutoMovieArchetypeRailCarriage,
} from "@automovie/archetypes";
import type {
  IAutoMovieEnvironment,
  IAutoMovieTrackPath,
} from "@automovie/interface";

import {
  AutoMovieArchetypeEnvironment,
} from "../../../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment";
import {
  AutoMovieArchetypeEnvironmentRide,
} from "../../../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentRide";
import { bakeEnvironmentPerformance } from "./bakeEnvironmentPerformance";
import type { compileEnvironmentExample } from "./compileEnvironmentExample";
import { railShuttlePassenger } from "./railShuttlePassenger";

/** A straight two-stop shuttle reusing the same track and boarding producer. */
export function railShuttle(): compileEnvironmentExample.IInput {
  const seconds: number = 18;
  const origin: number = 12;
  const destination: number = 38;
  const railHeight: number = -AutoMovieArchetypeRailCarriage.REFERENCE.floor;
  const carriage: ReturnType<typeof AutoMovieArchetypeRailCarriage.create> = AutoMovieArchetypeRailCarriage.create(
    {
      id: "shuttle-car",
    },
  );
  const path: IAutoMovieTrackPath.IPrepared = AutoMovieArchetypeEnvironmentRide.trackedPath(
    {
      points: [
        { x: 0, y: railHeight, z: 0 },
        { x: 0, y: railHeight, z: 50 },
      ],
    },
  );
  const environment: IAutoMovieEnvironment = AutoMovieArchetypeEnvironment.create(
    {
      id: "rail",
      items: {
        shuttle: {
          use: AutoMovieArchetypeEnvironmentRide.trackedRide({
            path,
            car: carriage.articulate({
              door: carriage.affordance("door").travel!,
            }),
            boarding: "threshold",
            schedule: [
              { time: 0, distance: origin },
              { time: 5.75, distance: origin },
              { time: 10.75, distance: destination },
              { time: seconds, distance: destination },
            ],
            stops: { origin, destination },
          }),
        },
      },
    },
  );
  const passenger: ReturnType<typeof railShuttlePassenger> =
    railShuttlePassenger(environment, 11);
  const motion: ReturnType<typeof bakeEnvironmentPerformance> =
    bakeEnvironmentPerformance(passenger.film, passenger.actor, seconds);
  return {
    id: "rail-shuttle",
    summary:
      "A commuter boards a rail shuttle and disembarks at the next named platform.",
    seconds,
    environment,
    visible: ["rail/shuttle/carrier"],
    camera: {
      position: { x: 37, y: 13, z: 25 },
      target: { x: 0, y: 0.7, z: 25 },
    },
    actors: [passenger.actor],
    actions: [
      {
        actor: passenger.actor.node,
        verb: "enact",
        clip: motion.id,
        start: 0,
        duration: seconds,
      },
    ],
    motions: { [motion.id]: motion },
  };
}
