import { AutoMovieArchetypeDoor } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObjectRigidPlacement,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanTravelLeafOpenDoor } from "../../../../../packages/motions/src/internal/door-traversal/humanTravelLeafOpenDoor";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A standing actor holds a stock plate handle through a 9-degree door swing.
 *
 * Scenarios:
 *
 * 1. The grip closes before the leaf begins to turn at 0.65 s, with the
 *    first held wrist within 10 cm of the plate handle.
 * 2. From 0.65 s to 6.65 s, the displayed wrist follows the rigid rotation
 *    of its initial held position to within 5 mm at every 60 fps sample.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios give the door's travel, the event boundary and both wrist tolerances.
 * @evidence contracts/development/testing.md#behavioral-verification Plays the door template against a seeded stock door and reads the grip event and displayed wrist on the film clock.
 * @evidence contracts/development/testing.md#independent-expectations The seeded handle's transformed frame anchors the proximity check, and the minimum-jerk polynomial and a Y-axis rotation of the initial wrist give the sampled positions.
 */
export async function test_motions_authoring_moving_door_grip(): Promise<void> {
  const from: number = 0.65;
  const to: number = 6.65;
  const degrees: number = 9;
  // The same stock plate and leaf dimensions as the hillside station door.
  const door = AutoMovieArchetypeDoor.create(
    { kind: "hinged", hinge: "right", hardware: "plate" },
    3331921857904601,
  );
  const hinge = door.affordance("hinge");
  const handle = door.affordance("pull");
  const mobile = new Set([...hinge.parts!, ...(handle.parts ?? [])]);
  const shapes = door.shapes().filter((shape) => mobile.has(shape.id));
  const body = await humanFixtureBody("m-average");
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const pivot: IAutoMovieVector3 = { ...hinge.frame.translation, y: 0 };
  const yaw = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function placement(angle: number): IAutoMovieMotionHumanObjectRigidPlacement {
    const rotation = yaw(180 + angle);
    return {
      type: "rigid",
      position: AutoMovieEngineVector3.subtract(
        origin,
        AutoMovieEngineQuaternion.rotateVector(rotation, pivot),
      ),
      rotation,
      fixed: true,
    };
  }
  const initial = placement(0);
  const pull: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    initial.position,
    AutoMovieEngineQuaternion.rotateVector(
      initial.rotation,
      handle.frame.translation,
    ),
  );
  const film = new AutoMovieMotionHumanPerformance({
    seed: "hillside-door",
    props: [
      AutoMovieMotionHumanObject.prop(
        "door",
        { affordances: [handle], shapes: () => shapes },
        initial,
        (time) => placement(degrees * share((time - from) / (to - from))),
      ),
    ],
    performers: [
      {
        subject: "opener",
        body,
        at: { x: pull.x + 0.31, y: 0, z: -0.38 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject("opener").play({
      name: "openDoor",
      template: humanTravelLeafOpenDoor,
      params: { door: "door", handle: "pull", duration: to + 0.2 },
      anchor: "open",
      reads: ["door"],
    }).node,
  });
  TestValidator.predicate(
    "the grip closes before the door begins to turn",
    film.time({ of: "open", event: "gripClosed" }) < from,
  );
  const bones: (time: number) => IAutoMovieResolvedBones = film.bones("opener");
  function wrist(time: number): IAutoMovieVector3 {
    return bones(time)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  }
  const start: IAutoMovieVector3 = wrist(from);
  TestValidator.predicate(
    "the first held wrist is alongside the actual handle",
    distance(start, pull) < 0.1,
  );
  let worst: number = 0;
  const samples: number = (to - from) * 60;
  for (let i: number = samples; i >= 0; --i) {
    const u: number = i / samples;
    const angle: number =
      ((degrees * Math.PI) / 180) * u ** 3 * (10 - 15 * u + 6 * u ** 2);
    const expected: IAutoMovieVector3 = {
      x: start.x * Math.cos(angle) + start.z * Math.sin(angle),
      y: start.y,
      z: start.z * Math.cos(angle) - start.x * Math.sin(angle),
    };
    worst = Math.max(worst, distance(wrist(from + u * (to - from)), expected));
  }
  TestValidator.predicate(
    `the wrist stays within 5 mm of its first grip throughout the turn, worst ${worst * 1000} mm`,
    worst < 0.005,
  );
}

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
