import { AutoMovieArchetypeDoor } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObjectRigidPlacement,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanTravelLeafOpenDoor } from "../../../../packages/motions/src/internal/door-traversal/humanTravelLeafOpenDoor";
import { humanFixtureBody } from "../../internal/motions/humanFixtureBody";

const FROM: number = 0.65;
const DOOR = AutoMovieArchetypeDoor.create(
  { kind: "hinged", hinge: "right", hardware: "plate" },
  3331921857904601,
);
const HINGE = DOOR.affordance("hinge");
const HANDLE = DOOR.affordance("pull");
const MOBILE = new Set([...HINGE.parts!, ...(HANDLE.parts ?? [])]);
const SHAPES = DOOR.shapes().filter((shape) => MOBILE.has(shape.id));
const PIVOT: IAutoMovieVector3 = { ...HINGE.frame.translation, y: 0 };
const YAW = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();

/** The door turned `angle` degrees open about its hinge. */
const placement = (
  angle: number,
  fixed?: true,
): IAutoMovieMotionHumanObjectRigidPlacement => {
  const rotation: IAutoMovieQuaternion = YAW(180 + angle);
  return {
    type: "rigid",
    position: AutoMovieEngineVector3.scale(
      AutoMovieEngineQuaternion.rotateVector(rotation, PIVOT),
      -1,
    ),
    rotation,
    ...(fixed ? { fixed } : {}),
  };
};
const CLOSED = placement(0);
const PULL: IAutoMovieVector3 = AutoMovieEngineVector3.add(
  CLOSED.position,
  AutoMovieEngineQuaternion.rotateVector(
    CLOSED.rotation,
    HANDLE.frame.translation,
  ),
);

/**
 * The archetypes' stock plate door and the motions door template meet only in
 * a production. The template reads the door's pull affordance and its moving
 * shapes; the door's hinge stands at the origin, and an m-average opener
 * starts 0.31 m past the pull and 0.38 m out.
 */
