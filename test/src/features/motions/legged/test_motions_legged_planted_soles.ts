import {
  type AutoMovieArchetype,
  AutoMovieArchetypeDog,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadruped,
  AutoMovieArchetypeQuadrupedEntity,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * A stock horse and dog keep every planted sole still, on the ground and at its
 * touchdown attitude through its whole stance.
 *
 * Scenarios:
 *
 * 1. At a walk and a trot along a straight trajectory, each sole planted between the
 *    plan's ends stays within 1e-9 m of its touchdown position and of the level
 *    ground at every twentieth of its stance.
 * 2. The sole keeps its touchdown attitude within 1e-9 rad at the same times,
 *    including late stance, where the horse's hind and the dog's fore legs
 *    reach farthest.
 */
export function test_motions_legged_planted_soles(): void {
  const horse = AutoMovieArchetypeHorse.create({}, 1);
  const dog = AutoMovieArchetypeDog.create(
    { mass: 22, cohort: "pet", tempo: 0 },
    43,
  );
  for (const speed of [1.5, 3.6])
    verify(horse, horse.dimensions.withersHeight!, speed);
  for (const speed of [0.75, 2.69])
    verify(dog, dog.dimensions.withersHeight!, speed);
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
    legs: [{ kind: "straight", length: 10 }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  });
  if (!trajectory.success) throw new Error(trajectory.reason);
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

  let slip: number = 0;
  let height: number = 0;
  let turn: number = 0;
  let worst: string = "";
  let stances: number = 0;
  for (const stance of footfalls.stances) {
    if (stance.start <= plan.start || !(stance.end < plan.end)) continue;
    ++stances;
    const sole = (seconds: number): IAutoMovieRigidTransform =>
      reader.pose(plan.pose(seconds)).effectors[stance.effector]!;
    const landed: IAutoMovieRigidTransform = sole(stance.start);
    for (let i: number = 0; i <= 20; ++i) {
      const seconds: number =
        stance.start + ((stance.end - stance.start) * i) / 20;
      const now: IAutoMovieRigidTransform = sole(seconds);
      const away: number = AutoMovieEngineVector3.distance(
        now.position,
        landed.position,
      );
      if (away > slip) {
        slip = away;
        worst = `${stance.effector} at ${seconds} s`;
      }
      height = Math.max(height, Math.abs(now.position.y));
      turn = Math.max(
        turn,
        AutoMovieEngineQuaternion.angle(now.rotation, landed.rotation),
      );
    }
  }
  const name: string = `${model.archetype} at ${speed} m/s`;
  TestValidator.predicate(
    `${name} plants interior stances`,
    () => stances >= 8,
  );
  TestValidator.predicate(
    `${name} keeps each planted sole at its touchdown (worst ${slip} m, ${worst})`,
    () => slip <= 1e-9,
  );
  TestValidator.predicate(
    `${name} keeps each planted sole on the ground (worst ${height} m)`,
    () => height <= 1e-9,
  );
  TestValidator.predicate(
    `${name} keeps each planted sole's attitude (worst ${turn} rad)`,
    () => turn <= 1e-9,
  );
}
