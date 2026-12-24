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
import { playActs } from "../../../internal/test/staging/playActs";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionSport } from "./AutoMovieMotionSport";

const STANDS = { bearings: [], balanced: [], root: null, named: [], free: [] } as const;

describe("A thing that is hit", (): void => {
  test("it lies until the hit, reaches its place by weight alone, and the end that hit it comes back", (): void => {
    const middle: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    // Level at 1.5 m/s, it falls for 0.3 s.
    const target: IAutoMovieVector3 = { x: 0, y: middle.y - (9.81 * 0.3 ** 2) / 2, z: middle.z + 0.45 };
    const back: IAutoMovieVector3 = { x: 0.1, y: 0.95, z: 0.5 };
    const played = playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeBox({ id: "ball", half: { x: 0.03, y: 0.03, z: 0.03 }, mass: 0.2, at: middle }),
        placeBox({ id: "tee", half: { x: 0.02, y: 0.335, z: 0.02 }, mass: null, at: { ...middle, y: 0.335 } }),
      ],
      statements: [
        AutoMovieMotionContact.rest({ id: "lies", location, from: STAGE_START, a: onPart("tee", "top"), b: onPart("ball", "bottom"), lasts: { type: "instant", id: "hits/contact" }, stance: UNSTATED }),
        AutoMovieMotionSport.implementHit({
          id: "hits", location, from: STAGE_START, end: onPart("arm", "tip"), target: worldAt({ ...middle, z: middle.z - 0.03 }), windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
          between: { a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] }, b: { bodies: ["ball"] } }, law: { type: "solid", depth: 0 }, preparation: 0.6, delivery: 0.4, finish: 0.3,
          grips: [], holds: null, struck: onPart("ball", "middle"), leaves: { type: "place", target: worldAt(target), arrives: 0.3 }, goes: null, raises: [], ...STANDS,
          returns: [{ end: onPart("arm", "tip"), target: worldAt(back), arrives: 0.5, stance: UNSTATED }],
        }),
      ],
    });
    for (const [name, second] of [["turn", 0.6], ["contact", 1], ["finish", 1.3], ["arrival", 1.3], ["end", 1.8]] as const) assertNear(played.second(`hits/${name}`), second, name);
    for (const second of [0, 0.5, 0.99]) assertNear(distanceOf(played.frame("ball", "middle", second).position, middle), 0, `it lies at ${second}`);
    assertNear(distanceOf(played.frame("ball", "middle", 1.3).position, target), 0, "target");
    assertNear(distanceOf(played.frame("arm", "tip", 1.8).position, back), 0, "back");
  });
});
