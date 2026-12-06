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
  AutoMovieQuadrupedLink,
  IAutoMovieEffector,
  IAutoMovieMotionPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * The stock horse and dog shape their swing without moving an authored plant.
 *
 * Scenarios:
 *
 * 1. The stock entity with swing folds changes the midpoint articulation of each
 *    leg in a walk and a trot. Its planned stance windows, event times, and the
 *    resolved sole positions and rotations agree with the same rig without the
 *    fold annotation.
 * 2. Plant and lift-off quaternions are identical. The nearby swing joins them
 *    continuously, and the same times read backwards give the same pose.
 * 3. In the horse's and the dog's trot, every link of each leg turns continuously
 *    through one whole swing: splitting the swing's fastest 2 ms step into
 *    sixteen leaves no sixteenth with more than a quarter of that step's turn,
 *    so no closure branch jumps.
 * 4. A fold naming the chain's first or tip link instead of its next-to-last
 *    refuses on `entity.effectors.swingFold` at its effector.
 */
export function test_motions_legged_swing_fold(): void {
  const horse = AutoMovieArchetypeHorse.create({}, 1);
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
  verify(horse, horse.dimensions.withersHeight!, 1.5, false);
  verify(horse, horse.dimensions.withersHeight!, 3.6, true);
  verify(dog, dog.dimensions.withersHeight!, 0.75, false);
  verify(dog, dog.dimensions.withersHeight!, 2.69, true);
  refuse(horse, horse.dimensions.withersHeight!);
}

function refuse<Affordance extends string, Dimension extends string>(
  model: AutoMovieArchetype<Affordance, Dimension>,
  withers: number,
): void {
  const entity = AutoMovieArchetypeQuadrupedEntity.of(model);
  const trajectory = AutoMovieEngineMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 3 }],
    cruise: 1.5,
    startSpeed: 1.5,
    endSpeed: 1.5,
  });
  if (!trajectory.success) throw new Error(trajectory.reason);
  for (const [label, change] of [
    [
      "a fold on the chain's first link",
      (fold: IAutoMovieEffector.ISwingFold<AutoMovieQuadrupedLink>) => ({
        ...fold,
        link: "leftHindFemur" as const,
      }),
    ],
    [
      "a fold on the chain's tip link",
      (fold: IAutoMovieEffector.ISwingFold<AutoMovieQuadrupedLink>) => ({
        ...fold,
        link: "leftHindPastern" as const,
      }),
    ],
  ] as const) {
    const refused = AutoMovieMotionLegged.move({
      table: AutoMovieArchetypeQuadruped.species(model).table,
      body: {
        withers,
        hip: 0.98,
        mass: model.properties.mass,
      },
      entity: {
        ...entity,
        effectors: entity.effectors.map((effector) =>
          effector.id === "leftHind"
            ? { ...effector, swingFold: change(effector.swingFold!) }
            : effector,
        ),
      },
      trajectory: trajectory.plan,
    });
    TestValidator.predicate(
      `${label} refuses on the effector's swing fold`,
      () =>
        !refused.success &&
        refused.axis === "entity.effectors.swingFold" &&
        refused.value === "leftHind",
    );
  }
}

