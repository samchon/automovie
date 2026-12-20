import { AutoMovieCoreEntity, AutoMovieCoreMotionTrajectoryPlanner } from "@automovie/core";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieArchetypeHorse } from "@automovie/archetypes";

import type {
  AutoMovieQuadrupedLink,
  IAutoMovieEntity,
  IAutoMovieMotionLegged,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

import { AutoMovieMotionQuadrupedGait } from "../../../primitives/legged/quadruped/AutoMovieMotionQuadrupedGait";
import { requireArchetypeFixture } from "../requireArchetypeFixture";

/**
 * A stock horse rig, its gait table and body inputs for legged law tests.
 *
 * @param id Scene id of the horse.
 * @returns The subject fields every equine or quadruped act reads.
 */
export function horseSubject(id: string = "horse"): {
  entity: IAutoMovieEntity<AutoMovieQuadrupedLink>;
  table: IAutoMovieMotionLegged.IPose["table"];
  body: IAutoMovieMotionLegged.IBody;
  speed: number;
  route(length?: number): IAutoMovieMotionTrajectory.IPlan;
} {
  const model = requireArchetypeFixture(AutoMovieArchetypeHorse.create(undefined, 3));
  const entity: IAutoMovieEntity<AutoMovieQuadrupedLink> = {
    ...(AutoMovieCoreEntity.fromModel(model) as IAutoMovieEntity<AutoMovieQuadrupedLink>),
    id,
  };
  const rest = AutoMovieCoreEntity.prepare(entity).pose({
    root: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    links: {},
    travels: {},
  });
  const table = AutoMovieMotionQuadrupedGait.TABLES.horse;
  const speed: number = table.gaits.walk!.rows[0]!.speed;
  return {
    entity,
    table,
    body: {
      withers: model.dimensions.withersHeight!,
      hip: rest.links.leftHindFemur.position.y,
      mass: model.properties.mass,
    },
    speed,
    route(length: number = 12): IAutoMovieMotionTrajectory.IPlan {
      const planned = AutoMovieCoreMotionTrajectoryPlanner.plan({
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length }],
        cruise: speed,
        startSpeed: speed,
        endSpeed: speed,
      });
      if (!planned.success) throw new Error(planned.errors[0]!.reason);
      return planned.value;
    },
  };
}
