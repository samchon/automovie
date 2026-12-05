import { AutoMovieArchetypeDoor } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObjectRigidPlacement,
  IAutoMovieRigidTransform,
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
 * A hand that holds a door's handle does not carry the door: `openDoor` on a
 * parked door prop, neither fixed nor moving on its own, leaves the door where
 * it stands, as an object is attached to a hand only when the act takes it.
 *
 * Scenarios, on the stock plate door placed free with its hinge at the origin
 * and an m-average opener 0.31 m past the pull and 0.38 m out, the door held
 * for 2 s:
 *
 * 1. The hand closes on the pull, and the right wrist ends within 0.1 m of the
 *    pull.
 * 2. The door's frame equals its placement at every 24th of a second from 0 s to
 *    0.5 s past the act, through the grip and after the act ends.
 */
export async function test_motions_lexicon_travel_leaf_parked_door(): Promise<void> {
  const door = AutoMovieArchetypeDoor.create(
    { kind: "hinged", hinge: "right", hardware: "plate" },
    3331921857904601,
  );
  const hinge = door.affordance("hinge");
  const handle = door.affordance("pull");
  const mobile = new Set([...hinge.parts!, ...(handle.parts ?? [])]);
  const shapes = door.shapes().filter((shape) => mobile.has(shape.id));
  const body = await humanFixtureBody("m-average");
  const rotation = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0, y: 1, z: 0,
  })(180);
  const placed: IAutoMovieMotionHumanObjectRigidPlacement = {
    type: "rigid",
    position: AutoMovieEngineVector3.scale(
      AutoMovieEngineQuaternion.rotateVector(rotation, {
        ...hinge.frame.translation,
        y: 0,
      }),
      -1,
    ),
    rotation,
  };
  const pull: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    placed.position,
    AutoMovieEngineQuaternion.rotateVector(rotation, handle.frame.translation),
  );
  const duration: number = 2;
  const film: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "parked-door",
      props: [
        AutoMovieMotionHumanObject.prop(
          "door",
          { affordances: [handle], shapes: () => shapes },
          placed,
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
        params: { door: "door", handle: "pull", duration },
        anchor: "open",
      }).node,
    });

  // 1. The hand holds the pull.
  const closed: number = film.time({ of: "open", event: "gripClosed" });
  const wrist: IAutoMovieVector3 =
    film.bones("opener")(duration)[AutoMovieEngineBoneIndex.rightHand]!
      .worldPosition;
  TestValidator.predicate(
    `the hand closes on the pull and keeps it, wrist ${AutoMovieEngineVector3.distance(wrist, pull).toFixed(3)} m from it`,
    closed > 0 &&
      closed < duration &&
      AutoMovieEngineVector3.distance(wrist, pull) < 0.1,
  );

  // 2. The door stays where it stands.
  const doorAt = film.prop("door");
  let worst: number = 0;
  for (let i: number = 0; i <= (duration + 0.5) * 24; ++i) {
    const frame: IAutoMovieRigidTransform = doorAt(i / 24);
    worst = Math.max(
      worst,
      AutoMovieEngineVector3.distance(frame.position, placed.position),
      Math.abs(
        Math.abs(
          frame.rotation.x * rotation.x +
            frame.rotation.y * rotation.y +
            frame.rotation.z * rotation.z +
            frame.rotation.w * rotation.w,
        ) - 1,
      ),
    );
  }
  TestValidator.predicate(
    `the held door keeps its placement through the grip and after it, worst ${worst.toExponential(2)}`,
    worst <= 1e-12,
  );
}
