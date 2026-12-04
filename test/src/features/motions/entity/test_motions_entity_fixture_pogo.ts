import { AutoMovieEngineEntity } from "@automovie/engine";
import type { IAutoMovieEntity } from "@automovie/interface";
import { AutoMovieMotionFixture } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { fixtureEntities } from "../../internal/fixtureEntities";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Stage two pogo bounces at one fixed support.
 *
 * Scenarios:
 *
 * 1. Both hops publish ordered stance and flight cues. The spring compresses
 *    during stance without moving the support tip, and extends at takeoff.
 * 2. The tip rises by the authored apex height and stance replays after a seek
 *    without querying the ground again.
 * 3. Insufficient tip travel and an indistinguishable clock refuse with axes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two hops, contact geometry, replay and the two refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Plans through the public template and reads the tip using the public entity reader.
 * @evidence contracts/development/testing.md#independent-expectations The authored support does not move during stance. The fully extended tip rises by the authored apex in flight.
 */
export function test_motions_entity_fixture_pogo(): void {
  const fixture = fixtureEntities.elevator();
  type Link = (typeof fixture.rig.bones)[number]["bone"];
  const leg = 0.8;
  const entity: IAutoMovieEntity<Link> = {
    ...fixture,
    rig: {
      ...fixture.rig,
      bones: fixture.rig.bones.map((bone) =>
        bone.bone === "car"
          ? {
              ...bone,
              rest: { ...bone.rest, translation: { x: 0, y: -leg, z: 0 } },
            }
          : bone,
      ),
    },
  };
  let groundReads = 0;
  const props: AutoMovieMotionFixture.IPogo<Link> = {
    entity,
    tip: "car",
    start: 8,
    hop: {
      count: 2,
      origin: { x: 4, y: 0, z: -2 },
      ground: () => {
        ++groundReads;
        return 1.5;
      },
      mass: 70,
      stiffness: 10_000,
      leg,
      apex: 0.25,
    },
  };
  const result = AutoMovieMotionFixture.pogo(props);
  if (!result.success) throw new Error(result.fix);
  const { plan } = result;
  TestValidator.equals(
    "two hops and the final touchdown cue",
    plan.instants.map(({ name }) => name),
    [
      "touchdown1",
      "takeoff1",
      "apex1",
      "touchdown2",
      "takeoff2",
      "apex2",
      "touchdown3",
    ],
  );
  const times = plan.instants.map(({ time }) => time);
  TestValidator.predicate(
    "all cues are ordered between the first and terminal touchdown",
    plan.start === 8 && plan.start === times[0] && plan.end === times[6] &&
      times.every((time, index) => index === 0 || time > times[index - 1]!),
  );
  const read = AutoMovieEngineEntity.prepare(entity);
  const stance = (times[0]! + times[1]!) / 2;
  const support = { x: 4, y: 1.5, z: -2 };
  const raised = { ...support, y: support.y + props.hop.apex };
  for (const { time, expected, compressed } of [
    { time: times[5]!, expected: raised, compressed: false },
    { time: stance, expected: support, compressed: true },
    { time: times[1]!, expected: support, compressed: false },
    { time: times[2]!, expected: raised, compressed: false },
    { time: stance, expected: support, compressed: true },
  ]) {
    const pose = plan.pose(time);
    TestValidator.predicate(
      `the tip reaches the expected position and extension at ${time} s`,
      vclose(read.pose(pose).links.car.position, expected, 1e-9) &&
        (compressed ? pose.travels.car! > 0 : nclose(pose.travels.car!, 0, 1e-9)),
    );
  }
  TestValidator.predicate(
    "the terminal touchdown keeps its incoming speed and reads the support once",
    plan.rate(plan.end)!.velocity.y < 0 &&
      nclose(plan.rate(plan.end + 1)!.velocity.y, 0, 1e-9) && groundReads === 1,
  );

  const restricted: IAutoMovieEntity<Link> = {
    ...entity,
    rig: {
      ...entity.rig,
      bones: entity.rig.bones.map((bone) =>
        bone.bone === "car" && bone.joint.type === "prismatic"
          ? {
              ...bone,
              joint: { ...bone.joint, limit: { type: "range", min: 0, max: 0 } },
            }
          : bone,
      ),
    },
  };
  const travel = AutoMovieMotionFixture.pogo({ ...props, entity: restricted });
  const clock = AutoMovieMotionFixture.pogo({
    ...props,
    start: Number.MAX_VALUE,
  });
  TestValidator.predicate(
    "a zero-range tip refuses and reports its necessary minimum travel",
    !travel.success && travel.axis === "tip.limit.max" &&
      (travel.feasible?.minimum ?? 0) > 0,
  );
  TestValidator.predicate(
    "collapsed cue times refuse on the start axis",
    !clock.success && clock.axis === "start",
  );
}
