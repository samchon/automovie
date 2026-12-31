import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieRig, IAutoMovieRigLink, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { readHeldKnots } from "../../../internal/test/staging/readHeldKnots";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertCutParity } from "../../../internal/test/staging/assertCutParity";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { answersOf } from "../../../internal/test/staging/answersOf";
import { armBase } from "../../../internal/test/staging/armBase";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeJawedReacher } from "../../../internal/test/staging/placeJawedReacher";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { traceActFailure } from "../../../internal/test/staging/traceActFailure";
import { traceContact } from "../../../internal/test/staging/traceContact";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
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

/** Read the first and worst misses of the guide and its driven load in one forward pass. */
function readRamMiss(played: Required<IPlayedActs>, failed = false, waits = 0.1): string {
  const contact = played.second("rams/contact");
  const home = played.second("rams/home");
  const misses = new Map<string, { second: number; miss: number; tip: IAutoMovieVector3; load: number }>();
  for (let i = 0; i <= 128; ++i) {
    const second = contact + (home - contact) * (i / 128);
    const sample = played.reader.read({ second });
    const tip = played.pose("arm", sample)("tip").position;
    const load = played.pose("cube", sample)("middle").position.z;
    // The load waits behind the mouth, at 0.5 m, until the tip touches its back face, then runs 4 cm ahead.
    const driven = Math.max(0.5 + waits, Math.min(0.84, tip.z + 0.04));
    for (const [axis, miss] of [["x", Math.abs(tip.x)], ["y", Math.abs(tip.y - 0.8)], ["driven", Math.abs(load - driven)]] as const) {
      if (miss <= 0.001) continue;
      const point = { second, miss, tip, load };
      if (!misses.has(axis)) misses.set(axis, point);
      if (miss > (misses.get(axis + " peak")?.miss ?? 0)) misses.set(axis + " peak", point);
    }
  }
  const lines = Array.from(misses, ([name, point]) => name + " " + JSON.stringify(point));
  if (lines.length === 0 && !failed) return "";
  const { motion } = played;
  const knots = (label: string, index: number) => {
    const curve = motion.curves[index];
    if (curve) lines.push(label + " " + JSON.stringify(Array.from(curve.times)));
  };
  for (const { id, rig, coordinates, placements } of motion.bodies) {
    if (id === "arm") rig.coordinates.forEach(({ of }, i) => {
      if (of === "lift" || of === "bend") knots(of, coordinates[i]!);
    });
    if (id === "cube") for (const placement of placements)
      if (placement.type === "free") knots("load", placement.place);
  }
  lines.push("refinement " + JSON.stringify(played.report.rounds.filter(({ work }) => work === "refinement")));
  return lines.join("\n");
}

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
/** Over the top of the cube. The round end of a leaning arm that is there does not press into the cube, which may then come loose. */
const overTop = (clear: number): IAutoMovieFrameReference => ({ type: "offset", from: onPart("cube", "top"), by: { position: { x: 0, y: clear, z: 0 }, rotation: LEVEL } });
const grip = { a: tip, b: onPart("cube", "top"), hold: OPEN };
const brings = (at: IAutoMovieVector3, arrives: number) => ({ end: onPart("cube", "top"), target: worldAt(at), arrives, stance: UNSTATED });
const picks = {
  id: "picks", from: STAGE_START, support: { a: onTable(LIES.x, LIES.z - 0.65), b: onPart("cube", "bottom"), clear: 0.05 },
  grip, arrives: 1, loads: 0.1, closes: null, stance: UNSTATED, carry: brings(CARRIED, 0.9), stays: 0,
};

