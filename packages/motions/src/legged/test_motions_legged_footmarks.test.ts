import {
  AutoMovieArchetypeEquineGait,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadrupedEntity,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionTrajectoryPlanner,
  type AutoMovieEngineGroundImprint,
} from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * One loaded horse footfall leaves its authored patch in yielding ground.
 *
 * Scenarios:
 *
 * 1. A measured planted hoof loads the patch at touchdown. Its independently
 *    derived depth persists after lift-off even though the foot is no longer sunk.
 * 2. A later movement on the prepared impression plants its hoof 5 mm lower
 *    while holding its position and rest attitude. A rigid control stays level.
 * 3. Unknown or duplicate stances, a detached patch and an unusable original
 *    ground refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the measured hoof, load and persistence, rigid control and input refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Places a stock horse, prepares its ground impression and places a subsequent movement on that history through the public legged SDK.
 * @evidence contracts/development/testing.md#independent-expectations Uses a four-by-six grid rectangle, an exact pressure-derived depth, and the movement's independent touchdown and lift-off. The later route repeats the same placement on yielding and rigid ground.
 */
export function test_motions_legged_footmarks(): void {
  const horse = AutoMovieArchetypeHorse.create({}, 1);
  const entity = AutoMovieArchetypeQuadrupedEntity.of(horse);
  const reader = AutoMovieEngineEntity.prepare(entity);
  const ground: IAutoMovieMotionGround = { height: (): number => 0 };
  const course = {
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight" as const, length: 3 }],
    cruise: 1.5,
    startSpeed: 1.5,
    endSpeed: 1.5,
  };
  const trajectory = AutoMovieEngineMotionTrajectoryPlanner.plan(course);
  if (!trajectory.success) throw new Error(trajectory.reason);
  const mover = {
    table: AutoMovieArchetypeEquineGait.TABLE,
    body: { withers: horse.dimensions.withersHeight!, hip: 0.98, mass: 500 },
    entity,
  };
  const moved = AutoMovieMotionLegged.move({
    ...mover,
    ground,
    trajectory: trajectory.plan,
  });
  if (!moved.success) throw new Error(moved.reason);
  const { footfalls, plan } = moved;
  const stanceIndex: number = footfalls.stances.findIndex(
    ({ start, end }): boolean => plan.start < start && end < plan.end,
  );
  const stance = footfalls.stances[stanceIndex];
  if (stance === undefined)
    throw new Error("The horse needs an interior stance.");
  const landing: IAutoMovieVector3 =
    reader.pose(plan.pose(stance.start)).effectors[stance.effector]!.position;
  const planted: IAutoMovieVector3 = reader.pose(
    plan.pose((stance.start + stance.end) / 2),
  ).effectors[stance.effector]!.position;
  TestValidator.predicate(
    "the displayed hoof is on the ground and stays at its touchdown point",
    nclose(landing.y, 0, 1e-9) &&
      nclose(planted.x, landing.x, 1e-9) &&
      nclose(planted.y, landing.y, 1e-9) &&
      nclose(planted.z, landing.z, 1e-9),
  );

  const spacing: number = 1 / 32;
  const x: number = Math.round(landing.x / spacing) * spacing;
  const z: number = Math.round(landing.z / spacing) * spacing;
  const outline: readonly IAutoMovieVector3[] = [
    { x: x - 2 * spacing, y: 0, z: z - 3 * spacing },
    { x: x + 2 * spacing, y: 0, z: z - 3 * spacing },
    { x: x + 2 * spacing, y: 0, z: z + 3 * spacing },
    { x: x - 2 * spacing, y: 0, z: z + 3 * spacing },
  ];
  const material: AutoMovieEngineGroundImprint.IMaterial = {
    spacing,
    compliance: 1 / 1_024_000,
    depth: 0.01,
    compression: 1,
    repose: 45,
  };
  const contact: AutoMovieMotionLegged.IImprintContact = {
    stance: stanceIndex,
    load: 120,
    outline,
  };
  const props = { movement: moved, ground, material, contacts: [contact] };
  const result = AutoMovieMotionLegged.imprint(props);
  if (!result.success) throw new Error(`${result.axis}: ${result.fix}`);
  const { at, prints, sunk } = result.value;
  const before: number = (plan.start + stance.start) / 2;
  // The 0.125 m by 0.1875 m rectangle sees 5120 Pa from the declared 120 N.
  const depth: number = 0.005;
  TestValidator.predicate(
    "the patch presses at the actual touchdown with the independently expected depth",
    prints.length === 1 &&
      prints[0]?.contact === 0 &&
      prints[0]?.time === stance.start &&
      nclose(prints[0].depth, depth, 1e-12) &&
      nclose(at(before).height(x, z), 0, 1e-12) &&
      nclose(at(stance.start).height(x, z), -depth, 1e-12),
  );
  TestValidator.predicate(
    "lift-off ends penetration but retains a mark bounded by the authored outline",
    nclose(sunk(0)(stance.start), depth, 1e-12) &&
      nclose(sunk(0)(stance.end), 0, 1e-12) &&
      nclose(at(stance.end + 1).height(x, z), -depth, 1e-12) &&
      nclose(at(stance.end).height(x + 2 * spacing, z), 0, 1e-12) &&
      nclose(at(stance.end).height(x, z - 4 * spacing), 0, 1e-12),
  );
  const rigid = AutoMovieMotionLegged.imprint({
    ...props,
    material: { ...material, compliance: 0 },
  });
  if (!rigid.success) throw new Error(`${rigid.axis}: ${rigid.fix}`);
  TestValidator.predicate(
    "the same footprint keeps a rigid surface at its original height",
    rigid.value.prints.length === 0 &&
      nclose(rigid.value.at(stance.start).height(x, z), 0, 1e-12) &&
      nclose(rigid.value.sunk(0)(stance.start), 0, 1e-12),
  );

  const resumed: number = plan.end + 1;
  const next = AutoMovieEngineMotionTrajectoryPlanner.plan({
    ...course,
    time: resumed,
  });
  if (!next.success) throw new Error(next.reason);
  const original = reader.pose(
    plan.pose(stance.start),
  ).effectors[stance.effector]!;
  const after = AutoMovieMotionLegged.move({
    ...mover,
    ground: at(resumed),
    trajectory: next.plan,
  });
  if (!after.success) throw new Error(`${after.axis}: ${after.reason}`);
  const later = after.footfalls.stances[stanceIndex]!;
  const expected: IAutoMovieVector3 = { ...landing, y: landing.y - depth };
  TestValidator.predicate(
    "a new movement reaches its corresponding plant on the later film clock",
    later.effector === stance.effector &&
      nclose(after.plan.start, resumed, 1e-9) &&
      nclose(later.start - after.plan.start, stance.start - plan.start, 1e-9),
  );
  for (const time of [(later.start + later.end) / 2, later.start]) {
    const hoof = reader.pose(after.plan.pose(time)).effectors[later.effector]!;
    TestValidator.predicate(
      `the later hoof holds 5 mm lower at ${time} s without inventing a normal`,
      vclose(hoof.position, expected, 1e-9) &&
        qclose(hoof.rotation, original.rotation, 1e-9),
    );
  }

  const flat = AutoMovieMotionLegged.move({
    ...mover,
    ground: rigid.value.at(resumed),
    trajectory: next.plan,
  });
  if (!flat.success) throw new Error(`${flat.axis}: ${flat.reason}`);
  const flatHoof = reader.pose(
    flat.plan.pose(later.start),
  ).effectors[later.effector]!;
  TestValidator.predicate(
    "the displayed rigid continuation keeps the original plant",
    vclose(flatHoof.position, landing, 1e-9) &&
      qclose(flatHoof.rotation, original.rotation, 1e-9),
  );

  const detached: readonly IAutoMovieVector3[] = outline.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => ({
      ...point,
      x: point.x + 1,
    }),
  );
  const refusals: readonly [
    ReturnType<typeof AutoMovieMotionLegged.imprint>,
    string,
  ][] = [
    [
      AutoMovieMotionLegged.imprint({
        ...props,
        contacts: [{ ...contact, stance: footfalls.stances.length }],
      }),
      "contacts[0].stance",
    ],
    [
      AutoMovieMotionLegged.imprint({ ...props, contacts: [contact, contact] }),
      "contacts[1].stance",
    ],
    [
      AutoMovieMotionLegged.imprint({
        ...props,
        contacts: [{ ...contact, outline: detached }],
      }),
      "contacts[0].outline",
    ],
    [
      AutoMovieMotionLegged.imprint({
        ...props,
        ground: { height: (): number => 0.05 },
      }),
      "contacts[0].ground",
    ],
    [
      AutoMovieMotionLegged.imprint({
        ...props,
        ground: { height: (): number => Infinity },
      }),
      "contacts[0].ground",
    ],
  ];
  for (const [refusal, axis] of refusals)
    TestValidator.predicate(
      `the placement refuses ${axis}`,
      !refusal.success && refusal.type === "contact" && refusal.axis === axis,
    );
}
