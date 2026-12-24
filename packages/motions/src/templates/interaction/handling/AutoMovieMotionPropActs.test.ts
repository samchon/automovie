import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_LOCATION as location } from "../../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { turnedBy } from "../../../internal/test/staging/turnedBy";
import { walkerSteps } from "../../../internal/test/staging/walkerSteps";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPropActs } from "./AutoMovieMotionPropActs";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const STILL = turnedBy("y", 0);
const table = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });

describe("Things that are let go and loads that are worked against", (): void => {
  test.each([0, 2])("a thing that is let go at %d m/s goes on by its weight alone", (speed): void => {
    const cube = placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x: 0, y: 1.04, z: 0 } });
    const shelf = placeBox({ id: "shelf", half: { x: 0.02, y: 0.02, z: 0.02 }, mass: null, at: { x: 0, y: 0.98, z: 0 } });
    const played = playActs({
      seconds: 1, bodies: [shelf, cube],
      statements: [AutoMovieMotionPropActs.release({
        id: "lets", location, from: STAGE_START, lets: 0.4, after: 0.3, opens: null, stance: UNSTATED,
        grip: {
          // A thing that only falls hangs below what holds it.
          a: speed === 0 ? { type: "offset", from: onPart("shelf", "bottom"), by: { position: ORIGIN, rotation: turnedBy("z", 180) } } : onPart("shelf", "top"),
          b: { type: "offset", from: onPart("cube", "middle"), by: { position: { x: 0, y: speed === 0 ? 0.04 : -0.04, z: 0 }, rotation: STILL } },
          begin: { over: 0 }, ...(speed === 0 ? {} : { end: { over: 0, speed, speedTolerance: 0.01 } }),
        },
      })],
    });
    assertNear(played.second("lets/open"), 0.4, "open");
    assertNear(played.second("lets/end"), 0.7, "end");
    const { y } = played.frame("cube", "middle", 0.4).position;
    for (const time of [0.1, 0.2, 0.3]) assertNear(played.frame("cube", "middle", 0.4 + time).position.y, y + speed * time - (9.81 * time ** 2) / 2, `height ${time} s later`, 0.004);
  });

  test("a load that stays is pressed for its time, and the end comes back", (): void => {
    const back: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.5 };
    const tip = onPart("arm", "tip");
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), table],
      statements: [AutoMovieMotionPropActs.pushPull({
        id: "presses", location, from: STAGE_START, arrives: 0.8, work: { type: "presses", lasts: 1 }, stance: UNSTATED, recovers: 0.6,
        handles: [{ a: onPart("table", "top"), b: tip, hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, load: { type: "force", normal: 40 } }],
        returns: [{ end: tip, target: worldAt(back), arrives: 0.6, stance: UNSTATED }],
      })],
    });
    for (const [name, second] of [["contact", 0.8], ["release", 1.8], ["end", 2.4]] as const) assertNear(played.second(`presses/${name}`), second, name);
    for (const second of [0.8, 1.3, 1.8]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, { x: 0, y: 0.6, z: 0.65 }), 0, `it presses at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 2.4).position, back), 0, "it comes back");
  });

  test("a load goes its way, and what steps behind it goes along", (): void => {
    const [height, stride, legs] = [0.52, 0.24, 4];
    const { steps, seconds: last } = walkerSteps({ legs, height, stride, passes: 2 });
    const ground = placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
    const cart = placeBox({ id: "cart", half: { x: 0.15, y: 0.2, z: 0.1 }, mass: 5, at: { x: 0, y: 0.2, z: 0.6 }, velocity: { x: 0, y: 0, z: stride } });
    const played = playActs({
      seconds: last, bodies: [ground, cart, placeWalker({ id: "walker", legs, height, speed: stride })],
      statements: [AutoMovieMotionPropActs.pushPull({
        id: "pushes", location, from: STAGE_START, arrives: 0, stance: UNSTATED, returns: [], recovers: 0,
        handles: [{ a: { type: "offset", from: onPart("cart"), by: { position: { x: 0, y: height - 0.2, z: -0.6 }, rotation: turnedBy("z", 180) } }, b: onPart("walker") }],
        work: {
          type: "travels",
          load: {
            pace: { type: "even", ramp: 0 },
            course: { type: "points", frame: onPart("cart"), in: { type: "world" }, points: [{ place: { x: 0, y: 0.2, z: 0.6 + stride * last } }], attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } } },
          },
          steps: { ...steps, carrier: null },
        },
      })],
    });
    assertNear(played.second("pushes/release"), last, "release");
    for (const second of [0, 0.6, 1.2, 1.9]) {
      assertNear(played.frame("cart", null, second).position.z, 0.6 + stride * second, `load at ${second}`, 0.003);
      assertNear(played.frame("walker", null, second).position.z, stride * second, `trunk at ${second}`, 0.003);
    }
  });
});
