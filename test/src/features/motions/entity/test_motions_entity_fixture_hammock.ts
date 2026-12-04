import {
  AutoMovieEngineEntity,
  AutoMovieEngineGravity,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type { IAutoMovieEntity } from "@automovie/interface";
import { AutoMovieMotionFixture } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { fixtureEntities } from "../../internal/fixtureEntities";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Stage a loaded hammock from a turning point about a line through its anchors.
 *
 * Scenarios:
 *
 * 1. The plan alternates equally sized turns on film seconds, through a level
 *    middle pose. Both anchors stay fixed and the end pose holds on reverse reads.
 * 2. The largest authored angle is admitted. A slightly larger angle, a
 *    fractional half swing count and a fixed joint report their failing axes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the half-period clock, equal turning angles, two fixed anchors and distinct refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public hammock template and places its plan through the public entity reader.
 * @evidence contracts/development/testing.md#independent-expectations Computes the pendulum half period from its length and gravity. The points on its longitudinal hinge axis have the same world position at every angle.
 */
export function test_motions_entity_fixture_hammock(): void {
  const fixture = fixtureEntities.swing();
  const entity: IAutoMovieEntity<"frame" | "hanger"> = {
    ...fixture,
    rig: {
      ...fixture.rig,
      bones: fixture.rig.bones.map((bone) =>
        bone.joint.type === "revolute"
          ? { ...bone, joint: { ...bone.joint, axis: { x: 0, y: 0, z: 1 } } }
          : bone,
      ),
    },
  };
  const props: AutoMovieMotionFixture.IHammock<"frame" | "hanger"> = {
    entity,
    placement: {
      ...fixtureEntities.ORIGIN,
      position: { x: 3, y: 0.5, z: -4 },
    },
    hanger: "hanger",
    length: 0.8,
    start: 15,
    epoch: 7,
    halves: 2,
  };
  const result = AutoMovieMotionFixture.hammock(props);
  if (!result.success) throw new Error(result.reason);
  const { plan } = result;
  const half = Math.PI * Math.sqrt(props.length / AutoMovieEngineGravity.STANDARD);
  TestValidator.equals(
    "two turning cues",
    plan.instants.map(({ name }) => name),
    ["turn1", "turn2"],
  );
  TestValidator.predicate(
    "turns and plan bounds are on the release clock",
    nclose(plan.start, props.epoch, 1e-12) &&
      nclose(plan.instants[0]!.time, props.epoch + half, 1e-12) &&
      nclose(plan.instants[1]!.time, props.epoch + 2 * half, 1e-12) &&
      nclose(plan.end, props.epoch + 2 * half, 1e-12),
  );

  const posed = AutoMovieEngineEntity.prepare(entity);
  const at = (seconds: number) => posed.pose(plan.pose(seconds)).links.hanger;
  const anchorA = { x: 0, y: 0, z: -1.5 };
  const anchorB = { x: 0, y: 0, z: 1.5 };
  const clothCentre = { x: 0, y: -props.length, z: 0 };
  const lateralTravel = props.length * Math.sin(Math.PI / 12);
  const swing = [
    { elapsed: 3 * half, angle: 15, travel: lateralTravel },
    { elapsed: half, angle: -15, travel: -lateralTravel },
    { elapsed: 0.5 * half, angle: 0, travel: 0 },
    { elapsed: -half, angle: 15, travel: lateralTravel },
    { elapsed: half, angle: -15, travel: -lateralTravel },
  ];
  for (const { elapsed, angle, travel } of swing) {
    const time = props.epoch + elapsed;
    const place = AutoMovieEngineRigidTransform.preparePoint(at(time));
    TestValidator.predicate(
      `anchor positions and cradle angle at ${time} s`,
      vclose(place(anchorA), { x: 3, y: 2.9, z: -5.5 }, 1e-10) &&
        vclose(place(anchorB), { x: 3, y: 2.9, z: -2.5 }, 1e-10) &&
        nclose(place(clothCentre).x, 3 + travel, 1e-10) &&
        nclose(plan.pose(time).travels.hanger!, angle, 1e-10),
    );
  }

  const wide = AutoMovieMotionFixture.hammock({ ...props, start: 15.001 });
  const fractional = AutoMovieMotionFixture.hammock({ ...props, halves: 1.5 });
  const joint = AutoMovieMotionFixture.hammock({ ...props, hanger: "frame" });
  TestValidator.predicate(
    "the small-angle bound reports its adjacent admitted maximum",
    !wide.success &&
      wide.axis === "start" &&
      wide.feasible?.type === "range" &&
      wide.feasible.maximum === 15,
  );
  TestValidator.predicate(
    "half swings require integers",
    !fractional.success && fractional.axis === "halves",
  );
  TestValidator.predicate(
    "the cradle requires a hinge",
    !joint.success && joint.axis === "hanger",
  );
}
