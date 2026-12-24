import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { here } from "../here";
import { type IMovementModel, movementModel } from "./entity/playMovement";
import { HORSE_INPUTS } from "./horseInputs";
import { walkingTable } from "./walkingTable";

/** One independently registered rig shared by all declarations in a test. */
export const HORSE: IMovementModel = movementModel(
  AutoMovieArchetypeHorse.create({ ...HORSE_INPUTS.horse, location: here(), id: "horse" }, 3),
);

/** A horse of other proportions, so that no act rests on one body. */
export const COB: IMovementModel = movementModel(
  AutoMovieArchetypeHorse.create({ ...HORSE_INPUTS.cob, location: here(), id: "cob" }, 3),
);

/** A horse on a level plane at the origin. */
export function horseSubject(horse: IMovementModel = HORSE) {
  return {
    model: horse.reference,
    table: walkingTable("horse"),
    ground: { type: "plane" as const, height: 0 },
  };
}

/** The straight approach, without planning its exit time in the fixture. */
export function horseRoute(length: number): IAutoMovieMotionTrajectory.ITrajectory {
  const speed: number = walkingTable("horse").gaits.walk!.rows[0]!.speed;
  return {
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  };
}
