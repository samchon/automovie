import { AutoMovieArchetypeDoor } from "@automovie/archetypes";
import {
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
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { HumanTravelLeaf } from "../../../../../packages/motions/src/lexicon/internal/HumanTravelLeaf";

/**
 * A standing actor holds a real plate handle through its full reachable turn.
 * The door supplies an authored 9-degree arc about its hinge, and the first
 * held wrist anchors the independent rigid-rotation expectation.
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
  function placement(angle: number): IAutoMovieMotionHumanObjectRigidPlacement {
    const rotation = AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 0, y: 1, z: 0 },
      180 + angle,
    );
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
    laws: [HumanTravelLeaf.openDoor],
    props: [
      AutoMovieMotionHumanObject.prop(
        "door",
        { affordances: [handle], shapes: () => shapes },
        initial,
        (seconds) =>
          placement(
            degrees *
              AutoMovieEngineMotionSampling.minimumJerkShare(
                (seconds - from) / (to - from),
              ),
          ),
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
    composition: AutoMovieMotionHumanChain.subject("opener").registered(
      "openDoor",
      { door: "door", handle: "pull", duration: to + 0.2 },
      "open",
    ).node,
  });
  TestValidator.predicate(
    "the grip closes before the door begins to turn",
    film.instant({ of: "open", event: "gripClosed" }) < from,
  );
  function wrist(seconds: number): IAutoMovieVector3 {
    return film.bones("opener", seconds).get("rightHand")!.worldPosition;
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
