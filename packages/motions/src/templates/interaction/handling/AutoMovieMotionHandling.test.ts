import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieRig, IAutoMovieRigLink, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_LOCATION as location } from "../../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionHandling } from "./AutoMovieMotionHandling";

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const tip = onPart("arm", "tip");
const table = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });
const cube = (at: IAutoMovieVector3) => placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at });
const arm = (length: number) => placeReacher({ id: "arm", length, at: ORIGIN });
const LIES: IAutoMovieVector3 = { x: 0.15, y: 0.64, z: 0.6 };
const CARRIED: IAutoMovieVector3 = { x: -0.2, y: 0.9, z: 0.5 };

/** A cup that slides up a mast and tips about its lip. */
const JUG: IAutoMovieRig = {
  type: "rig", id: "jug", location,
  links: [{ id: "mast", mass: null, solids: [] }, ...["sledge", "cup"].map((id): IAutoMovieRigLink => ({ id, solids: [], mass: { mass: 0.5, centre: ORIGIN, moments: { x: 0.001, y: 0.001, z: 0.001 }, products: ORIGIN } }))],
  joints: [
    {
      id: "raise", parent: "mast", child: "sledge", frame: { position: ORIGIN, rotation: turnedBy("x", 0) },
      motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 2 }, rest: 1 }] },
    },
    {
      id: "tip", parent: "sledge", child: "cup", frame: { position: ORIGIN, rotation: turnedBy("x", 0) },
      motion: { type: "axes", axes: [{ id: "about", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -120, most: 120 }, rest: 0 }] },
    },
  ],
  sites: [{ id: "lip", surface: { type: "point" }, on: { type: "link", id: "cup", frame: { position: ORIGIN, rotation: turnedBy("x", 0) } } }],
};

/** A place on the table, metres from its middle. */
const onTable = (x: number, z: number): IAutoMovieFrameReference => ({ type: "offset", from: onPart("table", "top"), by: { position: { x, y: 0, z }, rotation: turnedBy("x", 0) } });
const grip = { a: tip, b: onPart("cube", "top"), hold: OPEN };
const brings = (at: IAutoMovieVector3, arrives: number) => ({ end: onPart("cube", "top"), target: worldAt(at), arrives, stance: UNSTATED });
const picks = {
  id: "picks", location, from: STAGE_START, support: { a: onTable(LIES.x, LIES.z - 0.65), b: onPart("cube", "bottom"), clear: 0.05 },
  grip: { ...grip, lead: 1 }, arrives: 1, loads: 0.1, closes: null, stance: UNSTATED, carry: brings(CARRIED, 0.9), stays: 0,
};

