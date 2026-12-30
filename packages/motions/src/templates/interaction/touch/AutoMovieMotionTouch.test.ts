import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { facing } from "../../../internal/statement/facing";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertMissed } from "../../../internal/test/staging/assertMissed";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionTouch } from "./AutoMovieMotionTouch";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const table = placeBox({ id: "table", half: { x: 0.5, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });
/** A place on the table, metres beside its middle. */
const onTable = (x: number) => ({ type: "offset" as const, from: onPart("table", "top"), by: { position: { x, y: 0, z: 0 }, rotation: turnedBy("y", 0) } });
const arm = (id: string, x: number) => placeReacher({ id, length: 0.5, at: { x, y: 0, z: 0 } });
/** A member that opens or points. */
const member = placeReacher({ id: "member", length: 0.3, at: { x: 3, y: 0, z: 0 } });
const bend = (value: number) => [{ coordinate: { body: "member", of: "bend" }, value }] as const;
/** A tip that stands still just before and just after each second. */
const assertRests = (played: IPlayedActs, body: string, seconds: readonly number[]): void => {
  for (const second of seconds) for (const side of ["left", "right"] as const)
    assertNear(distanceOf(velocityAt(played, body, "tip", second, side), ORIGIN), 0, `${body} rests at ${second} from the ${side}`);
};

describe("Ends that touch and leave again", (): void => {
  test("one end strokes its place, one taps and one misses, and the act ends with the last that is back", (): void => {
    const [back, lifted, beside]: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = [{ x: -0.3, y: 0.9, z: 0.5 }, { x: 0.3, y: 0.8, z: 0.6 }, { x: 0, y: 0.75, z: 0.6 }];
    const played = playActs({
      seconds: 3, bodies: [arm("strokes", -0.3), arm("taps", 0.3), arm("misses", 0), member, table],
      statements: [AutoMovieMotionTouch.touch({
        id: "touches", from: STAGE_START, arrives: 1, lasts: 1, stance: UNSTATED,
        ends: [
          {
            type: "rests", touch: { a: onTable(-0.3), b: onPart("strokes", "tip"), hold: { ...OPEN, z: { type: "open" } } }, shape: null,
            strokes: {
              on: [{ type: "frame", frame: onPart("strokes", "tip"), in: { type: "world" }, move: { x: 0, y: 0, z: 1 } }], ramp: 0,
              law: { type: "wave", period: 0.4, sines: [{ amplitude: 0.03, phase: 0 }] },
            },
            returns: { end: onPart("strokes", "tip"), target: worldAt(back), arrives: 0.5, stance: UNSTATED },
          },
          {
            type: "taps", shape: null, returns: null,
            taps: {
              period: { least: 0.6, most: 0.6 }, count: 2, places: [{ end: onPart("taps", "tip"), target: worldAt(lifted), share: 0.9, until: 1, sets: null }],
              touches: [{ a: onTable(0.3), b: onPart("taps", "tip"), hold: OPEN, from: 0.4, to: 0.6, sets: 1, begin: { over: 0, clear: 0.02 }, end: { over: 0, clear: 0.02 } }],
            },
          },
          { type: "misses", place: { end: onPart("misses", "tip"), target: worldAt(beside), stance: UNSTATED }, shape: { bends: bend(-30), arrives: 0.5 }, returns: null },
        ],
      })],
    });
    for (const [name, second] of [["contact", 1], ["leaves", 2], ["end", 2.5]] as const) assertNear(played.second(`touches/${name}`), second, name);
    for (const second of [1, 1.2, 1.5, 1.9]) {
      const { x, y } = played.frame("strokes", "tip", second).position;
      assertNear(AutoMovieGeometryMath.hypot(x + 0.3, y - 0.6), 0, `it stays on the surface at ${second}`);
      assertNear(distanceOf(played.frame("misses", "tip", second).position, beside), 0, `it misses at ${second}`);
      assertNear(played.value("member", "bend", second), -30, `the shape at ${second}`, 0.51);
    }
    // A quarter of a period after the touch and half a period later the stroke turns.
    assertNear(played.frame("strokes", "tip", 1.1).position.z - played.frame("strokes", "tip", 1.3).position.z, 0.06, "stroke", 0.005);
    assertNear(distanceOf(played.frame("strokes", "tip", 2.5).position, back), 0, "back");
    for (const pass of [0, 0.6]) {
      assertNear(distanceOf(played.frame("taps", "tip", pass + 0.3).position, { x: 0.3, y: 0.6, z: 0.65 }), 0, `tap in the pass from ${pass}`);
      assertNear(distanceOf(played.frame("taps", "tip", pass + 0.57).position, lifted), 0, `lifted in the pass from ${pass}`);
    }
    for (const body of ["strokes", "taps", "misses"]) assertActJoins(played, body, [null, "tip"], ["touches/contact", "touches/leaves", "touches/end"]);
    // The stroke lies over a touch at rest. After two and a half periods it runs back at its greatest speed.
    const stroke = (2 * Math.PI * 0.03) / 0.4;
    for (const [name, side, z] of [["contact", "left", 0], ["contact", "right", stroke], ["leaves", "left", -stroke]] as const)
      assertNear(distanceOf(velocityAt(played, "strokes", "tip", played.second(`touches/${name}`), side), { x: 0, y: 0, z }), 0, `stroke at ${name} from the ${side}`, 0.01);
    assertRests(played, "misses", [1, 2]);
    // Two passes of 0.6 s, each with its tap from 0.4 to 0.6 of the pass.
    const taps = played.motion.relations.filter(({ statement }) => statement.path[1] === "way" && statement.path[2] === "taps1");
    assert.equal(taps.length, 2);
    for (const [pass, { interval }] of taps.entries()) {
      assertNear(interval.start, 0.6 * pass + 0.24, `tap ${pass} meets`);
      assertNear(interval.end, 0.6 * pass + 0.36, `tap ${pass} parts`);
      assertRests(played, "taps", [interval.start, interval.end]);
    }
  });

  test("a held thing is drawn over a surface, touches it all the way, and its grip lasts on", (): void => {
    const back: IAutoMovieVector3 = { x: 0.1, y: 0.95, z: 0.5 };
    const grip = [onPart("arm", "tip"), onPart("cube", "top")] as const;
    const played = playActs({
      seconds: 3, bodies: [arm("arm", 0), placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x: -0.2, y: 0.64, z: 0.65 } }), table],
      statements: [
        AutoMovieMotionContact.hold({ id: "lies", from: STAGE_START, a: onPart("cube", "bottom"), b: facing(onTable(-0.2)), lead: 0, lasts: { type: "instant", id: "takes/contact" }, stance: UNSTATED }),
        AutoMovieMotionContact.hold({ id: "takes", from: STAGE_START, a: grip[0], b: grip[1], hold: OPEN, arrives: 0.8, lasts: null, stance: UNSTATED }),
        AutoMovieMotionTouch.touch({
          id: "wipes", from: { type: "instant", id: "takes/contact" }, arrives: 0.8, lasts: 0.6, stance: UNSTATED,
          ends: [{
            type: "slides", shape: null, returns: { end: onPart("cube", "top"), target: worldAt(back), arrives: 0.5, stance: UNSTATED },
            slides: {
              a: onPart("table", "top"), b: onPart("cube", "bottom"), hold: { x: { type: "open" }, z: { type: "open" } }, begin: { over: 0, clear: 0.03 },
              way: { points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0.15, y: 0, z: 0 } }], attitude: { type: "free" }, pace: { type: "eased" } },
            },
          }],
        })],
    });
    for (const [name, second] of [["contact", 1.6], ["leaves", 2.2], ["end", 2.7]] as const) assertNear(played.second(`wipes/${name}`), second, name);
    for (const [second, x] of [[1.6, 0], [2.2, 0.15]] as const) assertNear(distanceOf(played.frame("cube", "bottom", second, "left").position, { x, y: 0.6, z: 0.65 }), 0, `place at ${second}`);
    for (const second of [1.7, 1.9, 2.1]) assertNear(played.frame("cube", "bottom", second).position.y, 0.6, `it touches at ${second}`);
    for (const second of [0.8, 1.6, 1.9, 2.2, 2.7, 3]) {
      assertNear(distanceOf(played.frame("arm", "tip", second).position, played.frame("cube", "top", second).position), 0, `grip at ${second}`);
    }
    assertNear(distanceOf(played.frame("cube", "top", 2.7).position, back), 0, "back");
  });

  test("two ends meet at their place, stay for their time and part", (): void => {
    const [meets, back]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [{ x: 0, y: 0.95, z: 0.6 }, { x: 0.1, y: 0.8, z: 0.45 }];
    const played = playActs({
      seconds: 2.5, bodies: [arm("one", 0), placeReacher({ id: "two", length: 0.5, at: { x: 0, y: 0, z: 1.2 }, facing: 180 })],
      statements: [AutoMovieMotionTouch.highFive({
        id: "claps", from: STAGE_START, arrives: 1, dwell: 0.2, stance: UNSTATED,
        meets: [{ a: onPart("one", "tip"), b: onPart("two", "tip"), hold: OPEN }],
        offers: [{ end: onPart("one", "tip"), target: worldAt(meets), stance: UNSTATED }],
        returns: [{ end: onPart("one", "tip"), target: worldAt(back), arrives: 0.5, stance: UNSTATED }],
      })],
    });
    for (const [name, second] of [["contact", 1], ["leaves", 1.2], ["end", 1.7]] as const) assertNear(played.second(`claps/${name}`), second, name);
    assertNear(distanceOf(played.frame("one", "tip", 1).position, meets), 0, "place");
    for (const second of [1, 1.1, 1.2]) assertNear(distanceOf(played.frame("one", "tip", second, "left").position, played.frame("two", "tip", second, "left").position), 0, `together at ${second}`);
    assertNear(distanceOf(played.frame("one", "tip", 1.7).position, back), 0, "back");
    // Both approaches ease to the same place. The tips part from rest.
    for (const body of ["one", "two"]) {
      assertRests(played, body, [1, 1.2]);
      assertActJoins(played, body, [null, "tip"], ["claps/contact", "claps/leaves", "claps/end"]);
    }
  });

  test("two ends clap together and spring apart with their stated speeds", (): void => {
    const played = playActs({
      seconds: 2.5, bodies: [arm("one", 0), placeReacher({ id: "two", length: 0.5, at: { x: 0, y: 0, z: 1.2 }, facing: 180 })],
      statements: [AutoMovieMotionTouch.highFive({
        id: "claps", from: STAGE_START, arrives: 1, dwell: 0.2, stance: UNSTATED,
        meets: [{
          a: onPart("one", "tip"), b: onPart("two", "tip"), hold: OPEN,
          begin: { over: 0, speed: 0.4, speedTolerance: 0.05 }, end: { over: 0, speed: 0.6, speedTolerance: 0.05 },
        }],
        offers: [{ end: onPart("one", "tip"), target: worldAt({ x: 0, y: 0.95, z: 0.6 }), stance: UNSTATED }],
        returns: [],
      })],
    });
    /** How fast the second tip goes away along the normal of the first. */
    const parting = (second: number, side: "left" | "right"): number => {
      const { rotation } = played.frame("one", "tip", second, side);
      const normal = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
      const [one, two] = ["one", "two"].map((id) => velocityAt(played, id, "tip", second, side)) as [IAutoMovieVector3, IAutoMovieVector3];
      return (two.x - one.x) * normal.x + (two.y - one.y) * normal.y + (two.z - one.z) * normal.z;
    };
    for (const [name, side, speed] of [["contact", "left", -0.4], ["contact", "right", 0], ["leaves", "left", 0], ["leaves", "right", 0.6]] as const)
      assertNear(parting(played.second(`claps/${name}`), side), speed, `parting speed at ${name} from the ${side}`, 0.0501);
    for (const body of ["one", "two"]) assertActJoins(played, body, [null, "tip"], ["claps/contact", "claps/leaves"]);
  });

  test("a touch is sent on, shown there and taken back", (): void => {
    const [sent, back]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [{ x: 0.1, y: 0.95, z: 0.7 }, { x: 0, y: 0.8, z: 0.4 }];
    const place = (target: IAutoMovieVector3, arrives: number) => ({ end: onPart("arm", "tip"), target: worldAt(target), arrives, stance: UNSTATED });
    const played = playActs({
      seconds: 3, bodies: [arm("arm", 0), member, table],
      statements: [AutoMovieMotionTouch.blownKiss({
        id: "sends", from: STAGE_START, touch: { a: onTable(0), b: onPart("arm", "tip"), hold: OPEN }, arrives: 1, dwell: 0.2,
        sends: place(sent, 0.5), opens: { bends: bend(-30), arrives: 0.4 }, stays: 0.3, returns: place(back, 0.5), stance: UNSTATED,
      })],
    });
    for (const [name, second] of [["contact", 1], ["leaves", 1.2], ["sent", 1.7], ["end", 2.5]] as const) assertNear(played.second(`sends/${name}`), second, name);
    for (const second of [1, 1.2]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, { x: 0, y: 0.6, z: 0.65 }), 0, `touch at ${second}`);
    for (const second of [1.7, 1.85, 2]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, sent), 0, `sent at ${second}`);
    assertNear(played.value("member", "bend", 1.2), -80, "closed at the touch", 0.51);
    assertNear(played.value("member", "bend", 1.6), -30, "open on the way", 0.51);
    assertNear(distanceOf(played.frame("arm", "tip", 2.5).position, back), 0, "back");
    // It touches, sets out, stays and comes back from rest and to rest.
    assertRests(played, "arm", [1, 1.2, 1.7, 2, 2.5]);
    assertActJoins(played, "arm", [null, "tip"], ["sends/contact", "sends/leaves", "sends/sent", "sends/end"]);
  });

  test("touch covers stated stance, rests without strokes, tap with return", (): void => {
    const back: IAutoMovieVector3 = { x: 0.3, y: 0.9, z: 0.5 };
    const lifted: IAutoMovieVector3 = { x: 0.3, y: 0.8, z: 0.6 };
    const played = playActs({
      seconds: 3, bodies: [arm("rests", -0.3), arm("taps", 0.3), table],
      statements: [AutoMovieMotionTouch.touch({
        id: "touches", from: STAGE_START, arrives: 0.8, lasts: 0.8,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("rests"), on: worldAt({ x: -0.3, y: 0, z: 0 }) }] },
        ends: [
          { type: "rests", touch: { a: onTable(-0.3), b: onPart("rests", "tip"), hold: OPEN }, shape: null, strokes: null, returns: null },
          {
            type: "taps", shape: null,
            taps: {
              period: { least: 0.6, most: 0.6 }, count: 2, places: [{ end: onPart("taps", "tip"), target: worldAt(lifted), share: 0.9, until: 1, sets: null }],
              touches: [{ a: onTable(0.3), b: onPart("taps", "tip"), hold: OPEN, from: 0.4, to: 0.6, sets: 1, begin: { over: 0, clear: 0.02 }, end: { over: 0, clear: 0.02 } }],
            },
            returns: { end: onPart("taps", "tip"), target: worldAt(back), arrives: 0.5, stance: UNSTATED },
          },
        ],
      })],
    });
    assertRootBearing(played, "touches", "rests", -0.3);
    assertNear(distanceOf(played.frame("rests", "tip", 1.2).position, { x: -0.3, y: 0.6, z: 0.65 }), 0, "rests without strokes holds surface");
    assertNear(distanceOf(played.frame("taps", "tip", played.second("touches/end")).position, back), 0, "tap returns to back");
  });

  test("touch reports the unreachable resting contact", (): void => {
    const missed = drawActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.4, at: ORIGIN })],
      statements: [AutoMovieMotionTouch.touch({
        id: "far", from: STAGE_START, arrives: 0.6, lasts: 0.4, stance: UNSTATED,
        ends: [{ type: "rests", touch: { a: worldAt({ x: 0, y: 0.6, z: 3 }), b: onPart("arm", "tip"), hold: OPEN }, shape: null, strokes: null, returns: null }],
      })],
    });
    assertMissed(missed, "m", "far/way/rests0/way/holds");
  });

  test("highFive covers empty offers/returns, several pairs, stated stance", (): void => {
    const played = playActs({
      seconds: 2,
      bodies: [
        arm("oneL", -0.2), placeReacher({ id: "twoL", length: 0.5, at: { x: -0.2, y: 0, z: 1.2 }, facing: 180 }),
        arm("oneR", 0.2), placeReacher({ id: "twoR", length: 0.5, at: { x: 0.2, y: 0, z: 1.2 }, facing: 180 }),
      ],
      statements: [AutoMovieMotionTouch.highFive({
        id: "ten", from: STAGE_START, arrives: 0.8, dwell: 0.2,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("oneL"), on: worldAt({ x: -0.2, y: 0, z: 0 }) }] },
        meets: [
          { a: onPart("oneL", "tip"), b: onPart("twoL", "tip"), hold: OPEN },
          { a: onPart("oneR", "tip"), b: onPart("twoR", "tip"), hold: OPEN },
        ],
        offers: [], returns: [],
      })],
    });
    assertRootBearing(played, "ten", "oneL", -0.2);
    assertNear(played.second("ten/contact"), 0.8, "contact");
    assertNear(played.second("ten/end"), 1.0, "empty returns ends at leaves");
    assertNear(distanceOf(played.frame("oneL", "tip", 0.9, "left").position, played.frame("twoL", "tip", 0.9, "left").position), 0, "left pair meets");
    assertNear(distanceOf(played.frame("oneR", "tip", 0.9, "left").position, played.frame("twoR", "tip", 0.9, "left").position), 0, "right pair meets");
  });

  test("highFive reports the unreachable partner contact", (): void => {
    const missed = drawActs({
      seconds: 1.5, bodies: [arm("one", 0), placeReacher({ id: "far", length: 0.4, at: { x: 0, y: 0, z: 4 }, facing: 180 })],
      statements: [AutoMovieMotionTouch.highFive({
        id: "apart", from: STAGE_START, arrives: 0.6, dwell: 0.2, stance: UNSTATED,
        meets: [{ a: onPart("one", "tip"), b: onPart("far", "tip"), hold: OPEN }], offers: [], returns: [],
      })],
    });
    assertMissed(missed, "m", "apart/way/meets0/way/holds");
  });

  test("blownKiss covers opens: null, returns: null, and stated stance", (): void => {
    const sent: IAutoMovieVector3 = { x: 0.1, y: 0.95, z: 0.7 };
    const played = playActs({
      seconds: 2.5, bodies: [arm("arm", 0), table],
      statements: [AutoMovieMotionTouch.blownKiss({
        id: "sends", from: STAGE_START, touch: { a: onTable(0), b: onPart("arm", "tip"), hold: OPEN }, arrives: 0.8, dwell: 0.2,
        sends: { end: onPart("arm", "tip"), target: worldAt(sent), arrives: 0.5, stance: UNSTATED },
        opens: null, stays: 0.3, returns: null,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt(ORIGIN) }] },
      })],
    });
    assertRootBearing(played, "sends", "arm", 0);
    assertNear(played.second("sends/sent"), 1.5, "sent");
    assertNear(played.second("sends/end"), 1.8, "returns: null ends after stays");
    assertNear(distanceOf(played.frame("arm", "tip", 1.7, "left").position, sent), 0, "kept at sent");
  });
});
