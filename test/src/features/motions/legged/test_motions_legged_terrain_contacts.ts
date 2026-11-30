import {
  AutoMovieArchetypeEquineGait,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadrupedEntity,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionCourse,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCourse,
  IAutoMovieMotionGround,
  IAutoMovieMotionLegged,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * The horse plants its hoof on the uneven surface and turns the contact's up
 * toward its normal. The surface normals are read while planning the plants.
 * The returned footfall times agree with the same course and height field
 * without normals. A field that returns `null` keeps the original poses.
 *
 * @evidence contracts/development/testing.md#behavioral-verification The public legged SDK plans an actual horse, then the entity reader supplies its world hoof contact.
 * @evidence contracts/development/testing.md#independent-expectations The contact's height and up are checked against the height function and its analytic gradient.
 */
export function test_motions_legged_terrain_contacts(): void {
  const horse = AutoMovieArchetypeHorse.create({}, 1);
  const entity = AutoMovieArchetypeQuadrupedEntity.of(horse);
  const reader = AutoMovieEngineEntity.prepare(entity);
  const motion: IAutoMovieMotionCourse.IResult =
    AutoMovieEngineMotionCourse.plan({
      start: { x: 0, z: 0, heading: 20 },
      legs: [{ kind: "straight", length: 9 }],
      cruise: 1.5,
      startSpeed: 1.5,
      endSpeed: 1.5,
    });
  if (!motion.success) throw new Error(motion.reason);
  const props = {
    table: AutoMovieArchetypeEquineGait.TABLE,
    body: { withers: horse.dimensions.withersHeight!, hip: 0.98, mass: 500 },
    entity,
    course: motion.plan,
  };
  const ground: IAutoMovieMotionGround = {
    height: (x: number, z: number): number =>
      0.06 * x + 0.08 * z + 0.005 * z * z,
  };
  let normalReads: number = 0;
  const terrain = AutoMovieMotionLegged.move({
    ...props,
    ground: {
      ...ground,
      normal: (_x: number, z: number): IAutoMovieVector3 => {
        ++normalReads;
        return { x: -0.06, y: 1, z: -0.08 - 0.01 * z };
      },
    },
  });
  if (!terrain.success) throw new Error(terrain.reason);
  const heightOnly = AutoMovieMotionLegged.move({ ...props, ground });
  if (!heightOnly.success) throw new Error(heightOnly.reason);
  const unavailable = AutoMovieMotionLegged.move({
    ...props,
    ground: { ...ground, normal: (): null => null },
  });
  if (!unavailable.success) throw new Error(unavailable.reason);

  const plannedReads: number = normalReads;
  TestValidator.predicate(
    "terrain normals are read while planning",
    plannedReads > 0,
  );
  TestValidator.equals(
    "terrain normals keep every stance",
    terrain.footfalls.stances,
    heightOnly.footfalls.stances,
  );
  TestValidator.equals(
    "terrain normals keep every motion instant",
    terrain.plan.instants,
    heightOnly.plan.instants,
  );

  const stance: IAutoMovieMotionLegged.IStance | undefined =
    terrain.footfalls.stances.find(
      (stance: IAutoMovieMotionLegged.IStance): boolean =>
        stance.effector === "leftFore" &&
        stance.start > 1 &&
        Number.isFinite(stance.end),
    );
  if (stance === undefined) throw new Error("No moving left fore stance");
  const duration: number = stance.end - stance.start;
  const earlier: number = stance.start + duration / 4;
  const later: number = stance.end - duration / 4;
  const early: IAutoMovieRigidTransform = reader.pose(
    terrain.plan.pose(earlier),
  ).effectors[stance.effector]!;
  const late: IAutoMovieRigidTransform = reader.pose(terrain.plan.pose(later))
    .effectors[stance.effector]!;
  const tolerance: number = 10 * AutoMovieEngineMotionChain.REACH_TOLERANCE;
  TestValidator.predicate(
    "the planted hoof stays on the surface at one position",
    AutoMovieEngineVector3.distance(early.position, late.position) <=
      tolerance &&
      Math.abs(
        early.position.y - ground.height(early.position.x, early.position.z),
      ) <= tolerance,
  );
  for (const contact of [early, late]) {
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      contact.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: -0.06,
      y: 1,
      z: -0.08 - 0.01 * contact.position.z,
    });
    TestValidator.predicate(
      "the planted hoof's up follows the surface normal",
      AutoMovieEngineVector3.distance(up, normal) <= tolerance,
    );
  }
  TestValidator.equals(
    "the same contact survives a shuffled read",
    reader.pose(terrain.plan.pose(earlier)).effectors[stance.effector],
    early,
  );
  TestValidator.equals(
    "sampling reads no terrain normals",
    normalReads,
    plannedReads,
  );
  TestValidator.equals(
    "unknown normals keep height-only poses through a stride",
    [earlier, later, stance.end + duration / 4].map((seconds: number) =>
      unavailable.plan.pose(seconds),
    ),
    [earlier, later, stance.end + duration / 4].map((seconds: number) =>
      heightOnly.plan.pose(seconds),
    ),
  );
}
