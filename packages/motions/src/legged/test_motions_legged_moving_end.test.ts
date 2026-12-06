import {
  AutoMovieArchetypeDog,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadruped,
  AutoMovieArchetypeQuadrupedEntity,
  type AutoMovieArchetype,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionLegged,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * A legged plan whose trajectory ends moving ends with the trajectory, its feet in the
 * air still swinging forward to the landings their gait gives them.
 *
 * Scenarios:
 *
 * 1. A stock dog trotting at 2.69 m/s and a stock horse trotting at 3.6 m/s down
 *    a 6 m straight that ends at speed end their plans at the trajectory's end.
 * 2. Every sole stays on or above the floor, within 1e-9 m, and the trunk stays
 *    above half its standing height, at every 120th of a second.
 * 3. Each foot's last stance lands after the trajectory's end, and a foot that
 *    lifted before the end is in the air at the end, ahead of its lift-off
 *    plant and moving forward.
 * 4. No cue is named after the plan's end.
 */
export function test_motions_legged_moving_end(): void {
  const dog = AutoMovieArchetypeDog.create(
    { mass: 22, cohort: "pet", tempo: 0 },
    43,
  );
  verify(dog, dog.dimensions.withersHeight!, 2.69);
  const horse = AutoMovieArchetypeHorse.create({}, 1);
  verify(horse, horse.dimensions.withersHeight!, 3.6);
}

function verify<Affordance extends string, Dimension extends string>(
  model: AutoMovieArchetype<Affordance, Dimension>,
  withers: number,
  speed: number,
): void {
  const entity = AutoMovieArchetypeQuadrupedEntity.of(model);
  const reader = AutoMovieEngineEntity.prepare(entity);
  const rest = reader.pose({
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    links: {},
    travels: {},
  });
  const trajectory = AutoMovieEngineMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 6 }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  });
  if (!trajectory.success) throw new Error(trajectory.reason);
  const ending: number = trajectory.plan.knots[trajectory.plan.knots.length - 1]!;
  const moved = AutoMovieMotionLegged.move({
    table: AutoMovieArchetypeQuadruped.species(model).table,
    body: {
      withers,
      hip: rest.links.leftHindFemur.position.y,
      mass: model.properties.mass,
    },
    entity,
    trajectory: trajectory.plan,
  });
  if (!moved.success) throw new Error(moved.reason);
  const { plan, footfalls } = moved;
  const name: string = `${model.archetype} at ${speed} m/s`;
  TestValidator.predicate(
    `${name} ends with its trajectory`,
    nclose(plan.end, ending, 1e-12),
  );

  let sole: number = Infinity;
  let trunk: number = Infinity;
  for (let i: number = 0; plan.start + i / 120 <= plan.end; ++i) {
    const posed = reader.pose(plan.pose(plan.start + i / 120));
    trunk = Math.min(trunk, posed.links.trunk.position.y);
    for (const foot of entity.effectors)
      sole = Math.min(sole, posed.effectors[foot.id]!.position.y);
  }
  TestValidator.predicate(
    `${name} keeps every sole on or above the floor (lowest ${sole} m)`,
    sole >= -1e-9,
  );
  TestValidator.predicate(
    `${name} keeps its trunk above half its standing height (lowest ${trunk} m)`,
    trunk > rest.links.trunk.position.y / 2,
  );

  for (const foot of entity.effectors) {
    const own: IAutoMovieMotionLegged.IStance[] = footfalls.stances.filter(
      (stance: IAutoMovieMotionLegged.IStance): boolean =>
        stance.effector === foot.id,
    );
    const final: IAutoMovieMotionLegged.IStance = own[own.length - 1]!;
    TestValidator.predicate(
      `${name} ${foot.id} lands its last stance after the trajectory's end`,
      final.start > ending,
    );
    const lifted: IAutoMovieMotionLegged.IStance = own[own.length - 2]!;
    if (!(lifted.end < ending)) continue;
    function at(seconds: number): IAutoMovieVector3 {
      return reader.pose(plan.pose(seconds)).effectors[foot.id]!.position;
    }
    const off: IAutoMovieVector3 = at(lifted.end);
    const now: IAutoMovieVector3 = at(ending);
    const before: IAutoMovieVector3 = at(ending - 1 / 120);
    TestValidator.predicate(
      `${name} ${foot.id} swings forward at the end, ahead of its lift-off`,
      now.y > 0 && now.z > off.z && now.z >= before.z,
    );
  }
  TestValidator.predicate(
    `${name} names no cue after its end`,
    footfalls.instants.every(
      (instant: { time: number }): boolean => instant.time <= plan.end,
    ),
  );
}
