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
  const rest = prepared.pose({
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    links: {},
    travels: {},
  });
  const paws: IAutoMoviePhysicalShape[] = dog
    .shapes()
    .filter((shape: IAutoMoviePhysicalShape): boolean =>
      shape.id.endsWith("Pastern"),
    );
  // The lowest point of a paw solid as the drawn model places its part.
  function lowest(
    drawn: IAutoMovieModel,
    root: IAutoMovieRigidTransform,
    shape: IAutoMoviePhysicalShape,
  ): IAutoMovieVector3 {
    const restPart: IAutoMovieModelPart = dog.parts.find(
      (part: IAutoMovieModelPart): boolean => part.id === shape.id,
    )!;
    const drawnPart: IAutoMovieModelPart = drawn.parts.find(
      (part: IAutoMovieModelPart): boolean => part.id === shape.id,
    )!;
    // The solid moves with its part, from the part's rest frame to its drawn
    // one, and the drawn model stands at the pose's root.
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      drawnPart.transform!.rotation,
      AutoMovieEngineQuaternion.inverse(restPart.transform!.rotation),
    );
    const local: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.add(
        drawnPart.transform!.translation,
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(
            shape.transform.position,
            restPart.transform!.translation,
          ),
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        turn,
        shape.transform.rotation,
      ),
    };
    const bounds = AutoMovieEnginePhysics.physicalShapeBounds(root, {
      ...shape,
      transform: local,
    });
    return {
      x: (bounds.min.x + bounds.max.x) / 2,
      y: bounds.min.y,
      z: (bounds.min.z + bounds.max.z) / 2,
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
    for (let i: number = 0; plan.from + i / 60 <= plan.to; ++i) {
      const pose = plan.pose(plan.from + i / 60);
      const drawn: IAutoMovieModel = AutoMovieEngineEntity.draw(
        dog,
        prepared,
        pose,
      );
      for (const shape of paws)
        deepest = Math.min(deepest, lowest(drawn, pose.root, shape).y);
    }
    TestValidator.predicate(
      `at ${speed} m/s no paw sinks into the ground (deepest ${deepest} m)`,
      deepest >= -AutoMovieEngineFilmTolerance.RIGID,
    );
    for (const stance of footfalls.stances) {
      if (stance.start <= plan.from || !(stance.end < plan.to)) continue;
      const shape: IAutoMoviePhysicalShape = paws.find(
        (paw: IAutoMoviePhysicalShape): boolean =>
          paw.id === `${stance.effector}Pastern`,
      )!;
      function at(seconds: number): IAutoMovieVector3 {
        const pose = plan.pose(seconds);
        return lowest(
          AutoMovieEngineEntity.draw(dog, prepared, pose),
          pose.root,
          shape,
        );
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
