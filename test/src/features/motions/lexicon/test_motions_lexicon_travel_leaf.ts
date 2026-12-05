import { AutoMovieArchetypeDoor } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObjectRigidPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanTravelLeafOpenDoor } from "../../../../../packages/motions/src/internal/door-traversal/humanTravelLeafOpenDoor";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * `HumanTravelLeaf.openDoor` walks round with a leaf the standing arm would
 * lose: the stock plate door turns a quarter turn about its hinge at the
 * origin, from a stance 0.31 m past the pull and 0.38 m out, where the pull
 * leaves the right arm's reach before the leaf is half open.
 *
 * Scenarios:
 *
 * 1. Swung over 6 s, the body keeps the place relative to the leaf it took the
 *    handle from: its pelvis and heading end where the entry stance, turned a
 *    quarter turn about the hinge, puts them, and the wrist stays within 5 mm
 *    of its first grip carried rigidly with the leaf.
 * 2. Swung in 1 s, faster than the walk's fastest cadence carries the stance, the
 *    act is refused on `handle` with the largest swing followed.
 */
export async function test_motions_lexicon_travel_leaf(): Promise<void> {
  const from: number = 0.65;
  const door = AutoMovieArchetypeDoor.create(
    { kind: "hinged", hinge: "right", hardware: "plate" },
    3331921857904601,
  );
  const hinge = door.affordance("hinge");
  const handle = door.affordance("pull");
  const mobile = new Set([...hinge.parts!, ...(handle.parts ?? [])]);
  const shapes = door.shapes().filter((shape) => mobile.has(shape.id));
  const body = await humanFixtureBody("m-average");
  const pivot: IAutoMovieVector3 = { ...hinge.frame.translation, y: 0 };
  const aboutY = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  });
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function placement(angle: number): IAutoMovieMotionHumanObjectRigidPlacement {
    const rotation = aboutY(180 + angle);
    return {
      type: "rigid",
      position: AutoMovieEngineVector3.scale(
        AutoMovieEngineQuaternion.rotateVector(rotation, pivot),
        -1,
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
  function film(to: number): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "travel-leaf",
      props: [
        AutoMovieMotionHumanObject.prop(
          "door",
          { affordances: [handle], shapes: () => shapes },
          initial,
          (seconds) =>
            placement(90 * share((seconds - from) / (to - from))),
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
      }).node,
    });
  }

  // 1. A quarter turn over 6 s.
  const to: number = 6.65;
  const opened: AutoMovieMotionHumanPerformance = film(to);
  const bonesAt = opened.bones("opener");
  function pelvis(seconds: number): IAutoMovieVector3 {
    return bonesAt(seconds)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  }
  function heading(seconds: number): number {
    const bones = bonesAt(seconds);
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      bones[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightUpperLeg]!.worldPosition,
    );
    // The body faces its left-to-right axis turned a quarter turn back.
    return (Math.atan2(-across.z, across.x) * 180) / Math.PI;
  }
  // The stance turned a quarter turn about +Y through the hinge at the
  // origin: (x, z) goes to (z, -x). The walk arrives with the pelvis on the
  // stance it is asked for and stands still there.
  const start: IAutoMovieVector3 = pelvis(0);
  const expected: IAutoMovieVector3 = { x: start.z, y: start.y, z: -start.x };
  const end: IAutoMovieVector3 = pelvis(to + 0.2);
  const turn: number =
    ((((heading(to + 0.2) - heading(0)) % 360) + 540) % 360) - 180;
  TestValidator.predicate(
    `the pelvis ends turned a quarter turn about the hinge with the leaf: ${JSON.stringify(end)} against ${JSON.stringify(expected)}, heading turned ${turn.toFixed(2)} degrees`,
    Math.hypot(end.x - expected.x, end.z - expected.z) < 0.01 &&
      Math.abs(turn - 90) < 1,
  );
  const first: IAutoMovieVector3 =
    bonesAt(from)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  let worst: number = 0;
  const samples: number = (to - from) * 24;
  for (let i: number = samples; i >= 0; --i) {
    const u: number = i / samples;
    const angle: number = (Math.PI / 2) * u ** 3 * (10 - 15 * u + 6 * u ** 2);
    const carried: IAutoMovieVector3 = {
      x: first.x * Math.cos(angle) + first.z * Math.sin(angle),
      y: first.y,
      z: first.z * Math.cos(angle) - first.x * Math.sin(angle),
    };
    worst = Math.max(
      worst,
      AutoMovieEngineVector3.distance(
        bonesAt(from + u * (to - from))[AutoMovieEngineBoneIndex.rightHand]!
          .worldPosition,
        carried,
      ),
    );
  }
  TestValidator.predicate(
    `the wrist stays within 5 mm of its first grip carried with the leaf, worst ${(worst * 1000).toFixed(2)} mm`,
    worst < 0.005,
  );

  // 2. A quarter turn in 1 s.
  let refused: unknown = null;
  try {
    film(from + 1).bones("opener")(from + 0.5);
  } catch (error) {
    refused = error;
  }
  TestValidator.predicate(
    "a leaf swung faster than the walk follows is refused on its handle with the largest swing followed",
    refused instanceof AutoMovieMotionHumanRefusal &&
      refused.kind === "reach" &&
      refused.axis === "handle" &&
      refused.feasible?.kind === "range" &&
      typeof refused.feasible.maximum === "number" &&
      refused.feasible.maximum > 0 &&
      refused.feasible.maximum < 90,
  );
}