describe("Things that are taken, used and put down", (): void => {
  test.each([[0.45, 5], [0.6, 5], [0.525, 4.25], [0.525, 6]] as const)(
    "a thing is lifted straight off its place, carried and put down elsewhere, with bars of %d m until %d s",
    (length, until): void => {
      const played = playActs({
        seconds: until, bodies: [arm(length), table, cube(LIES)],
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
      assertActJoins(played, "arm", [null, "tip"], seconds.map(([name]) => name));
      assertActJoins(played, "cube", [null, "top"], seconds.map(([name]) => name));
      const load = played.motion.bodies.findIndex(({ id }) => id === "cube");
      for (const side of ["left", "right"] as const) {
        const landed = played.reader.read({ second: played.second("puts/contact"), side, rates: true }).bodies[load];
        assert.ok(landed?.type === "present" && landed.velocities);
        for (const speed of landed.velocities.slice(0, 3)) assertNear(speed, 0, `landing speed on the ${side}`, 0.001);
      }
      for (const second of [0, 0.6, 1.1]) assertNear(distanceOf(played.frame("cube", null, second).position, LIES), 0, `it lies at ${second}`);
      assertNear(distanceOf(played.frame("cube", "top", 2).position, CARRIED), 0, "it is carried");
      for (const second of [1, 1.5, 2, 2.6, 3.2]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, played.frame("cube", "top", second, "left").position), 0, `grip at ${second}`);
      for (const second of [3, 3.2, 4, until]) assertNear(distanceOf(played.frame("cube", null, second).position, { x: -0.15, y: 0.64, z: 0.65 }), 0, `it rests at ${second}`);
      assertNear(distanceOf(played.frame("arm", "tip", 4).position, { x: 0, y: 0.95, z: 0.5 }), 0, "the holder comes back");
      for (const second of [4, until]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, { x: 0, y: 0.95, z: 0.5 }), 0, `the holder is back at ${second}`);
    },
  );

  test.each([false, true])("a thing passes an opening on the way to its place, bearing %s", (bearing): void => {
    const opening: IAutoMovieVector3 = { x: -0.15, y: 0.9, z: 0.65 };
    const played = playActs({
      seconds: 4.5, bodies: [arm(0.5), table, cube(LIES)],
      statements: [
        AutoMovieMotionHandling.pickUp({ ...picks, holds: { type: "instant", id: "puts/leaves" } }),
        AutoMovieMotionHandling.putDownAperture({
          id: "puts", from: { type: "instant", id: "picks/end" }, grip: null, through: [brings(opening, 0.7)],
          place: { a: onTable(-0.15, 0), b: onPart("cube", "bottom"), clear: 0.05 }, arrives: 0.6, releases: 0.1, opens: null, returns: null, stays: null, stance: bearing ? { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] } : UNSTATED,
        }),
      ],
    });
    if (bearing) assertRootBearing(played, "puts", "arm", 0);
    readHeldKnots(played, "arm", "tip", ["picks/end", "puts/contact", "puts/leaves", "close"]);
    assertNear(played.second("puts/contact"), 3.3, "contact");
    assertNear(played.second("puts/end"), 3.4, "end");
    assertNear(distanceOf(played.frame("cube", "top", 2.7).position, opening), 0, "opening");
    assertNear(distanceOf(played.frame("cube", null, 3.4).position, { x: -0.15, y: 0.64, z: 0.65 }), 0, "place");
  });

  test.each([false, true])("a thing is taken where it stays and then drawn along the way that is left open, bearing %s", (bearing): void => {
    const free: IAutoMovieVector3 = { x: LIES.x, y: 0.88, z: LIES.z };
    const played = playActs({
      seconds: 3.5, bodies: [arm(0.5), table, cube(LIES)],
      statements: [
        AutoMovieMotionContact.rest({ id: "inCarrier", from: STAGE_START, a: onTable(LIES.x, LIES.z - 0.65), b: onPart("cube", "bottom"), lasts: { type: "instant", id: "draws/begin" }, stance: UNSTATED }),
        AutoMovieMotionHandling.takeFromCarrier({ id: "takes", from: STAGE_START, grip, arrives: 1, loads: { ...STAGE_START, offset: 1.2 }, closes: null, holds: null, stance: bearing ? { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] } : UNSTATED }),
        // The carrier leaves the way along its normal open from the begin on, and the thing lies on its ground until it is drawn.
        AutoMovieMotionHandling.drawFromCarrier({
          id: "draws", from: { type: "instant", id: "takes/end" }, free: brings(free, 0.8), carry: brings(CARRIED, 0.7),
          guide: { a: onTable(LIES.x, LIES.z - 0.65), b: { type: "offset", from: onPart("cube", "bottom"), by: { position: ORIGIN, rotation: turnedBy("z", 180) } }, hold: { y: { type: "bounded", least: 0 } } },
        }),
      ],
    });
    if (bearing) assertRootBearing(played, "takes", "arm", 0);
    assertNear(played.second("takes/end"), 1.2, "taken");
    assertNear(played.second("draws/drawn"), 2, "drawn");
    for (const second of [1.4, 1.7, 2]) {
      const { x, z } = played.frame("cube", null, second, "left").position;
      assertNear(AutoMovieGeometryMath.hypot(x - LIES.x, z - LIES.z), 0, `it stays in its guide at ${second}`);
    }
    assertNear(distanceOf(played.frame("cube", "top", 2.7).position, CARRIED), 0, "carried");
    for (const body of ["arm", "cube"]) assertJoined(played, body, [null], ["takes/contact", "takes/end", "draws/drawn", "draws/end"]);
    // The thing stays at rest in its carrier while the holder meets it and takes its weight.
    for (const name of ["takes/contact", "takes/end"]) for (const side of ["left", "right"] as const)
      for (const [body, part] of [["arm", "tip"], ["cube", "top"]] as const)
        assertNear(distanceOf(velocityAt(played, body, part, played.second(name), side), ORIGIN), 0, `${body} speed at ${name} from the ${side}`);
    const drawn = played.second("draws/drawn");
    const [before, after] = (["left", "right"] as const).map((side) => velocityAt(played, "cube", "top", drawn, side));
    assertNear(AutoMovieGeometryMath.hypot(before!.x, before!.z), 0, "it leaves the guide along its way alone");
    assertNear(distanceOf(before!, after!), 0, "the end of the guide gives it no push");
    for (const side of ["left", "right"] as const)
      assertNear(distanceOf(velocityAt(played, "arm", "tip", drawn, side), velocityAt(played, "cube", "top", drawn, side)), 0, `the holder goes along from the ${side}`);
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
          hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" } },
          tracks: {
            x: [{ at: 40, value: 0.3 }, { at: 50, value: 0.15 }, { at: 60, value: 0 }],
            y: [{ at: 40, value: 0 }, { at: 50, value: 0.1 }, { at: 60, value: 0 }],
            z: [{ at: 40, value: -0.05 }, { at: 60, value: 0 }],
          },
          takes: { type: "instant", id: "lifts/key1" }, arrives: { type: "instant", id: "lifts/key3" }, lasts: 0.4,
        }),
      ],
    });
    for (const [name, second] of [["takes", 0.5], ["home", 2.5], ["end", 2.9]] as const) assertNear(played.second(`feeds/${name}`), second, name);
    for (const body of ["arm", "cube"]) assertActJoins(played, body, [null], ["feeds/takes", "feeds/home", "feeds/end"]);
    for (const second of [0, 0.3, 0.5]) assertNear(distanceOf(played.frame("cube", null, second, "left").position, LIES), 0, `it waits at ${second}`);
    assertNear(distanceOf(played.frame("cube", null, 1.5).position, { x: 0, y: 0.74, z: 0.625 }), 0, "it is halfway");
    for (const second of [2.5, 2.9, 3.2]) assertNear(distanceOf(played.frame("cube", null, second).position, into), 0, `it stays at ${second}`);
  });

  test.each([
    { from: 40, to: 50, next: 60, x: 0, lasts: null },
    { from: 60, to: 50, next: 40, x: 0.04, lasts: 0.5 },
  ] as const)("the feed keeps its actual stop as the driver moves from $from through $to to $next", ({ from, to, next, x, lasts }) => {
    // The table gives x = 20 mm halfway, and y = 20 mm everywhere. Neither is the origin.
    const into = { x: 1, y: 1, z: 0 };
    const initial = { x: into.x + x, y: 1.02, z: 0 };
    const key = (when: number, value: number) => ({ when, values: [{ of: "lift", value }] as const });
    const played = playActs({
      seconds: 2, gravity: 0,
      bodies: [placeReacher({ id: "arm", length: 0.45, at: ORIGIN, values: { lift: from } }), cube(initial)],
      statements: [
        AutoMovieMotionPosture.play({
          id: "driver", from: STAGE_START, body: "arm", pace: { type: "keyed" },
          keys: [key(0, from), key(0.5, from), key(0.5, to), key(0.5, to), key(0.5, next)],
        }),
        AutoMovieMotionHandling.feed({
          id: "feed", from: STAGE_START, rest: worldAt(initial), into: worldAt(into), thing: onPart("cube"),
          by: { type: "coordinate", coordinate: { body: "arm", of: "lift" } },
          hold: { x: { type: "open" }, y: { type: "held", value: 0.02 } },
          tracks: { x: [{ at: 40, value: 0 }, { at: 60, value: 0.04 }] },
          takes: 0.5, arrives: 0.5, lasts,
        }),
      ],
    }, (read) => JSON.stringify(traceContact(read, [0.5, 1, 1.25, 1.5, 2], { arm: [], cube: [] })));
    assertNear(played.second("feed/home"), 1, "stop");
    if (lasts !== null) assertNear(played.second("feed/end"), 1.5, "release");
    for (const second of [1, 1.25, 1.5, 2]) for (const side of ["left", "right"] as const) {
      const actual = played.frame("cube", null, second, side).position;
      assertNear(distanceOf(actual, { x: 1.02, y: 1.02, z: 0 }), 0, () => JSON.stringify({
        second, side, from, next, actual, lift: played.value("arm", "lift", second, undefined, side),
      }));
    }
    assertNear(played.value("arm", "lift", 2), next, "the driver goes on", 0.5);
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
    const early = "brings/way/brings0/arrival";
    assertNear(played.second(early), 0.7, "first arrival");
    for (const side of ["left", "right"] as const)
      assertNear(distanceOf(played.frame("arm", "tip", played.second(early), side).position, marks[0]), 0, `early arrival from the ${side}`);
    assertActJoins(played, "arm", ["tip"], [early, "brings/brought", "brings/end"]);
    assertNear(played.second("brings/brought"), 1, "brought");
    assertNear(played.second("brings/end"), 1.5, "end");
    for (const second of [1, 1.25, 1.5]) {
      assertNear(distanceOf(played.frame("arm", "tip", second).position, marks[0]), 0, `first at ${second}`);
      assertNear(distanceOf(played.frame("other", "tip", second).position, marks[1]), 0, `second at ${second}`);
    }
    assertActJoins(played, "other", ["tip"], ["brings/brought", "brings/end"]);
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
        pushes: { guide: { a: worldAt(mouth), b: onPart("cube", "middle"), hold: {} }, along: "z", waits: 0.1, stays: 0.34, rows: [{ tool: 0.06, thing: 0.1 }, { tool: 0.3, thing: 0.34 }], holds: null },
      })],
    }, (one) => readRamMiss(one, true));
    assertNear(distanceOf(played.frame("arm", "tip", played.second("rams/contact")).position, mouth), 0, "at the mouth");
    assert.equal(readRamMiss(played), "");
    readHeldKnots(played, "arm", "tip", ["rams/contact", "rams/home", "rams/leaves", "rams/end", "close"]);
    readHeldKnots(played, "cube", "middle", ["rams/home", "rams/leaves", "rams/end", "close"]);
    for (const body of ["arm", "cube"]) assertActJoins(played, body, [null], ["rams/contact", "rams/home", "rams/leaves", "rams/end"]);
    for (const [name, second] of [["contact", 0.8], ["home", 1.4], ["leaves", 1.6], ["end", 2.1]] as const) assertNear(played.second(`rams/${name}`), second, name);
    for (const second of [0.8, 1.1, 1.4, 1.6, 1.9, 2.1]) {
      const { x, y } = played.frame("arm", "tip", second, "left").position;
      assertNear(AutoMovieGeometryMath.hypot(x - mouth.x, y - mouth.y), 0, `it stays in the passage at ${second}`);
    }
    for (const second of [1.4, 1.6]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, along(0.8)), 0, `it is home at ${second}`);
    assertNear(played.frame("cube", null, 0.7).position.z, 0.6, "it lies in the passage until it is met");
    for (const second of [1.6, 2.1, 3.5]) assertNear(played.frame("cube", null, second).position.z, 0.84, `it stays where it was driven at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 2.1).position, mouth), 0, "it is out");
  });

  test.each([false, true])("a lip is over the mouth upright, tipped and upright again, bearing %s", (bearing): void => {
    const played = playActs({
      seconds: 3.5, bodies: [{ id: "jug", rig: JUG, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0.65 }, rotation: LEVEL } } }, table],
      statements: [AutoMovieMotionHandling.pour({
        id: "pours", from: STAGE_START, lip: onPart("jug", "lip"), mouth: onPart("table", "top"), gap: 0.2, stance: bearing ? { ...UNSTATED, bearings: [{ type: "stays", end: onPart("jug"), on: worldAt({ x: 0, y: 0, z: 0.65 }) }] } : UNSTATED,
        upright: { turnX: { type: "held", value: 0 }, turnY: { type: "open" }, turnZ: { type: "open" } },
        tipped: { turnX: { type: "held", value: 70 }, turnY: { type: "open" }, turnZ: { type: "open" } },
        times: { approach: 1, tip: 0.6, flow: 0.8, right: 0.5 },
      })],
    });
    if (bearing) assertRootBearing(played, "pours", "jug", 0, 0.65);
    const seconds: readonly (readonly [string, number])[] = [["pours/over", 1], ["pours/tipped", 1.6], ["pours/rights", 2.4], ["pours/end", 2.9]];
    for (const [name, second] of seconds) assertNear(played.second(name), second, name);
    assertActJoins(played, "jug", [null, "lip"], seconds.map(([name]) => name));
    for (const [second, turn] of [[1, 0], [1.6, 70], [2, 70], [2.4, 70], [2.9, 0]] as const) {
      const { position, rotation } = played.frame("jug", "lip", second);
      assertNear(distanceOf(position, { x: 0, y: 0.8, z: 0.65 }), 0, `place at ${second}`);
      assertNear((2 * AutoMovieGeometryMath.atan2(rotation.x, rotation.w) * 180) / Math.PI, turn, `turn at ${second}`, 0.6);
    }
  });

  test("the first listed voice sets the stance even when the other plays earlier", () => {
    const early = { id: "early", end: tip, hold: OPEN, force: null, clear: 0.02, sites: [{ on: onTable(0.1, 0), when: 0.3, lasts: 0.9 }] } as const;
    const late = { id: "late", end: onPart("other", "tip"), hold: OPEN, force: null, clear: 0.02, sites: [{ on: onTable(-0.2, 0), when: 0.7, lasts: 0.1 }] } as const;
    for (const voices of [[early, late], [late, early]] as const) {
      const plays = AutoMovieMotionHandling.play({
        id: "plays", from: STAGE_START, voices, supports: [],
        stance: { ...UNSTATED, root: { frame: onPart("arm"), in: worldAt(ORIGIN), place: ORIGIN, spread: { distance: 0.001, angle: 0.5 } } },
      });
      const root = findStatement(plays, "way/root", "goal");
      assert.deepEqual(root.when, { type: "moment", at: { type: "instant", id: "@Handling/" + voices[0].id + "/contact0" } });
      assert.deepEqual(findStatement(plays, "end", "instant").bounds, voices.map(({ id }) => ({
        after: { type: "instant", id: "@Handling/way/" + id + "/end" }, least: 0,
      })));
      assert.equal(findStatement(plays, "way", "group").statements.some(({ id }) => id === "supports"), false);
    }
  });

  test.each([false, true])("two ends play their own places, and the act ends with the last one, bearing %s", (bearing): void => {
    const key = (x: number, when: number) => ({ on: onTable(x, 0), when, lasts: 0.1 });
    const played = playActs({
      seconds: 3, bodies: [arm(0.5), placeReacher({ id: "other", length: 0.5, at: { x: 0, y: 0, z: 1.3 }, facing: 180 }), table],
      statements: [AutoMovieMotionHandling.play({
        id: "plays", from: STAGE_START, supports: [], stance: bearing ? { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] } : UNSTATED,
        voices: [
          { id: "low", end: tip, hold: OPEN, force: null, clear: 0.02, sites: [key(0.1, 1), key(0.2, 0.4)] },
          { id: "high", end: onPart("other", "tip"), hold: OPEN, force: null, clear: 0.02, sites: [key(-0.2, 1.2)] },
        ],
      })],
    });
    if (bearing) assertRootBearing(played, "plays", "arm", 0);
    assertNear(played.second("plays/way/low/contact1"), 1.5, "second key");
    assertNear(played.second("plays/way/high/contact0"), 1.2, "other end");
    assertNear(played.second("plays/end"), 1.6, "end");
    assertNear(distanceOf(played.frame("arm", "tip", 1.55).position, { x: 0.2, y: 0.6, z: 0.65 }), 0, "place of the second key");
    assertNear(distanceOf(played.frame("other", "tip", 1.25).position, { x: -0.2, y: 0.6, z: 0.65 }), 0, "place of the other end");
    assertActJoins(played, "arm", [null, "tip"], ["contact0", "leave0", "contact1", "leave1"].map((name) => `plays/way/low/${name}`));
    assertActJoins(played, "other", [null, "tip"], ["plays/way/high/contact0", "plays/way/high/leave0", "plays/end"]);
  });

  const anchored = { ...UNSTATED, bearings: [{ type: "stays" as const, end: onPart("arm"), on: worldAt(ORIGIN) }] };
  test.each([false, true])("a jaw of the holder closes on a thing that nothing bears and stays on it while it is carried and kept, bearing %s", (bearing): void => {
    const jaw = { body: "arm", of: "jaw" };
    const played = playActs({
      seconds: 3, gravity: 0, bodies: [
        // It begins above the thing and on the side of its jaw, so the open jaw does not cross the thing on the way.
        placeJawedReacher({ id: "arm", length: 0.5, at: ORIGIN, values: { turn: 30, lift: 50, bend: -60 } }), cube(LIES),
      ],
      statements: [AutoMovieMotionHandling.pickUp({
        id: "picks", from: STAGE_START, support: null, grip, arrives: 0.8, loads: 0.1, stance: bearing ? anchored : UNSTATED, carry: brings(CARRIED, 0.7), stays: 0.4, holds: null,
        closes: {
          on: { bodies: ["cube"] }, depth: 0, opens: [{ coordinate: jaw, value: 0.1 }], parts: null,
          members: [{ solid: { body: "arm", part: "jaw" }, by: [jaw], later: 0, spread: 0.001 }],
        },
      })],
    });
    assert.equal(played.report.statements.some(({ statement }) => statement.path.join("/") === "picks/bearing0"), bearing);
    const moments = ["picks/lifts", "picks/end", "picks/way/carries/end", "close"];
    readHeldKnots(played, "arm", "tip", moments);
    readHeldKnots(played, "cube", "top", moments);
    assertNear(played.second("picks/end"), 1.6, "it ends where the thing arrives");
    for (const second of [1.6, 1.8, 2]) {
      assertNear(distanceOf(played.frame("arm", null, second).position, ORIGIN), 0, `the arm stands at ${second}`);
      assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, played.frame("cube", "top", second, "left").position), 0, `carried at ${second}`);
      assertNear(distanceOf(played.frame("cube", "top", second, "left").position, CARRIED), 0, `kept place at ${second}`);
      // Half the cube is 0.04 m, and 0.057 m across its corners.
      const value: number = played.value("arm", "jaw", second);
      assert.ok(value >= 0.039 && value <= 0.058, `the jaw stands ${value} m from the middle at ${second}`);
    }
  });

  test.each([false, true])("a thing that is not carried is taken when its holder bears it, bearing %s", (bearing): void => {
    const played = playActs({
      seconds: 2, gravity: 0, bodies: [arm(0.5), cube(LIES)],
      statements: [AutoMovieMotionHandling.pickUp({ id: "grabs", from: STAGE_START, support: null, grip, arrives: 0.8, loads: 0.1, closes: null, stance: bearing ? anchored : UNSTATED, carry: null, stays: 0, holds: null })],
    });
    assert.equal(played.report.statements.some(({ statement }) => statement.path.join("/") === "grabs/bearing0"), bearing);
    assertNear(played.second("grabs/end"), 0.9, "end");
    assertNear(distanceOf(played.frame("arm", "tip", 0.9).position, played.frame("cube", "top", 0.9).position), 0, "taken");
  });

  test("a thing whose stay is not stated is kept where it is carried for as long as it is held", (): void => {
    const played = playActs({
      seconds: 2.6, gravity: 0, bodies: [arm(0.5), cube(LIES)],
      statements: [AutoMovieMotionHandling.pickUp({
        id: "grabs", from: STAGE_START, support: null, grip: { a: tip, b: overTop(0.02), hold: OPEN }, arrives: 0.8, loads: 0.1, closes: null, stance: UNSTATED,
        carry: brings(CARRIED, 0.7), stays: null, holds: 1.2,
      })],
    });
    for (const [name, second] of [["lifts", 0.9], ["end", 1.6], ["way/takes/end", 2.1], ["way/carries/end", 2.1]] as const) assertNear(played.second(`grabs/${name}`), second, name);
    for (const second of [1.6, 1.85, 2.1]) {
      assertNear(distanceOf(played.frame("cube", "top", second, "left").position, CARRIED), 0, `kept at ${second}`);
      assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, played.frame("cube", "top", second, "left").position), 0.02, `held at ${second}`);
    }
    // It rests as the grip lets go, so without weight it stays there.
    assertNear(distanceOf(played.frame("cube", "top", 2.5).position, CARRIED), 0, "let go at rest");
    for (const body of ["arm", "cube"]) assertJoined(played, body, [null], ["contact", "lifts", "end", "way/takes/end"].map((name) => `grabs/${name}`));
  });

  test("a thing whose holder lets go on the way keeps the speed that it has", (): void => {
    const bears: number = AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(LIES.x, LIES.z));
    const played = playActs({
      seconds: 2.2, gravity: 0, bodies: [arm(0.5), cube(LIES)],
      statements: [
        AutoMovieMotionHandling.pickUp({ id: "grabs", from: STAGE_START, support: null, grip: { a: tip, b: overTop(0.025), hold: OPEN }, arrives: 0.8, loads: 0.1, closes: null, stance: UNSTATED, carry: null, stays: 0, holds: 0.5 }),
        // The arm points at the thing as it takes it, and then turns by 40 degrees in 1 s.
        { type: "keys", id: "swings", body: "arm", pace: { type: "eased" }, keys: [0, 1].map((later) => ({ at: { type: "instant", id: "grabs/end", offset: later }, values: [{ of: "turn", value: bears - 40 * later }] })) },
      ],
    });
    const lets = played.second("grabs/way/takes/end");
    assertNear(lets, 1.4, "it is let go halfway");
    const [held, free] = (["left", "right"] as const).map((side) => velocityAt(played, "cube", "middle", lets, side));
    const course = [0.8, 0.9, 1, 1.2, 1.3, 1.4, 1.5, 1.9].map((second) => [second, played.value("arm", "turn", second, undefined, "left"), played.frame("arm", "tip", second, "left").position, played.frame("cube", "middle", second, "left").position]);
    assert.ok(distanceOf(held!, ORIGIN) > 0.2, `it moves at ${distanceOf(held!, ORIGIN)} m/s: ${JSON.stringify([course, answersOf(played, "swings")])}`);
    assertNear(distanceOf(held!, free!), 0, "letting go gives it no push");
    assertNear(distanceOf(velocityAt(played, "arm", "tip", lets, "left"), velocityAt(played, "cube", "top", lets, "left")), 0, "the holder has its speed until then");
    const from = played.frame("cube", "middle", lets).position;
    for (const later of [0.2, 0.6]) assertNear(distanceOf(played.frame("cube", "middle", lets + later).position, {
      x: from.x + free!.x * later, y: from.y + free!.y * later, z: from.z + free!.z * later,
    }), 0, `it goes on straight for ${later} s`);
  });

  test("a holder that the act states leads a thing through an opening, and a member opens as it comes to its place", (): void => {
    // The far bar leans 10 degrees up from the end of the near one, which leans 70 degrees.
    const start: IAutoMovieVector3 = { x: 0, y: 1.156671, z: 0.663414 };
    const opening: IAutoMovieVector3 = { x: -0.15, y: 0.9, z: 0.65 };
    const placed: IAutoMovieVector3 = { x: -0.15, y: 0.64, z: 0.65 };
    const member = placeReacher({ id: "member", length: 0.3, at: { x: 3, y: 0, z: 0 }, values: { bend: -45 } });
    const played = playActs({
      seconds: 2.5, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN, values: { lift: 70, bend: -60 } }), table, cube({ ...start, y: start.y - 0.06 }), member],
      statements: [AutoMovieMotionHandling.putDownAperture({
        id: "puts", from: STAGE_START, grip: { a: tip, b: overTop(0.02), hold: OPEN }, through: [brings(opening, 0.8)],
        place: { a: onTable(-0.15, 0), b: onPart("cube", "bottom"), clear: 0.05 }, arrives: 0.6, releases: 0.2,
        opens: { bends: [{ coordinate: { body: "member", of: "bend" }, value: -30 }], arrives: 0.2 }, stays: 0.5, stance: UNSTATED, returns: null,
      })],
    });
    for (const [name, second] of [["way/passes/arrival0", 0.8], ["contact", 1.4], ["way/opens/arrival", 1.6], ["leaves", 1.6], ["end", 1.6], ["way/places/end", 2.1]] as const)
      assertNear(played.second(`puts/${name}`), second, name);
    assertNear(distanceOf(played.frame("cube", "top", 0.8).position, opening), 0, "in the opening");
    for (const second of [0.4, 0.8, 1.2, 1.6]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, played.frame("cube", "top", second, "left").position), 0.02, `held at ${second}`);
    for (const second of [1.4, 1.6, 2.1]) assertNear(distanceOf(played.frame("cube", null, second, "left").position, placed), 0, `it lies there at ${second}`);
    assertNear(played.value("member", "bend", 1.4), -45, "closed until it lies there", 0.6);
    assertNear(played.value("member", "bend", 1.6), -30, "open", 0.6);
    for (const body of ["arm", "cube", "member"]) assertActJoins(played, body, [null], ["way/passes/arrival0", "contact", "leaves", "way/places/end"].map((name) => `puts/${name}`));
    const memberIndex = played.motion.bodies.findIndex(({ id }) => id === "member");
    const bend = played.motion.bodies[memberIndex]!.rig.coordinates.findIndex(({ of }) => of === "bend");
    const midway = played.reader.read({ second: 1.5, rates: true }).bodies[memberIndex];
    assert.ok(midway?.type === "present" && midway.rates && midway.rates[bend]! > 0, "the member opens during the transfer");
  });

  test("a thing is taken while a member closes on what it lies on, is drawn free of it and is let go there", (): void => {
    const free: IAutoMovieVector3 = { x: LIES.x, y: 0.88, z: LIES.z };
    const away: IAutoMovieVector3 = { x: LIES.x, y: 1.05, z: 0.45 };
    const finger = placeReacher({ id: "finger", length: 0.4, at: { x: 0.75, y: 0, z: 0.78 }, facing: -90, values: { lift: 40, bend: -50 } });
    const played = playActs({
      seconds: 2.3, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.55, at: { x: 0, y: 0.4, z: 0 } }), table, cube(LIES), finger],
      statements: [
        AutoMovieMotionContact.rest({ id: "inCarrier", from: STAGE_START, a: onTable(LIES.x, LIES.z - 0.65), b: onPart("cube", "bottom"), lasts: { type: "instant", id: "draws/begin" }, stance: UNSTATED }),
        AutoMovieMotionHandling.takeFromCarrier({
          id: "takes", from: STAGE_START, grip: { a: tip, b: overTop(0.02), hold: OPEN }, arrives: { ...STAGE_START, offset: 0.8 }, loads: 0.2, holds: 0.7, stance: UNSTATED,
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
    // The member closes from -50 degrees toward the table.
    assert.ok(played.value("finger", "bend", 1.0) < -55, `the member has closed (bend=${played.value("finger", "bend", 1.0)})`);
    // The hold lasts 0.7 s from 1 s on.
    assertNear(distanceOf(played.frame("arm", "tip", 1.65).position, played.frame("cube", "top", 1.65).position), 0.02, "held while it is drawn");
    assert.ok(distanceOf(played.frame("arm", "tip", 2.1).position, played.frame("cube", "top", 2.1).position) > 0.12, "let go afterwards");
  });

  test.each([false, true])("a member opens when a thing comes to its place, and the thing stays there, bearing %s", (bearing): void => {
    const member = placeReacher({ id: "member", length: 0.3, at: { x: 3, y: 0, z: 0 }, values: { bend: -45 } });
    const opens = { bends: [{ coordinate: { body: "member", of: "bend" }, value: -30 }] as const, arrives: 0.2 };

    const { played: put, errors } = drawActs({
      seconds: 4.5, gravity: 0, bodies: [arm(0.5), table, cube(LIES), member],
      statements: [
        AutoMovieMotionHandling.pickUp({ ...picks, grip: { a: tip, b: overTop(0.02), hold: OPEN }, holds: { type: "instant", id: "puts/leaves" } }),
        AutoMovieMotionHandling.putDown({
          id: "puts", from: { type: "instant", id: "picks/end" }, grip: null,
          place: { a: onTable(-0.15, 0), b: onPart("cube", "bottom"), clear: 0.05 },
          arrives: 0.8, releases: 0.2, opens, stays: 0.5, stance: bearing ? { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] } : UNSTATED, returns: null,
        }),
      ],
    });
    if (bearing) assertRootBearing(put, "puts", "arm", 0);
    readHeldKnots(put, "arm", "tip", ["puts/contact", "puts/leaves", "puts/way/places/end", "close"]);
    readHeldKnots(put, "cube", "top", ["puts/contact", "puts/leaves", "puts/way/places/end", "close"]);
    assert.deepEqual(errors, [], errors.length ? traceActFailure(put) : undefined);
    assertNear(put.second("puts/contact"), 2.8, "placed");
    assertNear(put.second("puts/way/opens/begin"), 2.8, "opens on contact");
    assertNear(put.second("puts/way/opens/arrival"), 3, "fully open");
    assertNear(put.second("puts/leaves"), 3, "released");
    assertNear(put.value("member", "bend", 0), -45, "the member starts closed");
    assertNear(put.value("member", "bend", put.second("puts/contact") + 0.2), -30, "the member is open", 0.6);
    assertNear(distanceOf(put.frame("cube", null, 3.2).position, { x: -0.15, y: 0.64, z: 0.65 }), 0, "it stays where it was put");
  });

  test("a thing passes two openings on the way to its place, and the hand goes back", (): void => {
    const mid1: IAutoMovieVector3 = { x: -0.05, y: 0.92, z: 0.6 };
    const mid2: IAutoMovieVector3 = { x: -0.15, y: 0.88, z: 0.65 };
    const back: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.45 };
    const aperture = playActs({
      seconds: 5, bodies: [arm(0.5), table, cube(LIES)],
      statements: [
        AutoMovieMotionHandling.pickUp({ ...picks, holds: { type: "instant", id: "puts/leaves" } }),
        AutoMovieMotionHandling.putDownAperture({
          id: "puts", from: { type: "instant", id: "picks/end" }, grip: null,
          through: [brings(mid1, 0.5), brings(mid2, 0.5)],
          place: { a: onTable(-0.15, 0), b: onPart("cube", "bottom"), clear: 0.05 },
          arrives: 0.5, releases: 0.2, opens: null, stays: null, stance: UNSTATED,
          returns: { end: tip, target: worldAt(back), arrives: 0.5, stance: UNSTATED },
        }),
      ],
    });
    assertNear(distanceOf(aperture.frame("cube", "top", 2.5).position, mid1), 0, "in the first opening");
    assertNear(distanceOf(aperture.frame("cube", "top", 3.0).position, mid2), 0, "in the second opening");
    // The hand can leave the cube briefly just before a corner, although the cube goes through both openings.
    for (const second of [2.5, 2.9882938868229885, 3])
      for (const side of ["left", "right"] as const)
        assertNear(distanceOf(aperture.frame("arm", "tip", second, side).position, aperture.frame("cube", "top", second, side).position), 0, `held at ${second} on the ${side}`);
    assertNear(distanceOf(aperture.frame("arm", "tip", aperture.second("puts/end")).position, back), 0, "the hand is back");
  });

  test.each([false, true])("a tool goes home in a passage in which nothing lies, weighted stance %s", (weighted): void => {
    const base = weighted ? armBase("rams", "arm") : null;
    const tool = placeReacher({ id: "arm", length: 0.6, at: ORIGIN, values: { lift: 95, bend: -140 } });
    const mouth: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.5 };
    const along = (z: number): IAutoMovieVector3 => ({ ...mouth, z });
    const open = { z: { type: "open" }, ...OPEN } as const;
    const played = playActs({
      seconds: 2.5, bodies: base ? [base.mount(tool), base.floor] : [tool],
      statements: [AutoMovieMotionHandling.ram({
        id: "rams", from: STAGE_START, guide: { a: worldAt(mouth), b: tip, hold: open }, arrives: 0.6,
        stance: base ? { ...UNSTATED, balanced: base.balanced, bearings: [base.bearing] } : UNSTATED,
        home: { end: tip, target: worldAt(along(0.8)), arrives: 0.5, stance: UNSTATED }, dwell: 0.2,
        out: { end: tip, target: worldAt(mouth), arrives: 0.4, stance: UNSTATED }, pushes: null,
      })],
    });
    if (base) {
      assertRootBearing(played, "rams", "arm", 0);
      base.check(played);
    }
    assertNear(distanceOf(played.frame("arm", "tip", 0.6).position, mouth), 0, "at the mouth");
    assertNear(distanceOf(played.frame("arm", "tip", 1.1, "left").position, along(0.8)), 0, "home");
  });

  test.each([0.1, 0.2])("a thing that waits %d m deep is driven home and held there until the tool is out", (waits): void => {
    const mouth: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.5 };
    const along = (z: number): IAutoMovieVector3 => ({ ...mouth, z });
    const open = { z: { type: "open" }, ...OPEN } as const;
    const played = playActs({
      seconds: 3,
      bodies: [placeReacher({ id: "arm", length: 0.6, at: ORIGIN, values: { lift: 95, bend: -140 } }), wad(along(0.5 + waits))],
      statements: [AutoMovieMotionHandling.ram({
        id: "rams", from: STAGE_START, guide: { a: worldAt(mouth), b: tip, hold: open }, arrives: 0.6, stance: UNSTATED,
        home: { end: tip, target: worldAt(along(0.8)), arrives: 0.5, stance: UNSTATED }, dwell: 0.2,
        out: { end: tip, target: worldAt(mouth), arrives: 0.4, stance: UNSTATED },
        pushes: { guide: { a: worldAt(mouth), b: onPart("cube", "middle"), hold: {} }, along: "z", waits, stays: 0.34, rows: [{ tool: waits - 0.04, thing: waits }, { tool: 0.3, thing: 0.34 }], holds: { type: "instant", id: "rams/end" } },
      })],
    }, (one) => readRamMiss(one, true, waits));
    assertNear(distanceOf(played.frame("arm", "tip", played.second("rams/contact")).position, mouth), 0, "at the mouth");
    assert.equal(readRamMiss(played, false, waits), "");
    for (const second of [1.5, 1.7]) assertNear(played.frame("cube", null, second).position.z, 0.84, `it stays at ${second}`);
  });

  test.each([
    { when: "before the tool is home leaves no deposit", cut: 0.9, kept: [] },
    { when: "on the way out leaves the thing where it was driven", cut: 1.5, kept: ["rams/stays/way/holds"] },
  ])("a drive that is called off $when", ({ cut, kept }: { readonly when: string; readonly cut: number; readonly kept: readonly string[] }): void => {
    const mouth: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.5 };
    const along = (z: number): IAutoMovieVector3 => ({ ...mouth, z });
    const open = { z: { type: "open" }, ...OPEN } as const;
    const bodies = [placeReacher({ id: "arm", length: 0.6, at: ORIGIN, values: { lift: 95, bend: -140 } }), wad(along(0.6))];
    // The bar tilts as it advances. Guide the centre of its round cap one radius behind the face it pushes.
    const centre = shifted(tip, { y: -0.02 });
    const entry = worldAt(along(0.48));
    const rams = (stop: { readonly until?: { readonly type: "instant"; readonly id: string } }) => AutoMovieMotionHandling.ram({
      ...stop, id: "rams", from: STAGE_START, guide: { a: entry, b: centre, hold: open }, arrives: 0.6, stance: UNSTATED,
      home: { end: centre, target: worldAt(along(0.78)), arrives: 0.5, stance: UNSTATED }, dwell: 0.2,
      out: { end: centre, target: entry, arrives: 0.4, stance: UNSTATED },
      pushes: { guide: { a: worldAt(mouth), b: onPart("cube", "middle"), hold: {} }, along: "z", waits: 0.1, stays: 0.34, rows: [{ tool: 0.06, thing: 0.1 }, { tool: 0.3, thing: 0.34 }], holds: null },
    });
    // Only the way of the act is called off. The deposit waits for the tool to come home.
    const stop = { until: { type: "instant", id: "cut" } } as const;
    const { statements, ...lead } = rams({});
    assert.deepEqual(rams(stop), { ...lead, statements: statements.map((one) => one.type === "group" && one.id === "way" ? { ...one, ...stop } : one) });

    const whole = playActs({ seconds: 2.5, bodies, statements: [rams({})] });
    const interrupted = assertCutParity.replayCut(() => playActs({
      seconds: 2.5, bodies, statements: [rams(stop), { type: "instant", id: "cut", at: { type: "second", second: cut } }],
    }));
    for (const [name, second] of [["contact", 0.6], ["home", 1.1], ["leaves", 1.3], ["end", 1.7]] as const)
      for (const play of [whole, interrupted]) assertNear(play.second(`rams/${name}`), second, name);
    const relations = (play: Required<IPlayedActs>, second: number, side: "left" | "right") =>
      Array.from(play.reader.read({ second, side }).relations, (index) => play.motion.relations[index]!.statement.path.join("/")).sort();
    assert.deepEqual(relations(interrupted, cut, "left"), relations(whole, cut, "left"), "contacts into the cut");
    assert.deepEqual(relations(interrupted, cut, "right"), kept, "contacts out of the cut");
    // Nothing else begins behind the cut, and only a deposit that was made lasts beyond it.
    for (const { interval, statement } of interrupted.motion.relations) {
      const path = statement.path.join("/");
      assert.ok(interval.start < cut, `${path} begins at ${interval.start}`);
      assertNear(Math.max(interval.end, cut), kept.includes(path) ? 2.5 : cut, `${path} ends`, 1e-6);
    }
    assert.ok(whole.motion.relations.some(({ statement }) => statement.path.join("/") === "rams/stays/way/holds"), "an uninterrupted drive leaves the thing");
    // The cut gives no push to the tool or to the thing.
    for (const [body, part] of [["arm", "tip"], ["cube", "middle"]] as const) {
      assertActJoins(interrupted, body, [null, part], ["cut"]);
      for (const side of ["left", "right"] as const)
        assertNear(distanceOf(interrupted.frame(body, part, cut, side).position, whole.frame(body, part, cut).position), 0, `${body} at the cut from the ${side}`);
    }
    if (kept.length === 0) return;
    assertCutParity.movingAct(whole, interrupted, "rams", "arm", "tip", "end");
    for (const second of [cut, 2, 2.5]) assertNear(distanceOf(interrupted.frame("cube", "middle", second).position, along(0.84)), 0, `it stays at ${second}`);
  });

  test("a feed ties each direction that follows its member by its own rows, and states no stay of no length", (): void => {
    const by = { type: "coordinate", coordinate: { body: "arm", of: "lift" } } as const;
    const feeds = (lasts: number | null) => AutoMovieMotionHandling.feed({
      id: "feeds", from: STAGE_START, thing: onPart("cube"), rest: null, into: worldAt(LIES), by,
      hold: { x: { type: "open" }, z: { type: "open" } },
      tracks: { x: [{ at: 40, value: 0.3 }, { at: 50, value: 0.1 }, { at: 60, value: 0 }], z: [{ at: 40, value: -0.05 }, { at: 60, value: 0 }] },
      takes: 0.5, arrives: 0.5, lasts,
    });
    const { bindings } = findStatement(feeds(null), "way/driven/way", "group");
    const joint = (name: string) => ({ thing: ["driven"], joint: name });
    assert.deepEqual(bindings?.couplings, [
      { type: "table", leader: joint("by"), follower: joint("x"), rows: [{ leader: 40, follower: 0.3 }, { leader: 50, follower: 0.1 }, { leader: 60, follower: 0 }] },
      { type: "table", leader: joint("by"), follower: joint("z"), rows: [{ leader: 40, follower: -0.05 }, { leader: 60, follower: 0 }] },
    ]);
    assert.deepEqual(bindings?.members, [
      { joint: joint("by"), as: by },
      ...["x", "z"].map((direction) => ({ joint: joint(direction), as: { type: "direction", relation: "@Handling/rides/way/holds", direction } })),
    ]);
    for (const [lasts, ids] of [[null, ["rides", "driven", "stays"]], [0.4, ["rides", "driven", "stays"]], [0, ["rides", "driven"]]] as const)
      assert.deepEqual(findStatement(feeds(lasts), "way", "group").statements.map(({ id }) => id), ids, `lasts ${lasts}`);
  });

  test.each([
    { ends: "stays there to the end", lasts: null }, { ends: "is let go there at once", lasts: 0 },
  ] as const)("a thing that waits freely goes by the member that takes it and $ends", ({ lasts }): void => {
    const into: IAutoMovieVector3 = { x: -0.15, y: 0.64, z: 0.65 };
    const lifted = (when: number, value: number) => ({ when, values: [{ of: "lift", value }] as const });
    const played = playActs({
      seconds: 2.5, bodies: [placeReacher({ id: "arm", length: 0.45, at: ORIGIN, facing: 180 }), table, cube(LIES)],
      statements: [
        AutoMovieMotionPosture.play({ id: "lifts", from: STAGE_START, body: "arm", pace: { type: "keyed" }, keys: [lifted(0, 40), lifted(0.5, 40), lifted(1, 60)] }),
        AutoMovieMotionContact.hold({ id: "waits", from: STAGE_START, a: worldAt(LIES), b: onPart("cube"), lasts: { type: "instant", id: "feeds/takes" }, stance: UNSTATED }),
        AutoMovieMotionHandling.feed({
          id: "feeds", from: STAGE_START, thing: onPart("cube"), rest: null, into: worldAt(into),
          by: { type: "coordinate", coordinate: { body: "arm", of: "lift" } },
          hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" } },
          tracks: { x: [{ at: 40, value: 0.3 }, { at: 60, value: 0 }], y: [{ at: 40, value: 0 }, { at: 60, value: 0 }], z: [{ at: 40, value: -0.05 }, { at: 60, value: 0 }] },
          takes: { type: "instant", id: "lifts/key1" }, arrives: { type: "instant", id: "lifts/key2" }, lasts,
        }),
      ],
    }, (read) => JSON.stringify(traceContact(read, [0.5, 1.5, 2, 2.5], { arm: [], cube: [] })));
    assertNear(played.second("feeds/home"), 1.5, "home");
    readHeldKnots(played, "cube", null, ["feeds/takes", "feeds/home", "close"]);
    assertNear(distanceOf(played.frame("cube", null, 1.5).position, into), 0, "its place");
  });

  test.each([5, 20])("a second hand bears a thing while the first one plays beside it with %d N", (force): void => {
    const plays = AutoMovieMotionHandling.play({
      id: "plays", from: STAGE_START,
      supports: [{ a: onPart("holder", "tip"), b: overTop(0.025), hold: OPEN }],
      stance: UNSTATED,
      voices: [{ id: "key", end: tip, hold: OPEN, force, clear: 0.02, sites: [{ on: onTable(0.1, 0), when: 0.7, lasts: 0.1 }, { on: onTable(0.2, 0), when: 0.3, lasts: 0.1 }] }],
    });
    for (const touch of [0, 1]) assert.deepEqual(findStatement(plays, `way/key/way/touch${touch}`, "relation").load, { type: "force", normal: force });
    const played = playActs({
      seconds: 1.4, gravity: 0, bodies: [arm(0.5), placeReacher({ id: "holder", length: 0.5, at: { x: 0, y: 0, z: 1.3 }, facing: 180 }), table, cube({ x: 0, y: 0.65, z: 0.65 })],
      statements: [plays],
    });
    assertNear(distanceOf(played.frame("holder", "tip", 0.75).position, played.frame("cube", "top", 0.75).position), 0.025, "borne");
    assertNear(distanceOf(played.frame("arm", "tip", 0.75).position, { x: 0.1, y: 0.6, z: 0.65 }), 0, "played");
    assertNear(distanceOf(played.frame("arm", "tip", 1.15).position, { x: 0.2, y: 0.6, z: 0.65 }), 0, "played again");
    const notes = ["contact0", "leave0", "contact1", "leave1"].map((name) => `plays/way/key/${name}`);
    assertActJoins(played, "arm", [null, "tip"], notes);
    assertActJoins(played, "holder", [null, "tip"], notes);
    const support = played.motion.relations.findIndex(({ statement }) => statement.path.join("/") === "plays/way/supports/way/bears0");
    assert.ok(support >= 0);
    const { start, end } = played.motion.relations[support]!.interval;
    assertNear(start, 0, "support starts before the first note");
    assertNear(end, 1.2, "support ends with the last note");
    for (const second of [0.35, 0.75, 0.95, 1.15, end]) {
      const side = second === end ? "left" : "right";
      assert.ok(played.reader.read({ second, side }).relations.includes(support));
      assertNear(distanceOf(played.frame("holder", "tip", second, side).position, played.frame("cube", "top", second, side).position), 0.025, "supported at " + second);
    }
    assert.ok(!played.reader.read({ second: end, side: "right" }).relations.includes(support));
    // The end lies still on each place, comes down onto it and goes up from it.
    for (const [index, name] of notes.entries()) {
      const touches = index % 2 === 0;
      const second = played.second(name);
      assertNear(distanceOf(velocityAt(played, "arm", "tip", second, touches ? "right" : "left"), ORIGIN), 0, `it lies still at ${name}`);
      const { y } = velocityAt(played, "arm", "tip", second, touches ? "left" : "right");
      assert.ok(touches ? y <= 0.001 : y >= -0.001, `it does not come through the place at ${name}: ${y} m/s`);
    }
  });
});
