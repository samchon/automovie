import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieRig, IAutoMovieRigLink, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { readHeldKnots } from "../../../internal/test/staging/readHeldKnots";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionHandling } from "./AutoMovieMotionHandling";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const tip = onPart("arm", "tip");
const table = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });
const cube = (at: IAutoMovieVector3) => placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at });
/** The same cube, which sticks where it is in a passage. */
const wad = (at: IAutoMovieVector3) => placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at, pull: 10 });
const arm = (length: number) => placeReacher({ id: "arm", length, at: ORIGIN });
const LIES: IAutoMovieVector3 = { x: 0.15, y: 0.64, z: 0.6 };
const CARRIED: IAutoMovieVector3 = { x: -0.2, y: 0.9, z: 0.5 };

/** A cup that slides up a mast and tips about its lip. */
const JUG: IAutoMovieRig = {
  type: "rig", id: "jug",
  links: [{ id: "mast", mass: null, solids: [] }, ...["sledge", "cup"].map((id): IAutoMovieRigLink => ({ id, solids: [], mass: { mass: 0.5, centre: ORIGIN, moments: { x: 0.001, y: 0.001, z: 0.001 }, products: ORIGIN } }))],
  joints: [
    {
      id: "raise", parent: "mast", child: "sledge", frame: { position: ORIGIN, rotation: LEVEL },
      motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 2 }, rest: 1 }] },
    },
    {
      id: "tip", parent: "sledge", child: "cup", frame: { position: ORIGIN, rotation: LEVEL },
      motion: { type: "axes", axes: [{ id: "about", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -120, most: 120 }, rest: 0 }] },
    },
  ],
  sites: [{ id: "lip", surface: { type: "point" }, on: { type: "link", id: "cup", frame: { position: ORIGIN, rotation: LEVEL } } }],
};

/** A place on the table, metres from its middle. */
const onTable = (x: number, z: number): IAutoMovieFrameReference => ({ type: "offset", from: onPart("table", "top"), by: { position: { x, y: 0, z }, rotation: LEVEL } });
const grip = { a: tip, b: onPart("cube", "top"), hold: OPEN };
const brings = (at: IAutoMovieVector3, arrives: number) => ({ end: onPart("cube", "top"), target: worldAt(at), arrives, stance: UNSTATED });
const picks = {
  id: "picks", from: STAGE_START, support: { a: onTable(LIES.x, LIES.z - 0.65), b: onPart("cube", "bottom"), clear: 0.05 },
  grip, arrives: 1, loads: 0.1, closes: null, stance: UNSTATED, carry: brings(CARRIED, 0.9), stays: 0,
};

