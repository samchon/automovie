import {
  AutoMovieArchetypeDog,
  AutoMovieArchetypeQuadruped,
  AutoMovieArchetypeQuadrupedEntity,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * A stock dog's paws touch the ground as the film shows them: its drawn paw
 * solids, not only its effectors.
 *
 * Scenarios:
 *
 * 1. Walking 0.75 m/s and trotting 2.69 m/s along 6 m straights that end at
 *    speed, every drawn paw solid stays above the ground within a rigid
 *    contact's press (2 mm) at every 60th of a second, to the plan's end.
 * 2. Through each interior stance, a planted paw's lowest point stays within a
 *    planted foot's slip (5 mm) of where it touched down and within 2 mm of
 *    the ground.
 */
export function test_motions_legged_paw_contact(): void {
  const dog = AutoMovieArchetypeDog.create(
    { mass: 22, cohort: "pet", tempo: 0 },
    43,
  );
  const entity = AutoMovieArchetypeQuadrupedEntity.of(dog);
  const prepared = AutoMovieEngineEntity.prepare(entity);
  const draw = AutoMovieEngineEntity.prepareDraw(dog, prepared);
  const rest = prepared.pose({
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    links: {},
    travels: {},
  });
  const paws = dog
    .shapes()
    .filter((shape: IAutoMoviePhysicalShape): boolean =>
      shape.id.endsWith("Pastern"),
    )
    .map((shape) => ({
      shape,
      bounds: AutoMovieEnginePhysics.preparePhysicalShapeBoundsFromFrame(shape),
      rest: dog.parts.find((part: IAutoMovieModelPart) => part.id === shape.id)!
        .transform!,
    }));
  // The lowest point of a paw solid as the drawn model places its part.
  function lowest(
    drawn: IAutoMovieModel,
    root: IAutoMovieRigidTransform,
    paw: (typeof paws)[number],
  ): IAutoMovieVector3 {
    const { shape, rest, bounds } = paw;
    const drawnPart: IAutoMovieModelPart = drawn.parts.find(
      (part: IAutoMovieModelPart): boolean => part.id === shape.id,
    )!;
    // The solid moves with its part, from the part's rest frame to its drawn
    // one, and the drawn model stands at the pose's root.
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      drawnPart.transform!.rotation,
      AutoMovieEngineQuaternion.inverse(rest.rotation),
    );
    const local: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.add(
        drawnPart.transform!.translation,
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(
            shape.transform.position,
            rest.translation,
          ),
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        turn,
        shape.transform.rotation,
      ),
    };
    const world = bounds(
      AutoMovieEngineVector3.add(
        root.position,
        AutoMovieEngineQuaternion.rotateVector(root.rotation, local.position),
      ),
      AutoMovieEngineQuaternion.multiply(root.rotation, local.rotation),
    );
    return {
      x: (world.min.x + world.max.x) / 2,
      y: world.min.y,
      z: (world.min.z + world.max.z) / 2,
    };
  }
  for (const speed of [0.75, 2.69]) {
    const trajectory = AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: 6 }],
      cruise: speed,
      startSpeed: speed,
      endSpeed: speed,
    });
    if (!trajectory.success) throw new Error(trajectory.reason);
    const moved = AutoMovieMotionLegged.move({
      table: AutoMovieArchetypeQuadruped.species(dog).table,
      body: {
        withers: dog.dimensions.withersHeight!,
        hip: rest.links.leftHindFemur.position.y,
        mass: dog.properties.mass,
      },
      entity,
      trajectory: trajectory.plan,
    });
    if (!moved.success) throw new Error(moved.reason);
    const { plan, footfalls } = moved;
    let deepest: number = Infinity;
    for (let i: number = 0; plan.start + i / 60 <= plan.end; ++i) {
      const pose = plan.pose(plan.start + i / 60);
      const drawn: IAutoMovieModel = draw(pose);
      for (const paw of paws)
        deepest = Math.min(deepest, lowest(drawn, pose.root, paw).y);
    }
    TestValidator.predicate(
      `at ${speed} m/s no paw sinks into the ground (deepest ${deepest} m)`,
      deepest >= -AutoMovieEngineFilmTolerance.RIGID,
    );
    for (const stance of footfalls.stances) {
      if (stance.start <= plan.start || !(stance.end < plan.end)) continue;
      const paw = paws.find(
        ({ shape }): boolean => shape.id === `${stance.effector}Pastern`,
      )!;
      function at(seconds: number): IAutoMovieVector3 {
        const pose = plan.pose(seconds);
        return lowest(draw(pose), pose.root, paw);
      }
      const landed: IAutoMovieVector3 = at(stance.start);
      let slip: number = 0;
      let height: number = 0;
      for (let k: number = 0; k <= 10; ++k) {
        const now: IAutoMovieVector3 = at(
          stance.start + ((stance.end - stance.start) * k) / 10,
        );
        slip = Math.max(
          slip,
          Math.hypot(now.x - landed.x, now.z - landed.z),
        );
        height = Math.max(height, Math.abs(now.y));
      }
      TestValidator.predicate(
        `at ${speed} m/s the ${stance.effector} paw stays planted from ${stance.start} s (slip ${slip} m, height ${height} m)`,
        slip <= AutoMovieEngineFilmTolerance.SLIP &&
          height <= AutoMovieEngineFilmTolerance.RIGID,
      );
    }
  }
}
