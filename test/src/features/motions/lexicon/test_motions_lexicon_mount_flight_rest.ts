import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { HumanMount } from "../../../../../packages/motions/src/lexicon/internal/HumanMount";
import { HumanMountFlight } from "../../../../../packages/motions/src/lexicon/internal/HumanMountFlight";
import type { HumanMountPlace } from "../../../../../packages/motions/src/lexicon/internal/HumanMountPlace";
import type { HumanMountPush } from "../../../../../packages/motions/src/lexicon/internal/HumanMountPush";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A leg swung onto a high seat's rest keeps the rest's own distance from its
 * hip, so the swing's reach cap never moves the ball off the rest it bears on;
 * a foot with no rest stays within the cap.
 *
 * An average man's right hip is held at 0.9 m; the right foot leaves from 0.5 m
 * below it and swings over one second to a place 0.985 of the leg's length
 * below the hip, past the cap (`HumanMount.SWING_REACH`, 0.97).
 *
 * Scenarios:
 *
 * 1. The place is a tread (a pedal the sitting band admits): at arrival and after
 *    it the ankle goal is the place's ankle.
 * 2. The same place hanging, not a tread: at arrival the ankle goal lies on the
 *    cap, along the hip's line to the place.
 */
export async function test_motions_lexicon_mount_flight_rest(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const side: AutoMovieHumanSide = "right";
  const leg: number = body.measure.thigh + body.measure.shank;
  const hip: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0 };
  const place: IAutoMovieVector3 = { x: 0, y: 0.9 - 0.985 * leg, z: 0.02 };
  const start: HumanMount.IFoot = {
    ankle: { x: 0, y: 0.4, z: 0.1 },
    bend: { x: 0, y: 0.6, z: 0.5 },
    yaw: 0,
  };
  function flight(tread: boolean): ReturnType<typeof HumanMountFlight> {
    const placed: HumanMountPlace.IPlace = {
      foot: { ankle: place, bend: { x: 0, y: 0.5, z: 0.5 }, yaw: 0 },
      rests: true,
      tread,
      height: place.y,
    };
    return HumanMountFlight({
      body,
      flight: { left: [0, 1], right: [0, 1] },
      frameAt: () => ({
        root: { x: 0, y: 0.9, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
      }),
      hipsAt: () => ({ left: hip, right: hip }),
      legged: stand.prepareLegs(body, 0),
      floor: { left: start.ankle, right: start.ankle },
      onFloor: { left: false, right: false },
      starts: { left: start, right: start },
      places: { left: placed, right: placed },
      bearing: { left: 1, right: 1 },
      push: "left",
      left: (): HumanMountPush.IRoll => {
        throw new Error("no push foot on the floor");
      },
      yaw: 0,
      astride: false,
      over: { x: 0, y: 1, z: 0 },
    });
  }

  // 1. On a tread.
  const onTread: ReturnType<typeof HumanMountFlight> = flight(true);
  TestValidator.predicate(
    "a foot arriving on its rest keeps the rest's distance from the hip",
    [1, 1.2].every((t: number): boolean =>
      vclose(onTread(side, t).goal.point, place, 1e-12),
    ),
  );

  // 2. Hanging.
  const hanging: ReturnType<typeof HumanMountFlight> = flight(false);
  const capped: IAutoMovieVector3 = hanging(side, 1).goal.point;
  TestValidator.predicate(
    "a foot with no rest stays within the swing's cap",
    nclose(
      AutoMovieEngineVector3.distance(capped, hip),
      HumanMount.SWING_REACH * leg,
      1e-12,
    ) &&
      vclose(
        AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(capped, hip),
        ),
        AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(place, hip),
        ),
        1e-12,
      ),
  );
}
