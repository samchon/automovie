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
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * A steady trot reflects paired joint frames half a stride apart.
 *
 * Scenarios:
 *
 * 1. The stock horse and dog reflect both limb pairs halfway through stance.
 * 2. Both bodies reflect both swings at a quarter, a half and three quarters of
 *    swing, including the horse's hind swing whose stifle lies on opposite
 *    sides of the line from the hip to the fetlock at lift-off and touchdown.
 * 3. Around the second where that stifle crosses the line, found by bisection, the
 *    joints keep their mirrored frames and turn less than 0.005 radians over
 *    100 microseconds.
 */
export function test_motions_legged_mirrored_pose(): void {
  const horse = AutoMovieArchetypeHorse.create({}, 1);
  verify(horse, horse.dimensions.withersHeight!, 3.6);
  const dog = AutoMovieArchetypeDog.create(
    {
      mass: 22,
      cohort: "pet",
      tempo: 0,
      collar: {
        width: 0.02,
        thickness: 0.003,
        leadLength: 0.6,
        leadRadius: 0.004,
      },
    },
    43,
  );
  verify(dog, dog.dimensions.withersHeight!, 2.69);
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
  for (const limb of ["Fore", "Hind"] as const) {
    const left = entity.effectors.find((foot) => foot.id === `left${limb}`)!;
    const right = entity.effectors.find((foot) => foot.id === `right${limb}`)!;
    const leftRows = footfalls.stances.filter(
      (row) => row.effector === left.id,
    );
    const rightRows = footfalls.stances.filter(
      (row) => row.effector === right.id,
    );
    const start = leftRows[1]!;
    const land = leftRows[2]!;
    const rightIndex = rightRows.findIndex((row) => row.start > start.start);
    const mirroredStart = rightRows[rightIndex]!;
    const mirroredLand = rightRows[rightIndex + 1]!;
    const halfPeriod: number = (land.start - start.start) / 2;
    TestValidator.predicate(
      `${model.archetype} ${limb} stance is half a stride apart`,
      () =>
        nclose(mirroredStart.start - start.start, halfPeriod, 1e-9) &&
        nclose(mirroredStart.end - start.end, halfPeriod, 1e-9) &&
        nclose(mirroredLand.start - land.start, halfPeriod, 1e-9),
    );

    function compare(phase: string, leftTime: number, rightTime: number): void {
      const leftPose = plan.pose(leftTime);
      const rightPose = plan.pose(rightTime);
      const first = reader.pose(leftPose);
      const second = reader.pose(rightPose);
      left.chain.forEach((link, index) => {
        const a = first.links[link];
        const b = second.links[right.chain[index]!];
        const point = AutoMovieEngineVector3.subtract(
          a.position,
          leftPose.root.position,
        );
        const mirrored = AutoMovieEngineVector3.subtract(
          b.position,
          rightPose.root.position,
        );
        const reflected: IAutoMovieVector3 = {
          x: -point.x,
          y: point.y,
          z: point.z,
        };
        const q: IAutoMovieQuaternion = a.rotation;
        const rotation: IAutoMovieQuaternion = {
          x: q.x,
          y: -q.y,
          z: -q.z,
          w: q.w,
        };
        TestValidator.predicate(
          `${model.archetype} ${link} mirrors during ${phase}`,
          () =>
            vclose(mirrored, reflected, 1e-7) &&
            qclose(b.rotation, rotation, 1e-12),
        );
      });
    }
    const stand: number = (start.start + start.end) / 2;
    compare("stance", stand, stand + halfPeriod);
    for (const progress of [0.25, 0.5, 0.75]) {
      const time: number = start.end + (land.start - start.end) * progress;
      compare(`swing ${progress}`, time, time + halfPeriod);
    }
    if (model.archetype === "horse" && limb === "Hind") {
      // The stifle's side of the line from the hip to the fetlock, about the
      // hindquarters' lateral axis.
      const side = (seconds: number): number => {
        const posed = reader.pose(plan.pose(seconds));
        const hip = posed.links[left.chain[0]!].position;
        const fetlock = posed.links[left.chain[3]!].position;
        return AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.cross(
            AutoMovieEngineQuaternion.rotateVector(
              posed.links.hindquarters.rotation,
              { x: 1, y: 0, z: 0 },
            ),
            AutoMovieEngineVector3.subtract(fetlock, hip),
          ),
          AutoMovieEngineVector3.subtract(
            posed.links[left.chain[1]!].position,
            hip,
          ),
        );
      };
      let low: number = start.end + 1e-6;
      let high: number = land.start - 1e-6;
      TestValidator.predicate(
        "the hind swing's stifle lies on opposite sides of the hip-to-fetlock line at its ends",
        () => side(low) * side(high) < 0,
      );
      const lifted: number = Math.sign(side(low));
      for (let i: number = 0; i < 48; ++i) {
        const middle: number = (low + high) / 2;
        if (Math.sign(side(middle)) === lifted) low = middle;
        else high = middle;
      }
      const straight: number = (low + high) / 2;
      const earlier: number = straight - 0.00005;
      const later: number = straight + 0.00005;
      compare("before the straight point", earlier, earlier + halfPeriod);
      compare("after the straight point", later, later + halfPeriod);
      const before = reader.pose(plan.pose(earlier));
      const after = reader.pose(plan.pose(later));
      for (const link of left.chain)
        TestValidator.predicate(
          `${link} turns less than 0.005 radians across the straight point`,
          () =>
            AutoMovieEngineQuaternion.angle(
              before.links[link].rotation,
              after.links[link].rotation,
            ) < 0.005,
        );
    }
  }
}
