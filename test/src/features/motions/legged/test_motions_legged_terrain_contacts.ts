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
  AutoMovieEngineWorld,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCourse,
  IAutoMovieMotionGround,
  IAutoMovieMotionLegged,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldGroundSample,
  IAutoMovieWorldSurface,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * The horse plants its hoof on a baked world heightfield and turns the
 * contact's up toward its normal. Each plant reads its height and normal
 * together once while planning. The split callbacks give the same poses. The
 * returned footfall times agree with the same course and height field without
 * normals. A field that returns `null` keeps the original poses.
 *
 * @evidence contracts/development/testing.md#behavioral-verification The public legged SDK plans an actual horse using paired engine world hits. The entity reader supplies its hoof contact.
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
  const height = (x: number, z: number): number =>
    0.06 * x + 0.08 * z + 0.005 * x * z;
  const surface: IAutoMovieWorldSurface = AutoMovieEngineWorld.heightfield({
    id: "terrain",
    polygon: [
      { x: -2, z: -2 },
      { x: 10, z: -2 },
      { x: 10, z: 12 },
      { x: -2, z: 12 },
    ],
    origin: { x: -2, z: -2 },
    spacing: { x: 2, z: 2 },
    columns: 7,
    rows: 8,
    height: ({ x, z }): number => height(x, z),
    walkable: true,
  });
  const surfaces: readonly IAutoMovieWorldSurface[] = [surface];
  const ground: IAutoMovieMotionGround = {
    height: (x: number, z: number): number =>
      AutoMovieEngineWorld.groundHeight(surfaces, { x, z }) ?? 0,
  };
  let pairedReads: number = 0;
  let heightReads: number = 0;
  let normalReads: number = 0;
  const terrain = AutoMovieMotionLegged.move({
    ...props,
    ground: {
      height: (x: number, z: number): number => {
        ++heightReads;
        return ground.height(x, z);
      },
      normal: (): null => {
        ++normalReads;
        return null;
      },
      sample: (x: number, z: number): IAutoMovieWorldGroundSample => {
        ++pairedReads;
        return (
          AutoMovieEngineWorld.groundSample(surfaces, { x, z }) ?? {
            height: 0,
            normal: null,
          }
        );
      },
    },
  });
  if (!terrain.success) throw new Error(terrain.reason);
  const split = AutoMovieMotionLegged.move({
    ...props,
    ground: {
      ...ground,
      normal: (x: number, z: number): IAutoMovieVector3 | null =>
        AutoMovieEngineWorld.groundSample(surfaces, { x, z })?.normal ?? null,
    },
  });
  if (!split.success) throw new Error(split.reason);
  const heightOnly = AutoMovieMotionLegged.move({ ...props, ground });
  if (!heightOnly.success) throw new Error(heightOnly.reason);
  const unavailable = AutoMovieMotionLegged.move({
    ...props,
    ground: { ...ground, normal: (): null => null },
  });
  if (!unavailable.success) throw new Error(unavailable.reason);

  const plannedReads: number = pairedReads;
  TestValidator.equals(
    "each stance reads one paired world hit in preparation",
    [plannedReads, heightReads, normalReads],
    [terrain.footfalls.stances.length, 0, 0],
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
      Math.abs(early.position.y - height(early.position.x, early.position.z)) <=
        tolerance,
  );
  for (const contact of [early, late]) {
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      contact.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: -0.06 - 0.005 * contact.position.z,
      y: 1,
      z: -0.08 - 0.005 * contact.position.x,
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
  const seconds: number[] = [earlier, later, stance.end + duration / 4];
  TestValidator.equals(
    "paired and split terrain lookups produce the same poses",
    seconds.map((second: number) => terrain.plan.pose(second)),
    seconds.map((second: number) => split.plan.pose(second)),
  );
  TestValidator.equals(
    "pose sampling reads no further support normals",
    [pairedReads, normalReads],
    [plannedReads, 0],
  );
  TestValidator.equals(
    "unknown normals keep height-only poses through a stride",
    seconds.map((second: number) => unavailable.plan.pose(second)),
    seconds.map((second: number) => heightOnly.plan.pose(second)),
  );
}