export async function test_integration_archetypes_open_stock_door(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  /**
   * Plays the door template on a door that swings open `degrees` from FROM to
   * `to`, or stands parked; `reads` names the door as a prop the act reads.
   */
  const film = (
    seed: string,
    duration: number,
    swing?: { degrees: number; to: number },
    reads?: true,
  ) =>
    new AutoMovieMotionHumanPerformance({
      seed,
      props: [
        swing === undefined
          ? AutoMovieMotionHumanObject.prop(
              "door",
              { affordances: [HANDLE], shapes: () => SHAPES },
              CLOSED,
            )
          : AutoMovieMotionHumanObject.prop(
              "door",
              { affordances: [HANDLE], shapes: () => SHAPES },
              placement(0, true),
              (time: number) =>
                placement(
                  swing.degrees * share((time - FROM) / (swing.to - FROM)),
                  true,
                ),
            ),
      ],
      performers: [
        {
          subject: "opener",
          body,
          at: { x: PULL.x + 0.31, y: 0, z: -0.38 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("opener").play({
        name: "openDoor",
        template: humanTravelLeafOpenDoor,
        params: { door: "door", handle: "pull", duration },
        anchor: "open",
        ...(reads ? { reads: ["door"] } : {}),
      }).node,
    });

  // Grips the plate handle before the leaf turns and holds it through a short swing.
  {
    const swing = { degrees: 9, to: 6.65 };
    const opened = film("hillside-door", swing.to + 0.2, swing, true);
    assert.ok(opened.time({ of: "open", event: "gripClosed" }) < FROM);
    const bones = opened.bones("opener");
    const wrist = (time: number): IAutoMovieVector3 =>
      bones(time)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
    assert.ok(AutoMovieEngineVector3.distance(wrist(FROM), PULL) < 0.1);
    const worst: number = carriedGripError(wrist, swing, 60);
    assert.ok(worst < 0.005, `worst ${worst * 1000} mm`);
  }

  // Walks round with a quarter-turn leaf, keeping its place relative to the leaf.
  {
    const swing = { degrees: 90, to: 6.65 };
    const end: number = swing.to + 0.2;
    const bones = film("travel-leaf", end, swing).bones("opener");
    const pelvis = (time: number): IAutoMovieVector3 =>
      bones(time)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    const heading = (time: number): number => {
      const frame = bones(time);
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        frame[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition,
        frame[AutoMovieEngineBoneIndex.rightUpperLeg]!.worldPosition,
      );
      return (Math.atan2(-across.z, across.x) * 180) / Math.PI;
    };
    const start: IAutoMovieVector3 = pelvis(0);
    const last: IAutoMovieVector3 = pelvis(end);
    const turn: number =
      ((((heading(end) - heading(0)) % 360) + 540) % 360) - 180;
    assert.ok(Math.hypot(last.x - start.z, last.z + start.x) < 0.01);
    assert.ok(Math.abs(turn - 90) < 1, `turned ${turn} degrees`);
    const worst: number = carriedGripError(
      (time: number) =>
        bones(time)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
      swing,
      24,
    );
    assert.ok(worst < 0.005, `worst ${worst * 1000} mm`);
  }

  // Refuses a leaf swung faster than the walk follows on its handle with the largest swing followed.
  {
    const swing = { degrees: 90, to: FROM + 1 };
    let refused: unknown;
    try {
      film("travel-leaf", swing.to + 0.2, swing).bones("opener")(FROM + 0.5);
    } catch (error) {
      refused = error;
    }
    assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
    assert.deepEqual(
      [refused.kind, refused.axis, refused.feasible?.kind],
      ["reach", "handle", "range"],
    );
    assert.ok(
      refused.feasible?.kind === "range" && refused.feasible.maximum !== null,
    );
    assert.ok(refused.feasible.maximum > 0 && refused.feasible.maximum < 90);
  }

  // Holds a parked door's handle without carrying the door.
  {
    const duration: number = 2;
    const held = film("parked-door", duration);
    const closed: number = held.time({ of: "open", event: "gripClosed" });
    assert.ok(closed > 0 && closed < duration);
    const wrist = held.bones("opener")(duration)[
      AutoMovieEngineBoneIndex.rightHand
    ]!.worldPosition;
    assert.ok(AutoMovieEngineVector3.distance(wrist, PULL) < 0.1);
    const door = held.prop("door");
    for (let i: number = 0; i <= (duration + 0.5) * 24; ++i) {
      const frame = door(i / 24);
      const { rotation } = CLOSED;
      const dot: number =
        frame.rotation.x * rotation.x +
        frame.rotation.y * rotation.y +
        frame.rotation.z * rotation.z +
        frame.rotation.w * rotation.w;
      assert.ok(
        AutoMovieEngineVector3.distance(frame.position, CLOSED.position) <=
          1e-12,
        `${i}/24 s`,
      );
      assert.ok(Math.abs(Math.abs(dot) - 1) <= 1e-12, `${i}/24 s`);
    }
  }
}

/** The worst distance of the right wrist from its grip at FROM carried rigidly with the leaf, at `fps`. */
const carriedGripError = (
  wrist: (time: number) => IAutoMovieVector3,
  swing: { degrees: number; to: number },
  fps: number,
): number => {
  const first: IAutoMovieVector3 = wrist(FROM);
  const samples: number = Math.round((swing.to - FROM) * fps);
  let worst: number = 0;
  for (let i: number = samples; i >= 0; --i) {
    const u: number = i / samples;
    const angle: number = ((swing.degrees * Math.PI) / 180) * share(u);
    const carried: IAutoMovieVector3 = {
      x: first.x * Math.cos(angle) + first.z * Math.sin(angle),
      y: first.y,
      z: first.z * Math.cos(angle) - first.x * Math.sin(angle),
    };
    worst = Math.max(
      worst,
      AutoMovieEngineVector3.distance(
        wrist(FROM + u * (swing.to - FROM)),
        carried,
      ),
    );
  }
  return worst;
};