function verify<Affordance extends string, Dimension extends string>(
  model: AutoMovieArchetype<Affordance, Dimension>,
  withers: number,
  speed: number,
  dense: boolean,
): void {
  const entity = AutoMovieArchetypeQuadrupedEntity.of(model);
  const reader = AutoMovieEngineEntity.prepare(entity);
  const hip = reader.pose({
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    links: {},
    travels: {},
  }).links.leftHindFemur.position.y;
  const trajectory = AutoMovieEngineMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 10 }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  });
  if (!trajectory.success) throw new Error(trajectory.reason);
  const props = {
    table: AutoMovieArchetypeQuadruped.species(model).table,
    body: { withers, hip, mass: model.properties.mass },
    entity,
    trajectory: trajectory.plan,
  };
  const folded = AutoMovieMotionLegged.move(props);
  if (!folded.success) throw new Error(folded.reason);
  const straight = AutoMovieMotionLegged.move({
    ...props,
    entity: {
      ...entity,
      effectors: entity.effectors.map((effector) => {
        const original = { ...effector };
        delete original.swingFold;
        return original;
      }),
    },
  });
  if (!straight.success) throw new Error(straight.reason);
  TestValidator.equals(
    "folding preserves stance windows",
    folded.footfalls.stances,
    straight.footfalls.stances,
  );
  TestValidator.equals(
    "folding preserves motion event times",
    folded.plan.instants,
    straight.plan.instants,
  );

  const before: Map<
    number,
    IAutoMovieMotionPose<AutoMovieQuadrupedLink>
  > = new Map();
  const read = (
    seconds: number,
  ): IAutoMovieMotionPose<AutoMovieQuadrupedLink> => {
    const known = before.get(seconds);
    if (known !== undefined) return known;
    const pose = folded.plan.pose(seconds);
    before.set(seconds, pose);
    const baseline = straight.plan.pose(seconds);
    const expected = reader.pose(baseline);
    const actual = reader.pose(pose);
    for (const effector of entity.effectors) {
      const old = expected.effectors[effector.id]!;
      const sole = actual.effectors[effector.id]!;
      TestValidator.predicate(
        `${effector.id} preserves its world sole at ${seconds}`,
        () =>
          vclose(sole.position, old.position, 1e-9) &&
          qclose(sole.rotation, old.rotation, 1e-12),
      );
    }
    return pose;
  };

  for (const effector of entity.effectors) {
    const stances = folded.footfalls.stances.filter(
      (stance) => stance.effector === effector.id,
    );
    const joint = effector.swingFold!.link;
    let changed = false;
    stances.slice(1).forEach((stance, index) => {
      const lift = stances[index]!.end;
      const land = stance.start;
      const epsilon = 1e-7;
      if (
        lift - epsilon < folded.plan.start ||
        land + epsilon > folded.plan.end ||
        land - lift <= epsilon * 2
      )
        return;
      const middle = lift + (land - lift) / 2;
      const pose = read(middle);
      changed ||=
        AutoMovieEngineQuaternion.angle(
          pose.links[joint]!,
          straight.plan.pose(middle).links[joint]!,
        ) > 0.1;
      for (const [edge, nearby, planted] of [
        [lift, lift + epsilon, lift - epsilon],
        [land, land - epsilon, land + epsilon],
      ] as const) {
        const at = read(edge);
        const swing = read(nearby);
        const held = read(planted);
        const expectedAt = straight.plan.pose(edge);
        const expectedHeld = straight.plan.pose(planted);
        for (const link of effector.chain) {
          TestValidator.predicate(
            `${link} keeps its plant and edge at ${edge}`,
            () =>
              identical(at.links[link]!, expectedAt.links[link]!) &&
              identical(held.links[link]!, expectedHeld.links[link]!),
          );
          TestValidator.predicate(
            `${link} joins its edge at ${edge}`,
            () =>
              AutoMovieEngineQuaternion.angle(
                at.links[link]!,
                swing.links[link]!,
              ) < 3e-5,
          );
        }
      }
    });
    TestValidator.predicate(
      `${joint} follows the gait's swing fold`,
      () => changed,
    );
  }
  if (dense)
    for (const effector of entity.effectors) {
      const stances = folded.footfalls.stances.filter(
        (stance) => stance.effector === effector.id,
      );
      const lift = stances[1]!.end;
      const land = stances[2]!.start;
      const turn = (from: number, to: number): [number, string] => {
      const first = reader.pose(folded.plan.pose(from));
      const second = reader.pose(folded.plan.pose(to));
      let most = 0;
      let which = "";
      for (const link of effector.chain) {
        const angle = AutoMovieEngineQuaternion.angle(
          first.links[link].rotation,
          second.links[link].rotation,
        );
        if (angle > most) {
          most = angle;
          which = link;
        }
      }
      return [most, which];
    };
      // The fastest 2 ms step of the swing.
      const step = 0.002;
      let fastest = 0;
      let at = lift;
      for (let seconds = lift; seconds < land; seconds += step) {
        const [most] = turn(seconds, Math.min(seconds + step, land));
        if (most > fastest) {
          fastest = most;
          at = seconds;
        }
      }
      // A continuous turn spreads over sixteen sub-steps of that step; a jump
      // stays whole in one.
      let largest = 0;
      let link = "";
      const end = Math.min(at + step, land);
      for (let i = 0; i < 16; ++i) {
        const [most, which] = turn(
          at + ((end - at) * i) / 16,
          at + ((end - at) * (i + 1)) / 16,
        );
        if (most > largest) {
          largest = most;
          link = which;
        }
      }
      TestValidator.predicate(
        `${model.archetype} ${effector.id} turns continuously through its swing (${link} turns ${largest} of ${fastest} rad in a sixteenth of the fastest step at ${at} s)`,
        () => fastest > 0 && largest <= fastest / 4,
      );
    }
  for (const [seconds, expected] of [...before].sort(([a], [b]) => b - a)) {
    const actual = folded.plan.pose(seconds);
    TestValidator.predicate(
      `reading ${seconds} in reverse preserves the full pose`,
      () =>
        vclose(actual.root.position, expected.root.position, 0) &&
        identical(actual.root.rotation, expected.root.rotation) &&
        entity.effectors.every((effector) =>
          effector.chain.every((link) =>
            identical(actual.links[link]!, expected.links[link]!),
          ),
        ),
    );
  }
}

function identical(
  actual: IAutoMovieQuaternion,
  expected: IAutoMovieQuaternion,
): boolean {
  return vclose(actual, expected, 0) && nclose(actual.w, expected.w, 0);
}
