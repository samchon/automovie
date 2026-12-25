import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionThrowing } from "./AutoMovieMotionThrowing";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const SMALL: IAutoMovieVector3 = { x: 0.03, y: 0.03, z: 0.03 };
const START: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
const TARGET: IAutoMovieVector3 = { x: 0.2, y: 0.5, z: 2.2 };
const BACK: IAutoMovieVector3 = { x: 0.1, y: 0.95, z: 0.5 };
const middle = onPart("ball", "middle");
const STANDS = { bearings: [], balanced: [], root: null, named: [], free: [] } as const;
const THROW = {
  id: "throws", from: STAGE_START, thrown: middle, grips: [{ a: onPart("arm", "tip"), b: middle, hold: OPEN }],
  windup: {
    type: "joints",
    joints: [
      { coordinate: { body: "arm", of: "lift" }, begins: 0.3, turn: 45, at: 10, share: 0.7 },
      { coordinate: { body: "arm", of: "bend" }, begins: 0.2, turn: -130, at: -70, share: 0.6 },
    ],
  },
  leaves: { type: "place", target: worldAt(TARGET), arrives: 0.6 }, preparation: 0.5, finish: 0.4, opens: null, ...STANDS,
} as const;

describe("A thing that is thrown and caught", (): void => {
  test("a second end guides the thing, lets go before the release, and the thrower comes back", (): void => {
    const played = playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeBox({ id: "ball", half: SMALL, mass: 0.2, at: START }),
        // Its arm points along -X, so that both tips begin at one place.
        placeReacher({ id: "other", length: 0.5, at: { x: START.z, y: 0, z: START.z }, facing: -90 }),
      ],
      statements: [AutoMovieMotionThrowing.throwObject({
        ...THROW, delivery: 0.4, goes: null, guides: [{ a: onPart("other", "tip"), b: middle, hold: OPEN, lets: 0.2 }],
        returns: [{ end: onPart("arm", "tip"), target: worldAt(BACK), arrives: 0.5, stance: UNSTATED }],
      })],
    });
    for (const [name, second] of [["turn", 0.5], ["lets0", 0.7], ["release", 0.9], ["finish", 1.3], ["arrival", 1.5], ["end", 1.8]] as const) assertNear(played.second(`throws/${name}`), second, name);
    for (const second of [0, 0.3, 0.6]) for (const holder of ["arm", "other"])
      assertNear(distanceOf(played.frame(holder, "tip", second).position, played.frame("ball", "middle", second).position), 0, `${holder} holds it at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 0.89).position, played.frame("ball", "middle", 0.89).position), 0, "it is held until the release");
    assertNear(distanceOf(played.frame("ball", "middle", 1.5).position, TARGET), 0, "target");
    assertNear(distanceOf(played.frame("arm", "tip", 1.8).position, BACK), 0, "back");
  });

  test("a beat of the way that the body goes may give the release", (): void => {
    const beat = (name: string, arrives: number) => ({ name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [] });
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeBox({ id: "ball", half: SMALL, mass: 0.2, at: START })],
      statements: [AutoMovieMotionThrowing.throwObject({
        ...THROW, delivery: { type: "instant", id: "throws/goes/high" }, guides: [], returns: [],
        goes: { beats: [beat("leaves", 0.6), beat("high", 0.35)], contacts: [], balanced: [] },
      })],
    });
    for (const [name, second] of [["goes/high", 0.95], ["release", 0.95], ["arrival", 1.55]] as const) assertNear(played.second(`throws/${name}`), second, name);
    assertNear(distanceOf(played.frame("ball", "middle", 1.55).position, TARGET), 0, "target");
  });

  test("a flying thing is met where it flies and drawn with the catch", (): void => {
    const met: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0.7 };
    const drawn: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.55 };
    const speed: IAutoMovieVector3 = { x: 0, y: 2, z: -2 };
    /** Where it flies, so that it comes to the place of the catch after 0.6 s. */
    const flies = (second: number): IAutoMovieVector3 => {
      const before: number = 0.6 - second;
      return { x: 0, y: met.y - speed.y * before + (9.81 * (0.6 ** 2 - second ** 2)) / 2, z: met.z - speed.z * before };
    };
    const played = playActs({
      seconds: 1.3, bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeBox({ id: "ball", half: SMALL, mass: 0.2, at: flies(0), velocity: speed })],
      statements: [AutoMovieMotionThrowing.catchObject({
        id: "catches", from: STAGE_START, goes: null, arrives: 0.6, loads: 0.1, lasts: null, stance: UNSTATED,
        holds: [{ grip: { a: onPart("arm", "tip"), b: middle, hold: OPEN }, closes: null }],
        gives: { end: middle, target: worldAt(drawn), arrives: 0.3, stance: UNSTATED },
      })],
    });
    for (const [name, second] of [["contact", 0.6], ["closed", 0.7], ["end", 0.9]] as const) assertNear(played.second(`catches/${name}`), second, name);
    for (const second of [0.2, 0.4, 0.6]) assertNear(distanceOf(played.frame("ball", "middle", second).position, flies(second)), 0, `it flies at ${second}`);
    for (const second of [0.6, 0.75, 0.9, 1.3]) assertNear(distanceOf(played.frame("ball", "middle", second).position, played.frame("arm", "tip", second).position), 0, `it is held at ${second}`);
    assertNear(distanceOf(played.frame("ball", "middle", 0.9).position, drawn), 0, "drawn");
  });

  test("throwObject covers opens members and speed leaves", (): void => {
    const played = playActs({
      seconds: 1.8,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeBox({ id: "ball", half: SMALL, mass: 0.2, at: START })],
      statements: [AutoMovieMotionThrowing.throwObject({
        ...THROW, delivery: 0.4, goes: null, guides: [], returns: [],
        leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0.5, z: 2 } }, speedTolerance: 0.1 },
        opens: { bends: [{ coordinate: { body: "arm", of: "turn" }, value: 15 }], arrives: 0.25 },
      })],
    });
    assertNear(played.second("throws/release"), 0.9, "release");
    assertNear(played.frame("ball", "middle", 1.1).position.z, played.frame("ball", "middle", 0.9).position.z + 2 * 0.2, "speed leaves along Z", 0.03);
    assertNear(played.value("arm", "turn", 1.15), 15, "opens bend after release", 1);
  });

  test("catchObject covers goes course, finite lasts, closing members, gives: null, and stated stance", (): void => {
    const met: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0.7 };
    const speed: IAutoMovieVector3 = { x: 0, y: 2, z: -2 };
    const flies = (second: number): IAutoMovieVector3 => {
      const before: number = 0.6 - second;
      return { x: 0, y: met.y - speed.y * before + (9.81 * (0.6 ** 2 - second ** 2)) / 2, z: met.z - speed.z * before };
    };
    const beat = (name: string, arrives: number) => ({ name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [] });
    const played = playActs({
      seconds: 1.5,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }),
        placeBox({ id: "ball", half: SMALL, mass: 0.2, at: flies(0), velocity: speed }),
      ],
      statements: [AutoMovieMotionThrowing.catchObject({
        id: "catches", from: STAGE_START,
        goes: { beats: [beat("steps", 0.4), beat("plants", 0.2)], contacts: [], balanced: [] },
        arrives: { type: "instant", id: "catches/goes/plants" }, loads: 0.1, lasts: 0.4,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] },
        holds: [{
          grip: { a: onPart("arm", "tip"), b: middle, hold: OPEN },
          closes: {
            on: { bodies: ["ball"] }, depth: 0.001, opens: [{ coordinate: { body: "arm", of: "bend" }, value: -80 }],
            members: [{ solid: { body: "arm", part: "far" }, by: [{ body: "arm", of: "bend" }], later: 0, spread: 0.5 }],
            parts: null,
          },
        }],
        gives: null,
      })],
    });
    assertNear(played.second("catches/contact"), 0.6, "contact driven by goes beat");
    assertNear(played.second("catches/closed"), 0.7, "closed");
    assertNear(played.second("catches/end"), 1.1, "finite lasts ends at closed + 0.4");
    for (const second of [0.6, 0.85, 1.05]) {
      assertNear(distanceOf(played.frame("ball", "middle", second).position, played.frame("arm", "tip", second).position), 0, `held during finite lasts at ${second}`);
    }
  });
});