describe("Things that are taken, used and put down", (): void => {
  test.each([0.45, 0.6])("a thing is lifted straight off its place, carried and put down elsewhere, with bars of %d m", (length): void => {
    const played = playActs({
      seconds: 5, bodies: [arm(length), table, cube(LIES)],
      statements: [
        AutoMovieMotionHandling.pickUp({ ...picks, holds: { type: "instant", id: "puts/leaves" } }),
        AutoMovieMotionHandling.putDown({
          id: "puts", location, from: { type: "instant", id: "picks/end" }, grip: null, place: { a: onTable(-0.15, 0), b: onPart("cube", "bottom"), clear: 0.05 },
          arrives: 1, releases: 0.2, opens: null, stays: null, stance: UNSTATED, returns: { end: tip, target: worldAt({ x: 0, y: 1, z: 0.4 }), arrives: 0.8, stance: UNSTATED },
        }),
      ],
    });
    const seconds: readonly (readonly [string, number])[] = [["picks/contact", 1], ["picks/lifts", 1.1], ["picks/end", 2], ["puts/contact", 3], ["puts/leaves", 3.2], ["puts/end", 4]];
    for (const [name, second] of seconds) assertNear(played.second(name), second, name);
    for (const second of [0, 0.6, 1.1]) assertNear(distanceOf(played.frame("cube", null, second).position, LIES), 0, `it lies at ${second}`);
    assertNear(distanceOf(played.frame("cube", "top", 2).position, CARRIED), 0, "it is carried");
    for (const second of [1, 1.5, 2, 2.6, 3.2]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, played.frame("cube", "top", second, "left").position), 0, `grip at ${second}`);
    for (const second of [3, 3.2, 4, 5]) assertNear(distanceOf(played.frame("cube", null, second).position, { x: -0.15, y: 0.64, z: 0.65 }), 0, `it rests at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 4).position, { x: 0, y: 1, z: 0.4 }), 0, "the holder comes back");
  });

  test("a thing passes an opening on the way to its place", (): void => {
    const opening: IAutoMovieVector3 = { x: -0.15, y: 0.9, z: 0.65 };
    const played = playActs({
      seconds: 4.5, bodies: [arm(0.5), table, cube(LIES)],
      statements: [
        AutoMovieMotionHandling.pickUp({ ...picks, holds: { type: "instant", id: "puts/leaves" } }),
        AutoMovieMotionHandling.putDownAperture({
          id: "puts", location, from: { type: "instant", id: "picks/end" }, grip: null, through: [brings(opening, 0.7)],
          place: { a: onTable(-0.15, 0), b: onPart("cube", "bottom"), clear: 0.05 }, arrives: 0.6, releases: 0.1, opens: null, returns: null, stays: null, stance: UNSTATED,
        }),
      ],
    });
    assertNear(played.second("puts/contact"), 3.3, "contact");
    assertNear(played.second("puts/end"), 3.4, "end");
    assertNear(distanceOf(played.frame("cube", "top", 2.7).position, opening), 0, "opening");
    assertNear(distanceOf(played.frame("cube", null, 3.4).position, { x: -0.15, y: 0.64, z: 0.65 }), 0, "place");
  });

  test("a thing is taken where it stays and then drawn along the way that is left open", (): void => {
    const free: IAutoMovieVector3 = { x: LIES.x, y: 0.88, z: LIES.z };
    const played = playActs({
      seconds: 3.5, bodies: [arm(0.5), table, cube(LIES)],
      statements: [
        AutoMovieMotionHandling.takeFromCarrier({ id: "takes", location, from: STAGE_START, grip, arrives: 1, loads: { ...STAGE_START, offset: 1.2 }, closes: null, holds: null, stance: UNSTATED }),
        // The carrier leaves the way along its normal open from the begin on, and the thing lies on its ground until it is drawn.
        AutoMovieMotionHandling.drawFromCarrier({
          id: "draws", location, from: { type: "instant", id: "takes/end" }, free: brings(free, 0.8), carry: brings(CARRIED, 0.7),
          guide: { a: onTable(LIES.x, LIES.z - 0.65), b: { type: "offset", from: onPart("cube", "bottom"), by: { position: ORIGIN, rotation: turnedBy("z", 180) } }, hold: { y: { type: "bounded", least: 0 } } },
        }),
      ],
    });
    assertNear(played.second("takes/end"), 1.2, "taken");
    assertNear(played.second("draws/drawn"), 2, "drawn");
    for (const second of [1.4, 1.7, 2]) {
      const { x, z } = played.frame("cube", null, second, "left").position;
      assertNear(Math.hypot(x - LIES.x, z - LIES.z), 0, `it stays in its guide at ${second}`);
    }
    assertNear(distanceOf(played.frame("cube", "top", 2.7).position, CARRIED), 0, "carried");
  });

  test("a thing waits, goes by the member that takes it and stays where that leaves it", (): void => {
    const into: IAutoMovieVector3 = { x: -0.15, y: 0.64, z: 0.65 };
    const lifted = (when: number, value: number) => ({ when, values: [{ of: "lift", value }] as const });
    const played = playActs({
      // The arm is turned away, so that nothing but the coupling moves the cube.
      seconds: 3.2, bodies: [placeReacher({ id: "arm", length: 0.45, at: ORIGIN, facing: 180 }), table, cube(LIES)],
      statements: [
        AutoMovieMotionPosture.play({ id: "lifts", location, from: STAGE_START, body: "arm", pace: { type: "keyed" }, keys: [lifted(0, 40), lifted(0.5, 40), lifted(1, 50), lifted(1, 60)] }),
        AutoMovieMotionHandling.feed({
          id: "feeds", location, from: STAGE_START, thing: onPart("cube"), rest: worldAt(LIES), into: worldAt(into), by: { type: "coordinate", coordinate: { body: "arm", of: "lift" } },
          way: [{ at: 40, place: { x: 0.3, y: 0, z: -0.05 } }, { at: 50, place: { x: 0.15, y: 0.1 } }, { at: 60, place: { x: 0, y: 0, z: 0 } }],
          takes: { type: "instant", id: "lifts/key1" }, arrives: { type: "instant", id: "lifts/key3" }, lasts: 0.4,
        }),
      ],
    });
    for (const [name, second] of [["takes", 0.5], ["home", 2.5], ["end", 2.9]] as const) assertNear(played.second(`feeds/${name}`), second, name);
    for (const second of [0, 0.3, 0.5]) assertNear(distanceOf(played.frame("cube", null, second, "left").position, LIES), 0, `it waits at ${second}`);
    assertNear(distanceOf(played.frame("cube", null, 1.5).position, { x: 0, y: 0.74, z: 0.625 }), 0, "it is halfway");
    for (const second of [2.5, 2.9, 3.2]) assertNear(distanceOf(played.frame("cube", null, second).position, into), 0, `it stays at ${second}`);
  });

  test("two ends are at their marks together, whichever comes first", (): void => {
    const marks = [{ x: 0.1, y: 0.9, z: 0.6 }, { x: -0.1, y: 0.9, z: 0.6 }] as const;
    const played = playActs({
      seconds: 2.5, bodies: [arm(0.5), placeReacher({ id: "other", length: 0.5, at: { x: 0, y: 0, z: 1.2 }, facing: 180 })],
      statements: [AutoMovieMotionHandling.bring({
        id: "brings", location, from: STAGE_START, stays: 0.5,
        brings: [{ end: tip, target: worldAt(marks[0]), arrives: 0.7, stance: UNSTATED }, { end: onPart("other", "tip"), target: worldAt(marks[1]), arrives: 1, stance: UNSTATED }],
      })],
    });
    assertNear(played.second("brings/brought"), 1, "brought");
    assertNear(played.second("brings/end"), 1.5, "end");
    for (const second of [1, 1.25, 1.5]) {
      assertNear(distanceOf(played.frame("arm", "tip", second).position, marks[0]), 0, `first at ${second}`);
      assertNear(distanceOf(played.frame("other", "tip", second).position, marks[1]), 0, `second at ${second}`);
    }
  });

  test("a tool goes into a passage, leaves what it drove there and comes out", (): void => {
    const mouth: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.5 };
    const along = (z: number): IAutoMovieVector3 => ({ ...mouth, z });
    const open = { z: { type: "open" }, ...OPEN } as const;
    const played = playActs({
      seconds: 3.5,
      bodies: [
        placeReacher({ id: "arm", length: 0.6, at: ORIGIN, values: { lift: 95, bend: -140 } }), placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: along(0.6) }),
      ],
      statements: [AutoMovieMotionHandling.ram({
        id: "rams", location, from: STAGE_START, guide: { a: worldAt(mouth), b: tip, hold: open }, arrives: 0.8, stance: UNSTATED,
        home: { end: tip, target: worldAt(along(0.8)), arrives: 0.6, stance: UNSTATED }, dwell: 0.2, out: { end: tip, target: worldAt(mouth), arrives: 0.5, stance: UNSTATED },
        pushes: { guide: { a: worldAt(mouth), b: onPart("cube", "middle"), hold: { z: { type: "open" } }, friction: 2 }, between: { a: { bodies: ["arm"] }, b: { bodies: ["cube"] } }, law: { type: "solid", rebound: 0 }, holds: null },
      })],
    });
    for (const [name, second] of [["contact", 0.8], ["home", 1.4], ["leaves", 1.6], ["end", 2.1]] as const) assertNear(played.second(`rams/${name}`), second, name);
    for (const second of [0.8, 1.1, 1.4, 1.6, 1.9, 2.1]) {
      const { x, y } = played.frame("arm", "tip", second, "left").position;
      assertNear(Math.hypot(x - mouth.x, y - mouth.y), 0, `it stays in the passage at ${second}`);
    }
    for (const second of [1.4, 1.6]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, along(0.8)), 0, `it is home at ${second}`);
    assertNear(played.frame("cube", null, 0.7).position.z, 0.6, "it lies in the passage until it is met");
    // The bar leans by 32.6 degrees there, so its round end of 0.02 m stands 0.02 (1 - cos 32.6) before its site.
    for (const second of [1.6, 2.1, 3.5]) assertNear(played.frame("cube", null, second).position.z, 0.8432, `it stays where it was driven at ${second}`, 0.0021);
    assertNear(distanceOf(played.frame("arm", "tip", 2.1).position, mouth), 0, "it is out");
  });

  test("a lip is over the mouth upright, tipped and upright again", (): void => {
    const played = playActs({
      seconds: 3.5, bodies: [{ id: "jug", location, rig: JUG, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0.65 }, rotation: turnedBy("x", 0) } } }, table],
      statements: [AutoMovieMotionHandling.pour({
        id: "pours", location, from: STAGE_START, lip: onPart("jug", "lip"), mouth: onPart("table", "top"), gap: 0.2, stance: UNSTATED,
        upright: { turnX: { type: "held", value: 0 }, turnY: { type: "open" }, turnZ: { type: "open" } },
        tipped: { turnX: { type: "held", value: 70 }, turnY: { type: "open" }, turnZ: { type: "open" } },
        times: { approach: 1, tip: 0.6, flow: 0.8, right: 0.5 },
      })],
    });
    const seconds: readonly (readonly [string, number])[] = [["pours/over", 1], ["pours/tipped", 1.6], ["pours/rights", 2.4], ["pours/end", 2.9]];
    for (const [name, second] of seconds) assertNear(played.second(name), second, name);
    for (const [second, turn] of [[1, 0], [1.6, 70], [2, 70], [2.4, 70], [2.9, 0]] as const) {
      const { position, rotation } = played.frame("jug", "lip", second);
      assertNear(distanceOf(position, { x: 0, y: 0.8, z: 0.65 }), 0, `place at ${second}`);
      assertNear((2 * Math.atan2(rotation.x, rotation.w) * 180) / Math.PI, turn, `turn at ${second}`, 0.6);
    }
  });

  test("two ends play their own places, and the act ends with the last one", (): void => {
    const key = (x: number, when: number) => ({ on: onTable(x, 0), when, lasts: 0.1 });
    const played = playActs({
      seconds: 3, bodies: [arm(0.5), placeReacher({ id: "other", length: 0.5, at: { x: 0, y: 0, z: 1.3 }, facing: 180 }), table],
      statements: [AutoMovieMotionHandling.play({
        id: "plays", location, from: STAGE_START, supports: [], stance: UNSTATED,
        voices: [
          { id: "low", end: tip, hold: OPEN, force: null, clear: 0.02, sites: [key(0.1, 1), key(0.2, 0.4)] },
          { id: "high", end: onPart("other", "tip"), hold: OPEN, force: null, clear: 0.02, sites: [key(-0.2, 1.2)] },
        ],
      })],
    });
    assertNear(played.second("plays/way/low/contact1"), 1.5, "second key");
    assertNear(played.second("plays/way/high/contact0"), 1.2, "other end");
    assertNear(played.second("plays/end"), 1.6, "end");
    assertNear(distanceOf(played.frame("arm", "tip", 1.55).position, { x: 0.2, y: 0.6, z: 0.65 }), 0, "place of the second key");
    assertNear(distanceOf(played.frame("other", "tip", 1.25).position, { x: -0.2, y: 0.6, z: 0.65 }), 0, "place of the other end");
  });
});
