import {
  AutoMovieArchetypeEquineGait,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadrupedEntity,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEngineWorld,
} from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionLegged,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldGroundSample,
  IAutoMovieWorldSurface,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * A stock horse reads its support height and normal while placing its steps.
 *
 * Scenarios:
 *
 * 1. A planted hoof on a baked heightfield stays still and its up follows the
 *    field's analytic normal. Paired and split callbacks give the same poses in
 *    shuffled order and read support normals only during preparation.
 * 2. Beyond the field's footprint a missed plant uses the fallback height and the
 *    hoof's rest attitude turned to the trajectory heading.
 * 3. A downward normal is refused at the first affected hoof in either callback
 *    form.
 * 4. Over the field the hock still folds mid-swing, and the folded leg's sole
 *    stays where the unfolded leg puts it. Preparing the legs fits the body at
 *    their key times, reading the same heights in either callback form.
 *
 * @evidence contracts/development/testing.md#behavioral-verification The public legged SDK plans an actual horse using paired engine world hits. The entity reader supplies its hoof contact.
 * @evidence contracts/development/testing.md#independent-expectations The contact's height and up are checked against the height function and its analytic gradient.
 */
export function test_motions_legged_terrain_contacts(): void {
  const horse = AutoMovieArchetypeHorse.create({}, 1);
  const entity = AutoMovieArchetypeQuadrupedEntity.of(horse);
  const reader = AutoMovieEngineEntity.prepare(entity);
  const heading: number = 20;
  const motion: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading },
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
    trajectory: motion.plan,
  };
  const height = (x: number, z: number): number =>
    0.06 * x + 0.08 * z + 0.005 * x * z;
  const fieldEnd: number = 4.5;
  const surface: IAutoMovieWorldSurface = AutoMovieEngineWorld.heightfield({
    id: "terrain",
    polygon: [
      { x: -2, z: -2 },
      { x: 10, z: -2 },
      { x: 10, z: fieldEnd },
      { x: -2, z: fieldEnd },
    ],
    origin: { x: -2, z: -2 },
    spacing: { x: 2, z: 2 },
    columns: 7,
    rows: 8,
    height: ({ x, z }): number => height(x, z),
    walkable: true,
  });
  const surfaces: readonly IAutoMovieWorldSurface[] = [surface];
  const groundHeight = AutoMovieEngineWorld.prepareGroundHeight(surfaces);
  const groundSample = AutoMovieEngineWorld.prepareGroundSample(surfaces);
  const ground: IAutoMovieMotionGround = {
    height: (x: number, z: number): number => groundHeight({ x, z }) ?? 0,
  };
  let pairedReads: number = 0;
  let heightReads: number = 0;
  let normalReads: number = 0;
  let missedReads: number = 0;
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
        const sample: IAutoMovieWorldGroundSample | null = groundSample({
          x,
          z,
        });
        if (sample === null) ++missedReads;
        return sample ?? { height: 0, normal: null };
      },
    },
  });
  if (!terrain.success) throw new Error(terrain.reason);
  const terrainPlan = terrain.plan;
  let splitHeights: number = 0;
  let splitNormals: number = 0;
  const split = AutoMovieMotionLegged.move({
    ...props,
    ground: {
      height: (x: number, z: number): number => {
        ++splitHeights;
        return ground.height(x, z);
      },
      normal: (x: number, z: number): IAutoMovieVector3 | null => {
        ++splitNormals;
        return groundSample({ x, z })?.normal ?? null;
      },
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
  const foldHeights: number = heightReads;
  TestValidator.equals(
    "each stance reads one paired world hit and no normal in preparation",
    [plannedReads, normalReads],
    [terrain.footfalls.stances.length, 0],
  );
  TestValidator.equals(
    "split callbacks read one height and normal per plant, and the paired form's key-time heights, during preparation",
    [splitHeights - plannedReads, splitNormals],
    [foldHeights, plannedReads],
  );
  const unfolded = AutoMovieMotionLegged.move({
    ...props,
    entity: {
      ...entity,
      effectors: entity.effectors.map((effector) => {
        const plain = { ...effector };
        delete plain.swingFold;
        return plain;
      }),
    },
    ground,
  });
  if (!unfolded.success) throw new Error(unfolded.reason);
  const folding: IAutoMovieMotionLegged.IStance =
    terrain.footfalls.stances.find(
      (row: IAutoMovieMotionLegged.IStance): boolean =>
        row.effector === "leftHind" && row.count === 2,
    )!;
  const lifted: number = folding.end;
  const landed: number = terrain.footfalls.stances.find(
    (row: IAutoMovieMotionLegged.IStance): boolean =>
      row.effector === "leftHind" && row.count === 3,
  )!.start;
  const midswing: number = (lifted + landed) / 2;
  const foldedPose = heightOnly.plan.pose(midswing);
  const unfoldedPose = unfolded.plan.pose(midswing);
  TestValidator.predicate(
    "the hock folds over terrain with its sole unchanged",
    () =>
      foldHeights > 0 &&
      AutoMovieEngineQuaternion.angle(
        foldedPose.links.leftHindCannon!,
        unfoldedPose.links.leftHindCannon!,
      ) > 0.1 &&
      vclose(
        reader.pose(foldedPose).effectors.leftHind!.position,
        reader.pose(unfoldedPose).effectors.leftHind!.position,
        1e-9,
      ),
  );
  TestValidator.predicate(
    "the route both hits and misses the world surface",
    () => missedReads > 0 && missedReads < plannedReads,
  );
  TestValidator.equals(
    "terrain normals keep every stance",
    terrain.footfalls.stances,
    heightOnly.footfalls.stances,
  );
  TestValidator.equals(
    "terrain normals keep every motion instant",
    terrainPlan.instants,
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
  function foreContact(seconds: number): IAutoMovieRigidTransform {
    return reader.pose(terrainPlan.pose(seconds)).effectors.leftFore!;
  }
  const early: IAutoMovieRigidTransform = foreContact(earlier);
  const late: IAutoMovieRigidTransform = foreContact(later);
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
    foreContact(earlier),
    early,
  );
  const missed: IAutoMovieMotionLegged.IStance | undefined =
    terrain.footfalls.stances.find(
      (row: IAutoMovieMotionLegged.IStance): boolean =>
        row.effector === "leftFore" &&
        row.start > 4 &&
        Number.isFinite(row.end),
    );
  if (missed === undefined)
    throw new Error("No left fore stance past the field");
  const outside: number = missed.start + (missed.end - missed.start) / 4;
  const flat: IAutoMovieRigidTransform = foreContact(outside);
  const rest: IAutoMovieRigidTransform = reader.pose({
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    links: {},
    travels: {},
  }).effectors.leftFore!;
  const headingRotation: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(heading);
  TestValidator.predicate(
    "a missed plant uses the fallback height and rest attitude at the heading",
    () =>
      flat.position.z > fieldEnd &&
      nclose(flat.position.y, 0, tolerance) &&
      qclose(
        flat.rotation,
        AutoMovieEngineQuaternion.multiply(
          headingRotation,
          rest.rotation,
        ),
        1e-12,
      ),
  );
  const seconds: number[] = [
    outside,
    later,
    earlier,
    stance.end + duration / 4,
  ];
  TestValidator.equals(
    "paired and split terrain lookups produce the same poses",
    seconds.map((second: number) => terrainPlan.pose(second)),
    seconds.map((second: number) => split.plan.pose(second)),
  );
  TestValidator.equals(
    "pose sampling reads no further support normals",
    [pairedReads, normalReads, splitNormals],
    [plannedReads, 0, plannedReads],
  );
  TestValidator.predicate(
    "both body fits continue reading scalar terrain heights at sample times",
    () => heightReads > 0 && splitHeights > plannedReads,
  );
  TestValidator.equals(
    "unknown normals keep height-only poses through a stride",
    seconds.map((second: number) => unavailable.plan.pose(second)),
    seconds.map((second: number) => heightOnly.plan.pose(second)),
  );
  const downward: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const invalid: readonly IAutoMovieMotionGround[] = [
    { height: () => 0, sample: () => ({ height: 0, normal: downward }) },
    { height: () => 0, normal: () => downward },
  ];
  for (const ground of invalid) {
    const refused = AutoMovieMotionLegged.move({ ...props, ground });
    TestValidator.predicate(
      "the first hoof refuses a downward support normal during preparation",
      () =>
        !refused.success &&
        refused.axis === "ground.normal" &&
        refused.value === "leftFore",
    );
  }
}