describe("Things that are taken, used and put down", (): void => {
  test.each([0.45, 0.6])("a thing is lifted straight off its place, carried and put down elsewhere, with bars of %d m", (length): void => {
    const played = playActs({
      seconds: 5, bodies: [arm(length), table, cube(LIES)],
      statements: [
        AutoMovieMotionHandling.pickUp({ ...picks, holds: { type: "instant", id: "puts/leaves" } }),
        AutoMovieMotionHandling.putDown({
          id: "puts", from: { type: "instant", id: "picks/end" }, grip: null, place: { a: onTable(-0.15, 0), b: onPart("cube", "bottom"), clear: 0.05 },
          arrives: 1, releases: 0.2, opens: null, stays: null, stance: UNSTATED, returns: { end: tip, target: worldAt({ x: 0, y: 0.95, z: 0.5 }), arrives: 0.8, stance: UNSTATED },
        }),
      ],
    });
    const moments = ["puts/contact", "puts/leaves", "puts/end", "close"];
    readHeldKnots(played, "arm", "tip", moments);
    readHeldKnots(played, "cube", "top", moments);
    const seconds: readonly (readonly [string, number])[] = [["picks/contact", 1], ["picks/lifts", 1.1], ["picks/end", 2], ["puts/contact", 3], ["puts/leaves", 3.2], ["puts/end", 4]];
    for (const [name, second] of seconds) assertNear(played.second(name), second, name);
    for (const second of [0, 0.6, 1.1]) assertNear(distanceOf(played.frame("cube", null, second).position, LIES), 0, `it lies at ${second}`);
    assertNear(distanceOf(played.frame("cube", "top", 2).position, CARRIED), 0, "it is carried");
    for (const second of [1, 1.5, 2, 2.6, 3.2]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, played.frame("cube", "top", second, "left").position), 0, `grip at ${second}`);
    for (const second of [3, 3.2, 4, 5]) assertNear(distanceOf(played.frame("cube", null, second).position, { x: -0.15, y: 0.64, z: 0.65 }), 0, `it rests at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 4).position, { x: 0, y: 0.95, z: 0.5 }), 0, "the holder comes back");
  });

  test("a release and its return keep their targets when the idle tail changes", (): void => {
    const back = { x: 0, y: 0.95, z: 0.5 };
    const results = [4.25, 6].map((seconds) => {
      const { played, errors } = drawActs({
        seconds, bodies: [arm(0.525), table, cube(LIES)],
        statements: [
          AutoMovieMotionHandling.pickUp({ ...picks, holds: { type: "instant", id: "puts/leaves" } }),
          AutoMovieMotionHandling.putDown({
            id: "puts", from: { type: "instant", id: "picks/end" }, grip: null, place: { a: onTable(-0.15, 0), b: onPart("cube", "bottom"), clear: 0.05 },
            arrives: 1, releases: 0.2, opens: null, stays: null, stance: UNSTATED, returns: { end: tip, target: worldAt(back), arrives: 0.8, stance: UNSTATED },
          }),
        ],
      });
      const release = played.second("puts/leaves");
      const end = played.second("puts/end");
      return { played, errors, release, end, seconds };
    });
    for (const { played, errors, release, end, seconds } of results) {
      assert.deepEqual(errors, []);
      assertNear(release, 3.2, "released");
      assertNear(end, 4, "return");
      assertNear(distanceOf(played.frame("arm", "tip", release, "left").position, played.frame("cube", "top", release, "left").position), 0, "last touch");
      for (const second of [end, seconds])
        assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, back), 0, "returned");
    }
  });
  test("a thing passes an opening on the way to its place", (): void => {
    const opening: IAutoMovieVector3 = { x: -0.15, y: 0.9, z: 0.65 };
    const played = playActs({
      seconds: 4.5, bodies: [arm(0.5), table, cube(LIES)],
      statements: [
        AutoMovieMotionHandling.pickUp({ ...picks, holds: { type: "instant", id: "puts/leaves" } }),
        AutoMovieMotionHandling.putDownAperture({
          id: "puts", from: { type: "instant", id: "picks/end" }, grip: null, through: [brings(opening, 0.7)],
          place: { a: onTable(-0.15, 0), b: onPart("cube", "bottom"), clear: 0.05 }, arrives: 0.6, releases: 0.1, opens: null, returns: null, stays: null, stance: UNSTATED,
        }),
      ],
    });
    readHeldKnots(played, "arm", "tip", ["picks/end", "puts/contact", "puts/leaves", "close"]);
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
        AutoMovieMotionContact.rest({ id: "inCarrier", from: STAGE_START, a: onTable(LIES.x, LIES.z - 0.65), b: onPart("cube", "bottom"), lasts: { type: "instant", id: "draws/begin" }, stance: UNSTATED }),
        AutoMovieMotionHandling.takeFromCarrier({ id: "takes", from: STAGE_START, grip, arrives: 1, loads: { ...STAGE_START, offset: 1.2 }, closes: null, holds: null, stance: UNSTATED }),
        // The carrier leaves the way along its normal open from the begin on, and the thing lies on its ground until it is drawn.
        AutoMovieMotionHandling.drawFromCarrier({
          id: "draws", from: { type: "instant", id: "takes/end" }, free: brings(free, 0.8), carry: brings(CARRIED, 0.7),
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
        AutoMovieMotionPosture.play({ id: "lifts", from: STAGE_START, body: "arm", pace: { type: "keyed" }, keys: [lifted(0, 40), lifted(0.5, 40), lifted(1, 50), lifted(1, 60)] }),
        AutoMovieMotionHandling.feed({
          id: "feeds", from: STAGE_START, thing: onPart("cube"), rest: worldAt(LIES), into: worldAt(into), by: { type: "coordinate", coordinate: { body: "arm", of: "lift" } },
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
        id: "brings", from: STAGE_START, stays: 0.5,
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
        placeReacher({ id: "arm", length: 0.6, at: ORIGIN, values: { lift: 95, bend: -140 } }), wad(along(0.6)),
      ],
      statements: [AutoMovieMotionHandling.ram({
        id: "rams", from: STAGE_START, guide: { a: worldAt(mouth), b: tip, hold: open }, arrives: 0.8, stance: UNSTATED,
        home: { end: tip, target: worldAt(along(0.8)), arrives: 0.6, stance: UNSTATED }, dwell: 0.2, out: { end: tip, target: worldAt(mouth), arrives: 0.5, stance: UNSTATED },
        pushes: { guide: { a: worldAt(mouth), b: onPart("cube", "middle"), hold: {} }, along: "z", meets: { tool: 0.06, thing: 0.1 }, left: { tool: 0.3, thing: 0.34 }, holds: null },
      })],
    });
    readHeldKnots(played, "arm", "tip", ["rams/contact", "rams/home", "rams/leaves", "rams/end", "close"]);
    readHeldKnots(played, "cube", "middle", ["rams/home", "rams/leaves", "rams/end", "close"]);
    for (const [name, second] of [["contact", 0.8], ["home", 1.4], ["leaves", 1.6], ["end", 2.1]] as const) assertNear(played.second(`rams/${name}`), second, name);
    for (const second of [0.8, 1.1, 1.4, 1.6, 1.9, 2.1]) {
      const { x, y } = played.frame("arm", "tip", second, "left").position;
      assertNear(Math.hypot(x - mouth.x, y - mouth.y), 0, `it stays in the passage at ${second}`);
    }
    for (const second of [1.4, 1.6]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, along(0.8)), 0, `it is home at ${second}`);
    assertNear(played.frame("cube", null, 0.7).position.z, 0.6, "it lies in the passage until it is met");
    for (const second of [1.6, 2.1, 3.5]) assertNear(played.frame("cube", null, second).position.z, 0.84, `it stays where it was driven at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 2.1).position, mouth), 0, "it is out");
  });

  test("a lip is over the mouth upright, tipped and upright again", (): void => {
    const played = playActs({
      seconds: 3.5, bodies: [{ id: "jug", rig: JUG, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0.65 }, rotation: LEVEL } } }, table],
      statements: [AutoMovieMotionHandling.pour({
        id: "pours", from: STAGE_START, lip: onPart("jug", "lip"), mouth: onPart("table", "top"), gap: 0.2, stance: UNSTATED,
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
        id: "plays", from: STAGE_START, supports: [], stance: UNSTATED,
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

  test("pickUp covers closing members, support: null, carry: null, kept stays, and stated stance", (): void => {
    const finger = placeReacher({ id: "finger", length: 0.4, at: { x: 0.75, y: 0.04, z: 0.6 }, facing: -90, values: { lift: 40, bend: -50 } });
    const closeCube = {
      on: { bodies: ["cube"] }, depth: 0, opens: [{ coordinate: { body: "finger", of: "bend" }, value: -50 }] as const,
      members: [{ solid: { body: "finger", part: "far" }, by: [{ body: "finger", of: "bend" }] as const, later: 0, spread: 0.5 }] as const,
      parts: null,
    };
    const stance = { ...UNSTATED, bearings: [{ type: "stays" as const, end: onPart("arm"), on: worldAt(ORIGIN) }] };
    // Free-floating cube (support: null) with closing members and kept stays = 0.4.
    const kept = playActs({
      seconds: 3, gravity: 0, bodies: [arm(0.5), cube(LIES), finger],
      statements: [AutoMovieMotionHandling.pickUp({
        id: "picks", from: STAGE_START, support: null, grip, arrives: 0.8, loads: 0.1,
        closes: closeCube, stance, carry: brings(CARRIED, 0.7), stays: 0.4, holds: null,
      })],
    });
    readHeldKnots(kept, "arm", "tip", ["picks/lifts", "picks/end", "picks/way/carries/end", "close"]);
    readHeldKnots(kept, "cube", "top", ["picks/lifts", "picks/end", "picks/way/carries/end", "close"]);
    assertNear(kept.second("picks/end"), 1.6, "end at carry arrival");
    for (const second of [1.6, 1.8, 2.0]) assertNear(distanceOf(kept.frame("cube", "top", second, "left").position, CARRIED), 0, `kept place at ${second}`);

    // carry: null ends at lifts.
    const noCarry = playActs({
      seconds: 2, gravity: 0, bodies: [arm(0.5), cube(LIES)],
      statements: [AutoMovieMotionHandling.pickUp({
        id: "grabs", from: STAGE_START, support: null, grip, arrives: 0.8, loads: 0.1,
        closes: null, stance, carry: null, stays: 0, holds: null,
      })],
    });
    assertNear(noCarry.second("grabs/end"), 0.9, "carry: null ends at lifts");
  });

  test("takeFromCarrier covers closes and finite holds; drawFromCarrier covers carry: null", (): void => {
    const free: IAutoMovieVector3 = { x: LIES.x, y: 0.88, z: LIES.z };
    const away: IAutoMovieVector3 = { x: LIES.x, y: 1.05, z: 0.45 };
    const topClear = { type: "offset" as const, from: onPart("cube", "top"), by: { position: { x: 0, y: 0.02, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const finger = placeReacher({ id: "finger", length: 0.4, at: { x: 0.75, y: 0, z: 0.78 }, facing: -90, values: { lift: 40, bend: -50 } });
    const played = playActs({
      seconds: 2.3, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.55, at: { x: 0, y: 0.4, z: 0 } }), table, cube(LIES), finger],
      statements: [
        AutoMovieMotionContact.rest({ id: "inCarrier", from: STAGE_START, a: onTable(LIES.x, LIES.z - 0.65), b: onPart("cube", "bottom"), lasts: { type: "instant", id: "draws/begin" }, stance: UNSTATED }),
        AutoMovieMotionHandling.takeFromCarrier({
          id: "takes", from: STAGE_START, grip: { a: tip, b: topClear, hold: OPEN }, arrives: { ...STAGE_START, offset: 0.8 }, loads: 0.2, holds: 0.7, stance: UNSTATED,
          closes: {
            on: { bodies: ["table"] }, depth: 0.001, opens: [{ coordinate: { body: "finger", of: "bend" }, value: -50 }],
            members: [{ solid: { body: "finger", part: "far" }, by: [{ body: "finger", of: "bend" }], later: 0, spread: 0.5 }],
            parts: null,
          },
        }),
        AutoMovieMotionHandling.drawFromCarrier({
          id: "draws", from: { type: "instant", id: "takes/end" }, free: brings(free, 0.7), carry: null,
          guide: { a: onTable(LIES.x, LIES.z - 0.65), b: { type: "offset", from: onPart("cube", "bottom"), by: { position: ORIGIN, rotation: turnedBy("z", 180) } }, hold: { y: { type: "bounded", least: 0 } } },
        }),
        AutoMovieMotionReach.bring({
          id: "retracts", from: { type: "instant", id: "draws/end" }, end: tip, target: worldAt(away), arrives: 0.4, stance: UNSTATED,
        }),
      ],
    });
    assertNear(played.second("takes/contact"), 0.8, "contact anchored at 0.8");
    assertNear(played.second("takes/end"), 1.0, "taken at 1.0");
    assertNear(played.second("draws/drawn"), 1.7, "drawn at 1.7");
    assertNear(played.second("draws/end"), 1.7, "carry: null ends at drawn");
    assertNear(distanceOf(played.frame("cube", "top", 1.7, "left").position, free), 0, "free reached");
    // Closing finger moves from open (-50) toward the cube during takes.
    assert.ok(played.value("finger", "bend", 1.0) < -55, `closing finger moved onto cube (bend=${played.value("finger", "bend", 1.0)})`);
    // Release boundary on both sides: held before 1.7 s, separated after finite holds ends at 1.7 s.
    assertNear(distanceOf(played.frame("arm", "tip", 1.65).position, played.frame("cube", "top", 1.65).position), 0.02, "held before finite holds release");
    assert.ok(distanceOf(played.frame("arm", "tip", 2.1).position, played.frame("cube", "top", 2.1).position) > 0.12, "separated after finite holds release");
  });

  test("putDown covers opens and finite stays; putDownAperture covers multiple through places, opens, and returns", (): void => {
    const mid1: IAutoMovieVector3 = { x: -0.05, y: 0.92, z: 0.6 };
    const mid2: IAutoMovieVector3 = { x: -0.15, y: 0.88, z: 0.65 };
    const back: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.45 };
    const member = placeReacher({ id: "member", length: 0.3, at: { x: 3, y: 0, z: 0 }, values: { bend: -45 } });
    const opens = { bends: [{ coordinate: { body: "member", of: "bend" }, value: -30 }] as const, arrives: 0.2 };

    const { played: put, errors } = drawActs({
      seconds: 4.5, gravity: 0, bodies: [arm(0.5), table, cube(LIES), member],
      statements: [
        AutoMovieMotionHandling.pickUp({ ...picks, holds: { type: "instant", id: "puts/leaves" } }),
        AutoMovieMotionHandling.putDown({
          id: "puts", from: { type: "instant", id: "picks/end" }, grip: null,
          place: { a: onTable(-0.15, 0), b: onPart("cube", "bottom"), clear: 0.05 },
          arrives: 0.8, releases: 0.2, opens, stays: 0.5, stance: UNSTATED, returns: null,
        }),
      ],
    });
    readHeldKnots(put, "arm", "tip", ["puts/contact", "puts/leaves", "puts/way/places/end", "close"]);
    readHeldKnots(put, "cube", "top", ["puts/contact", "puts/leaves", "puts/way/places/end", "close"]);
    assert.deepEqual(errors, []);
    assertNear(put.value("member", "bend", put.second("puts/contact") + 0.2), -30, "putDown opens executed", 0.6);
    assertNear(distanceOf(put.frame("cube", null, 3.2).position, { x: -0.15, y: 0.64, z: 0.65 }), 0, "putDown rests during finite stays");

    const aperture = playActs({
      seconds: 5, bodies: [arm(0.5), table, cube(LIES), member],
      statements: [
        AutoMovieMotionHandling.pickUp({ ...picks, holds: { type: "instant", id: "puts/leaves" } }),
        AutoMovieMotionHandling.putDownAperture({
          id: "puts", from: { type: "instant", id: "picks/end" }, grip: null,
          through: [brings(mid1, 0.5), brings(mid2, 0.5)],
          place: { a: onTable(-0.15, 0), b: onPart("cube", "bottom"), clear: 0.05 },
          arrives: 0.5, releases: 0.2, opens, stays: null, stance: UNSTATED,
          returns: { end: tip, target: worldAt(back), arrives: 0.5, stance: UNSTATED },
        }),
      ],
    });
    assertNear(distanceOf(aperture.frame("cube", "top", 2.5).position, mid1), 0, "first aperture waypoint");
    assertNear(distanceOf(aperture.frame("cube", "top", 3.0).position, mid2), 0, "second aperture waypoint");
    assertNear(distanceOf(aperture.frame("arm", "tip", aperture.second("puts/end")).position, back), 0, "aperture returned");
  });

  test("ram covers pushes: null and finite holds", (): void => {
    const mouth: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.5 };
    const along = (z: number): IAutoMovieVector3 => ({ ...mouth, z });
    const open = { z: { type: "open" }, ...OPEN } as const;
    const noPush = playActs({
      seconds: 2.5, bodies: [placeReacher({ id: "arm", length: 0.6, at: ORIGIN, values: { lift: 95, bend: -140 } })],
      statements: [AutoMovieMotionHandling.ram({
        id: "rams", from: STAGE_START, guide: { a: worldAt(mouth), b: tip, hold: open }, arrives: 0.6, stance: UNSTATED,
        home: { end: tip, target: worldAt(along(0.8)), arrives: 0.5, stance: UNSTATED }, dwell: 0.2,
        out: { end: tip, target: worldAt(mouth), arrives: 0.4, stance: UNSTATED }, pushes: null,
      })],
    });
    assertNear(distanceOf(noPush.frame("arm", "tip", 1.1, "left").position, along(0.8)), 0, "ram without pushes reaches home");

    const finiteHolds = playActs({
      seconds: 3,
      bodies: [placeReacher({ id: "arm", length: 0.6, at: ORIGIN, values: { lift: 95, bend: -140 } }), wad(along(0.6))],
      statements: [AutoMovieMotionHandling.ram({
        id: "rams", from: STAGE_START, guide: { a: worldAt(mouth), b: tip, hold: open }, arrives: 0.6, stance: UNSTATED,
        home: { end: tip, target: worldAt(along(0.8)), arrives: 0.5, stance: UNSTATED }, dwell: 0.2,
        out: { end: tip, target: worldAt(mouth), arrives: 0.4, stance: UNSTATED },
        pushes: { guide: { a: worldAt(mouth), b: onPart("cube", "middle"), hold: {} }, along: "z", meets: { tool: 0.06, thing: 0.1 }, left: { tool: 0.3, thing: 0.34 }, holds: { type: "instant", id: "rams/end" } },
      })],
    });
    assertNear(finiteHolds.frame("cube", null, 1.5).position.z, 0.84, "finite holds keeps driven cube during hold");
  });

  test("feed covers rest: null, lasts: null, and lasts: 0", (): void => {
    const into: IAutoMovieVector3 = { x: -0.15, y: 0.64, z: 0.65 };
    const lifted = (when: number, value: number) => ({ when, values: [{ of: "lift", value }] as const });
    for (const lasts of [null, 0] as const) {
      const played = playActs({
        seconds: 2.5, bodies: [placeReacher({ id: "arm", length: 0.45, at: ORIGIN, facing: 180 }), table, cube(LIES)],
        statements: [
          AutoMovieMotionPosture.play({ id: "lifts", from: STAGE_START, body: "arm", pace: { type: "keyed" }, keys: [lifted(0, 40), lifted(0.5, 40), lifted(1, 60)] }),
          AutoMovieMotionContact.hold({ id: "waits", from: STAGE_START, a: worldAt(LIES), b: onPart("cube"), lasts: { type: "instant", id: "feeds/takes" }, stance: UNSTATED }),
          AutoMovieMotionHandling.feed({
            id: "feeds", from: STAGE_START, thing: onPart("cube"), rest: null, into: worldAt(into),
            by: { type: "coordinate", coordinate: { body: "arm", of: "lift" } },
            way: [{ at: 40, place: { x: 0.3, y: 0, z: -0.05 } }, { at: 60, place: { x: 0, y: 0, z: 0 } }],
            takes: { type: "instant", id: "lifts/key1" }, arrives: { type: "instant", id: "lifts/key2" }, lasts,
          }),
        ],
      });
      assertNear(played.second("feeds/home"), 1.5, `home for lasts=${String(lasts)}`);
      readHeldKnots(played, "cube", null, ["feeds/takes", "feeds/home", "close"]);
      assertNear(distanceOf(played.frame("cube", null, 1.5).position, into), 0, `arrived for lasts=${String(lasts)}`);
    }
  });

  test("pour and play cover stated stance and borne supports", (): void => {
    const poured = playActs({
      seconds: 3, bodies: [{ id: "jug", rig: JUG, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0.65 }, rotation: LEVEL } } }, table],
      statements: [AutoMovieMotionHandling.pour({
        id: "pours", from: STAGE_START, lip: onPart("jug", "lip"), mouth: onPart("table", "top"), gap: 0.2,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("jug"), on: worldAt({ x: 0, y: 0, z: 0.65 }) }] },
        upright: { turnX: { type: "held", value: 0 }, turnY: { type: "open" }, turnZ: { type: "open" } },
        tipped: { turnX: { type: "held", value: 60 }, turnY: { type: "open" }, turnZ: { type: "open" } },
        times: { approach: 0.6, tip: 0.5, flow: 0.5, right: 0.4 },
      })],
    });
    assertNear(poured.second("pours/end"), 2.0, "pour end with stated stance");

    const topClear = { type: "offset" as const, from: onPart("cube", "top"), by: { position: { x: 0, y: 0.025, z: 0 }, rotation: LEVEL } };
    const played = playActs({
      seconds: 1.0, gravity: 0, bodies: [arm(0.5), placeReacher({ id: "holder", length: 0.5, at: { x: 0, y: 0, z: 1.3 }, facing: 180 }), table, cube({ x: 0, y: 0.65, z: 0.65 })],
      statements: [AutoMovieMotionHandling.play({
        id: "plays", from: STAGE_START,
        supports: [{ a: onPart("holder", "tip"), b: topClear, hold: OPEN }],
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt(ORIGIN) }] },
        voices: [{ id: "key", end: tip, hold: OPEN, force: null, clear: 0.02, sites: [{ on: onTable(0.1, 0), when: 0.7, lasts: 0.1 }] }],
      })],
    });
    assertNear(played.second("plays/end"), 0.8, "play end with supports and stance");
    assertNear(distanceOf(played.frame("holder", "tip", 0.75).position, played.frame("cube", "top", 0.75).position), 0.025, "support holds instrument during play");
  });
});
