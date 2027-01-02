import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
import { walkerSteps } from "../../../internal/test/staging/walkerSteps";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPropActs } from "./AutoMovieMotionPropActs";

useStageCompiler();

const table = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });

/** The ground bears a cart and lets it glide along +Z until it is let go. Without it who pushes the cart would carry it. */
const glides = AutoMovieMotionContact.rest({
  id: "glides", from: STAGE_START, a: { type: "offset", from: onPart("ground", "top"), by: { position: { x: 0, y: 0, z: 0.6 }, rotation: LEVEL } }, b: onPart("cart", "bottom"),
  hold: { z: { type: "open" } }, friction: 0, lasts: { type: "instant", id: "pushes/release" }, stance: UNSTATED,
});

describe("Things that are let go and loads that are worked against", (): void => {
  test.each([0, 2])("a thing that is let go at %d m/s goes on by its weight alone", (speed): void => {
    const cube = placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x: 0, y: 1.04, z: 0 } });
    // What a thing hangs from holds on to more than its 3 N of weight.
    const shelf = placeBox({ id: "shelf", half: { x: 0.02, y: 0.02, z: 0.02 }, mass: null, at: { x: 0, y: 0.98, z: 0 }, pull: 10 });
    // End just past `lets/end` (0.7 s), before the 2 m/s toss falls back onto `shelf` at ~0.81 s.
    const played = playActs({
      seconds: 0.75, bodies: [shelf, cube],
      statements: [AutoMovieMotionPropActs.release({
        id: "lets", from: STAGE_START, lets: 0.4, after: 0.3, opens: null, stance: UNSTATED,
        grip: {
          // A thing that only falls hangs below what holds it.
          a: speed === 0 ? { type: "offset", from: onPart("shelf", "bottom"), by: { position: ORIGIN, rotation: turnedBy("z", 180) } } : onPart("shelf", "top"),
          b: { type: "offset", from: onPart("cube", "middle"), by: { position: { x: 0, y: speed === 0 ? 0.04 : -0.04, z: 0 }, rotation: LEVEL } },
          begin: { over: 0 }, ...(speed === 0 ? {} : { end: { over: 0, speed, speedTolerance: 0.01 } }),
        },
      })],
    });
    assertNear(played.second("lets/open"), 0.4, "open");
    assertNear(played.second("lets/end"), 0.7, "end");
    const { y } = played.frame("cube", "middle", 0.4).position;
    for (const time of [0.1, 0.2, 0.3]) assertNear(played.frame("cube", "middle", 0.4 + time).position.y, y + speed * time - (9.81 * (time * time)) / 2, `height ${time} s later`, 0.004);
    // What holds it stands still and flings it only at the release, straight along its normal.
    for (const [side, up] of [["left", 0], ["right", speed]] as const)
      assertNear(distanceOf(velocityAt(played, "cube", "middle", 0.4, side), { x: 0, y: up, z: 0 }), 0, `speed from the ${side} of the release`, 0.0101);
  });

  test.each([false, true])("a load that stays is pressed for its time, and the end comes back, bearing %s", (bearing): void => {
    const back: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.5 };
    const tip = onPart("arm", "tip");
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), table],
      statements: [AutoMovieMotionPropActs.pushPull({
        id: "presses", from: STAGE_START, arrives: 0.8, work: { type: "presses", lasts: 1 }, stance: bearing ? { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] } : UNSTATED, recovers: 0.6,
        handles: [{ a: onPart("table", "top"), b: tip, hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, load: { type: "force", normal: 40 } }],
        returns: [{ end: tip, target: worldAt(back), arrives: 0.6, stance: UNSTATED }],
      })],
    });
    if (bearing) assertRootBearing(played, "presses", "arm", 0);
    for (const [name, second] of [["contact", 0.8], ["release", 1.8], ["end", 2.4]] as const) assertNear(played.second(`presses/${name}`), second, name);
    for (const second of [0.8, 1.3, 1.8]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, { x: 0, y: 0.6, z: 0.65 }), 0, `it presses at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 2.4).position, back), 0, "it comes back");
    assertActJoins(played, "arm", [null, "tip"], ["contact", "release", "end"].map((name) => `presses/${name}`));
  });

  test("a load goes its way, and what steps behind it goes along", (): void => {
    const [height, speed, legs] = [0.52, 0.24, 4];
    const { steps, seconds: last } = walkerSteps({ legs, height, speed, passes: 1 });
    const ground = placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
    const cart = placeBox({ id: "cart", half: { x: 0.15, y: 0.2, z: 0.1 }, mass: 5, at: { x: 0, y: 0.2, z: 0.6 }, velocity: { x: 0, y: 0, z: speed } });
    const played = playActs({
      seconds: last, bodies: [ground, cart, placeWalker({ id: "walker", legs, height, speed })],
      statements: [glides, AutoMovieMotionPropActs.pushPull({
        id: "pushes", from: STAGE_START, arrives: 0, stance: UNSTATED, returns: [], recovers: 0,
        handles: [{ a: { type: "offset", from: onPart("cart"), by: { position: { x: 0, y: height - 0.2, z: -0.6 }, rotation: turnedBy("z", 180) } }, b: onPart("walker") }],
        work: {
          type: "travels",
          load: {
            pace: { type: "even", ramp: 0 },
            course: { type: "points", frame: onPart("cart"), in: { type: "world" }, points: [{ place: { x: 0, y: 0.2, z: 0.6 + speed * last } }], attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } } },
          },
          steps: { ...steps, carrier: null },
        },
      })],
    });
    // Who is there already takes no time to come, not even a millisecond.
    assertNear(played.second("pushes/contact"), 0, "contact", 1e-9);
    assertNear(played.second("pushes/release"), last, "release");
    for (const second of [0, 0.6, 1.2, 1.9]) {
      assertNear(played.frame("cart", null, second).position.z, 0.6 + speed * second, `load at ${second}`, 0.003);
      assertNear(played.frame("walker", null, second).position.z, speed * second, `trunk at ${second}`, 0.003);
    }
    // Both go at one speed from the departure to the release, and the handles do not slip on each other.
    for (const [second, side] of [[0, "right"], [last, "left"]] as const) {
      const load = velocityAt(played, "cart", null, second, side);
      const pusher = velocityAt(played, "walker", null, second, side);
      assertNear(distanceOf(load, { x: 0, y: 0, z: speed }), 0, `speed of the load at ${second}`, 0.003);
      assertNear(distanceOf(pusher, load), 0, `speed of the handles against each other at ${second}`, 0.003);
    }
  });

  test("two ends press a load together", (): void => {
    const open = { turnX: { type: "open" as const }, turnY: { type: "open" as const }, turnZ: { type: "open" as const } };
    const played = playActs({
      seconds: 2.2,
      bodies: [placeReacher({ id: "left", length: 0.5, at: { x: -0.15, y: 0, z: 0 } }), placeReacher({ id: "right", length: 0.5, at: { x: 0.15, y: 0, z: 0 } }), table],
      statements: [AutoMovieMotionPropActs.pushPull({
        id: "presses", from: STAGE_START, arrives: 0.6, work: { type: "presses", lasts: 0.6 }, recovers: 0.4, stance: UNSTATED,
        handles: [
          { a: { type: "offset", from: onPart("table", "top"), by: { position: { x: -0.15, y: 0, z: 0 }, rotation: LEVEL } }, b: onPart("left", "tip"), hold: open, load: { type: "force", normal: 20 } },
          { a: { type: "offset", from: onPart("table", "top"), by: { position: { x: 0.15, y: 0, z: 0 }, rotation: LEVEL } }, b: onPart("right", "tip"), hold: open, load: { type: "force", normal: 20 } },
        ],
        returns: [],
      })],
    });
    for (const [id, x] of [["left", -0.15], ["right", 0.15]] as const)
      assertNear(distanceOf(played.frame(id, "tip", 0.9, "left").position, { x, y: 0.6, z: 0.65 }), 0, `${id} presses`);
  });
});
