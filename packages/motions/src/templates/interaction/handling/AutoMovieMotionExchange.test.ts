import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { armBase } from "../../../internal/test/staging/armBase";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeJawedReacher } from "../../../internal/test/staging/placeJawedReacher";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { readClosingGap } from "../../../internal/test/staging/readClosingGap";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { traceContact } from "../../../internal/test/staging/traceContact";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionExchange } from "./AutoMovieMotionExchange";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const MEETS: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.6 };
const BACK: IAutoMovieVector3 = { x: 0.2, y: 0.8, z: 0.45 };
const POSE = { turn: 20, lift: 40, bend: -80 } as const;
const giverTip = onPart("giver", "tip");
const takerTip = onPart("taker", "tip");
const both = [
  placeReacher({ id: "giver", length: 0.45, at: { x: 0, y: 0, z: 0 }, values: POSE }),
  placeReacher({ id: "taker", length: 0.45, at: { x: 0, y: 0, z: 1.2 }, facing: 180 }),
];
const start: IAutoMovieVector3 = reacherTip(0.45, POSE);
// The tip holds the middle of the top, so the cube hangs its half height below it.
const cube = placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { ...start, y: start.y - 0.04 } });
const offers = {
  id: "gives", from: STAGE_START, grip: { a: giverTip, b: onPart("cube", "top"), hold: OPEN }, dwell: 0.3, receives: UNSTATED, bearings: [], balanced: [],
  offers: { end: onPart("cube", "middle"), target: worldAt(MEETS), arrives: 1, stance: UNSTATED },
};

describe("What passes between partners", (): void => {
  test.each([false, true])("a thing that is taken goes with the partner, and the giver comes back, balanced %s", (balanced): void => {
    const base = balanced ? armBase("gives", "giver") : null;
    const played = playActs({
      // The third arm stands for a member of the giver that opens.
      seconds: 3, bodies: [...(base ? [base.mount(both[0]!), both[1]!, base.floor] : both), cube, placeReacher({ id: "member", length: 0.3, at: { x: 3, y: 0, z: 0 } })],
      statements: [AutoMovieMotionExchange.handOver({
        ...offers, bearings: base ? [base.bearing] : [], balanced: base?.balanced ?? [],
        answer: { type: "takes", grip: { a: takerTip, b: onPart("cube", "bottom"), hold: OPEN }, closes: null, holds: null, opens: { bends: [{ coordinate: { body: "member", of: "bend" }, value: -30 }], arrives: 0.25 } },
        returns: [{ end: giverTip, target: worldAt(BACK), arrives: 0.7, stance: UNSTATED }],
      })],
    });
    base?.check(played);
    for (const [name, second] of [["gives/offered", 1], ["gives/leaves", 1.3], ["gives/end", 2]] as const) assertNear(played.second(name), second, name);
    for (const body of ["giver", "taker", "member", "cube"])
      assertActJoins(played, body, body === "cube" ? ["top", "bottom"] : ["tip"], ["gives/offered", "gives/leaves", "gives/end"]);
    for (const second of [1, 1.15, 1.3]) assertNear(distanceOf(played.frame("cube", "middle", second, "left").position, MEETS), 0, `offered at ${second}`);
    for (const second of [0, 0.5, 1, 1.3]) assertNear(distanceOf(played.frame("giver", "tip", second, "left").position, played.frame("cube", "top", second, "left").position), 0, `giver at ${second}`);
    for (const second of [1, 1.3, 2, 3]) assertNear(distanceOf(played.frame("taker", "tip", second).position, played.frame("cube", "bottom", second).position), 0, `partner at ${second}`);
    assertNear(distanceOf(played.frame("giver", "tip", 2).position, BACK), 0, "the giver comes back");
    assertNear(played.value("member", "bend", 1), -80, "the member is closed while the thing is offered", 0.01);
    assertNear(played.value("member", "bend", 1.25), -30, "it is open before the giver lets go", 0.51);
  });

  test("a balanced recipient takes over at the offer without a dwell", (): void => {
    const base = armBase("gives", "taker");
    // The receiving post faces back toward the giver, so its base and floor turn together.
    const start = base.floor.start!;
    const floor = { ...base.floor, start: { ...start, place: {
      position: { x: 0, y: -0.2, z: 1.2 }, rotation: both[1]!.start!.place.rotation,
    } } };
    const played = playActs({
      seconds: 3, bodies: [both[0]!, base.mount(both[1]!), floor, cube],
      statements: [AutoMovieMotionExchange.handOver({
        ...offers, dwell: 0, bearings: [base.bearing], balanced: base.balanced,
        answer: { type: "takes", grip: { a: takerTip, b: onPart("cube", "bottom"), hold: OPEN }, closes: null, holds: null, opens: null },
        returns: [{ end: giverTip, target: worldAt(BACK), arrives: 0.7, stance: UNSTATED }],
      })],
    });
    base.check(played);
    const at = played.second("gives/offered");
    assertNear(at, 1, "offer");
    assert.equal(played.second("gives/leaves"), at);
    assert.equal(played.second("gives/way/passes/parts"), at);
    for (const id of ["giver", "taker", "cube"]) assertActJoins(played, id, [null], ["gives/offered", "gives/end"]);
    assertNear(distanceOf(played.frame("giver", "tip", at, "left").position, played.frame("cube", "top", at, "left").position), 0, "giver holds up to the offer");
    for (const second of [at, at + 0.35, at + 0.7])
      assertNear(distanceOf(played.frame("taker", "tip", second).position, played.frame("cube", "bottom", second).position), 0, "recipient holds from the offer");
  });

  test("seconds that are drawn are drawn once for all that ends with them", (): void => {
    const played = playActs({
      seconds: 3, bodies: [...both, cube],
      statements: [AutoMovieMotionExchange.handOver({
        ...offers, dwell: { type: "drawn", law: "even", mean: 0.5, deviation: 0.2, per: "occurrence", seed: 7 }, returns: [],
        answer: { type: "takes", grip: { a: takerTip, b: onPart("cube", "bottom"), hold: OPEN }, closes: null, holds: null, opens: null },
      })],
    });
    const leaves = played.second("gives/leaves");
    assertNear(leaves, 1.5, "within the spread", 0.2);
    for (const name of ["gives/way/offers/end", "gives/way/passes/parts", "gives/end"]) assertNear(played.second(name), leaves, name);
  });

  test("a thing that is not taken stays with the giver", (): void => {
    const short: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.8 };
    const play = (answer: AutoMovieMotionExchange.IHandOver["answer"]) => playActs({
      seconds: 2.5, bodies: [...both, cube],
      // How long it is offered may come from elsewhere, such as from a word of the partner.
      statements: [AutoMovieMotionExchange.handOver({ ...offers, dwell: { ...STAGE_START, offset: 1.3 }, answer, returns: [] })],
    });
    const stopped = play({ type: "stops", place: { end: takerTip, target: worldAt(short), stance: UNSTATED } });
    const declined = play({ type: "declines" });
    for (const played of [stopped, declined]) {
      assertNear(played.second("gives/leaves"), 1.3, "leaves");
      assertNear(distanceOf(played.frame("cube", "middle", 1.2).position, MEETS), 0, "it is offered");
      for (const second of [0, 0.6, 1.3, 2.5]) assertNear(distanceOf(played.frame("giver", "tip", second).position, played.frame("cube", "top", second).position), 0, `giver at ${second}`);
    }
    for (const second of [1, 1.3]) assertNear(distanceOf(stopped.frame("taker", "tip", second, "left").position, short), 0, `the partner stops at ${second}`);
    for (const second of [0.6, 1.3]) assertNear(distanceOf(declined.frame("taker", "tip", second).position, declined.frame("taker", "tip", 0).position), 0, `the partner does nothing at ${second}`);
  });

  test("the shared stance sets the receiving pose when a partner stops short", () => {
    const stance = (value: number) => ({
      ...UNSTATED,
      joints: [{
        body: "member", ramp: 1, pace: { type: "keyed" as const },
        keys: [{ before: 0, values: [{ of: "bend", value }] }] as const,
      }],
    });
    const played = playActs({
      seconds: 2, bodies: [...both, cube, placeReacher({ id: "member", length: 0.3, at: { x: 3, y: 0, z: 0 } })],
      statements: [AutoMovieMotionExchange.handOver({
        ...offers, receives: stance(-60), returns: [],
        answer: { type: "stops", place: { end: takerTip, target: worldAt({ x: 0, y: 0.8, z: 0.8 }), stance: stance(-40) } },
      })],
    });
    assertNear(played.value("member", "bend", 1), -60, "receiving stance", 0.5);
  });

  test.each([false, true, "balanced"] as const)("a shake without a wait starts and ends at the shared meetings, bearing %s", (bearing): void => {
    const base = bearing === "balanced" ? armBase("greets", "giver") : null;
    const played = playActs({
      seconds: 2, bodies: base ? [
        base.mount(both[0]!), both[1]!, base.floor,
        placeReacher({ id: "member", length: 0.3, at: { x: 3, y: 0, z: 0 } }),
      ] : both,
      statements: [AutoMovieMotionExchange.handshake({
        id: "greets", from: STAGE_START, arrives: 1,
        receives: base ? { ...UNSTATED, joints: [{
          body: "member", ramp: 1, pace: { type: "keyed" },
          keys: [{ before: 0, values: [{ of: "bend", value: -60 }] }],
        }] } : UNSTATED,
        bearings: base ? [base.bearing] : bearing ? [{ type: "stays", end: onPart("giver"), on: worldAt({ x: 0, y: 0, z: 0 }) }] : [], balanced: base?.balanced ?? [], returns: [],
        offers: { end: giverTip, target: worldAt(MEETS), arrives: 0.5, stance: UNSTATED },
        answer: {
          type: "shakes", clasp: { a: giverTip, b: takerTip, hold: OPEN }, closes: [], loads: 0, dwell: 0,
          shake: { frames: [giverTip, takerTip], along: { x: 0, y: 1, z: 0 }, amplitude: 0.03, period: 0.4, lasts: 0.4, ramp: 0.1 },
        },
      })],
    });
    if (bearing) assertRootBearing(played, "greets", "giver", 0);
    if (base) {
      base.check(played);
      assertNear(played.value("member", "bend", 1), -60, "receiving stance at contact", 0.5);
    }
    for (const name of ["contact", "closed", "way/offers/arrival", "way/offers/end"])
      assertNear(played.second(`greets/${name}`), 1, name);
    for (const name of ["shaken", "leaves", "way/offersAfter/arrival", "way/offersAfter/end"])
      assertNear(played.second(`greets/${name}`), 1.4, name);
    for (const second of [1, 1.1, 1.3, 1.4]) for (const side of ["left", "right"] as const) {
      const tip = played.frame("giver", "tip", second, side).position;
      assertNear(distanceOf(tip, played.frame("taker", "tip", second, side).position), 0, `shake at ${second} ${side}`);
      assertNear(tip.y, MEETS.y + (second === 1.1 ? 0.03 : second === 1.3 ? -0.03 : 0), "shared wave", 0.002);
    }
  });

  test("two ends meet, stay together through the shake and part", (): void => {
    const played = playActs({
      seconds: 3.5, bodies: both,
      statements: [AutoMovieMotionExchange.handshake({
        id: "greets", from: STAGE_START, arrives: 1, receives: UNSTATED, bearings: [], balanced: [], returns: [],
        offers: { end: giverTip, target: worldAt(MEETS), arrives: 1, stance: UNSTATED },
        answer: {
          type: "shakes", clasp: { a: giverTip, b: takerTip, hold: OPEN }, closes: [], loads: 0.2, dwell: 0.3,
          shake: {
            frames: [giverTip, takerTip], along: { x: 0, y: 1, z: 0 }, amplitude: 0.03, period: 0.4, lasts: 0.8, ramp: 0.1,
            size: { keys: [{ at: { type: "instant", id: "greets/closed", offset: 0.1 }, value: 1 }, { at: { type: "instant", id: "greets/closed", offset: 0.5 }, value: 0.5 }] },
          },
        },
      })],
    });
    for (const [name, second] of [["greets/contact", 1], ["greets/closed", 1.2], ["greets/shaken", 2], ["greets/leaves", 2.3], ["greets/end", 2.3]] as const) assertNear(played.second(name), second, name);
    for (const second of [1, 1.3, 1.5, 1.9, 2.3]) assertNear(distanceOf(played.frame("giver", "tip", second, "left").position, played.frame("taker", "tip", second, "left").position), 0, `together at ${second}`);
    for (const body of ["giver", "taker"])
      assertActJoins(played, body, ["tip"], ["greets/contact", "greets/closed", "greets/shaken", "greets/leaves"]);
    // The shake has grown in 0.1 s after its begin and fades from 0.1 s before its end. Both are turns of the wave.
    for (const second of [1.3, 1.9]) for (const body of ["giver", "taker"]) {
      const [before, behind] = (["left", "right"] as const).map((side) => velocityAt(played, body, "tip", second, side));
      assertNear(distanceOf(before!, behind!), 0, `${body} goes on at ${second}`);
    }
    // The first crest follows the opening ramp. The next crest and trough use half the amplitude.
    for (const [second, rise] of [[1.3, 0.03], [1.7, 0.015], [1.9, -0.015], [2, 0], [2.3, 0]] as const)
      for (const side of ["left", "right"] as const)
        for (const body of ["giver", "taker"])
          assertNear(played.frame(body, "tip", second, side).position.y, MEETS.y + rise, `${body} at ${second} from the ${side}`, 0.002);
  });

  test("an end that is refused stays offered for its time and goes back", (): void => {
    const played = playActs({
      seconds: 3, bodies: both,
      statements: [AutoMovieMotionExchange.handshake({
        id: "greets", from: STAGE_START, arrives: 1, receives: UNSTATED, bearings: [], balanced: [], answer: { type: "refuses", dwell: 0.5 },
        offers: { end: giverTip, target: worldAt(MEETS), arrives: 1, stance: UNSTATED }, returns: [{ end: giverTip, target: worldAt(BACK), arrives: 0.6, stance: UNSTATED }],
      })],
    });
    for (const [name, second] of [["greets/contact", 1], ["greets/leaves", 1.5], ["greets/end", 2.1]] as const) assertNear(played.second(name), second, name);
    for (const second of [1, 1.5]) assertNear(distanceOf(played.frame("giver", "tip", second, "left").position, MEETS), 0, `offered at ${second}`);
    assertNear(distanceOf(played.frame("giver", "tip", 2.1).position, BACK), 0, "back");
    assertNear(distanceOf(played.frame("taker", "tip", 1.5).position, played.frame("taker", "tip", 0).position), 0, "the partner does nothing");
  });

  test("a thing that another act of the giver holds is taken and kept for a stated time", (): void => {
    // The arm comes down to its tip, so it stays clear of the cube only before the side that looks at the taker.
    const beside = { type: "offset" as const, from: onPart("cube", "middle"), by: { position: { x: 0, y: 0, z: 0.08 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    // The giver stays where it let go, so its round end is held clear of the cube and not pressed into it.
    const over = { type: "offset" as const, from: onPart("cube", "top"), by: { position: { x: 0, y: 0.02, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const played = playActs({
      seconds: 2.2, gravity: 0, bodies: [...both, placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { ...start, y: start.y - 0.06 } })],
      statements: [
        AutoMovieMotionContact.hold({
          id: "external", from: STAGE_START, a: giverTip, b: over, hold: OPEN,
          lasts: { type: "instant", id: "gives/leaves" }, stance: UNSTATED,
        }),
        AutoMovieMotionExchange.handOver({
          ...offers, grip: null, answer: { type: "takes", grip: { a: takerTip, b: beside, hold: OPEN }, closes: null, holds: 0.5, opens: null }, returns: [],
        }),
      ],
    });
    assertNear(played.second("gives/way/passes/end"), 1.8, "end of the hold");
    for (const second of [1.1, 1.5, 1.8])
      assertNear(distanceOf(played.frame("taker", "tip", second, "left").position, played.frame("cube", "middle", second, "left").position), 0.08, `held at ${second}`);
  });

  test.each([0, 0.5])("a jaw takes the cube and holds it for %d seconds after the giver releases it", (holds): void => {
    const jaw = { body: "taker", of: "jaw" };
    // Each round tip stands 20 mm clear of its face. The jaw reaches 50 mm beyond the tip.
    const middle = onPart("cube", "middle");
    const offset = (y: number, z: number) => ({
      type: "offset" as const, from: middle, by: { position: { x: 0, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const origin = { x: 0, y: 0, z: 0 };
    const played = playActs({
      seconds: 2.2, gravity: 0,
      bodies: [
        both[0]!,
        placeJawedReacher({ id: "taker", length: 0.45, at: { ...origin, z: 1.2 }, facing: 180, values: { turn: 20, lift: 55, bend: -110 } }),
        placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { ...start, y: start.y - 0.06 } }),
      ],
      statements: [
        AutoMovieMotionContact.hold({
          id: "external", from: STAGE_START, a: giverTip, b: offset(0.06, 0), hold: OPEN,
          lasts: { type: "instant", id: "gives/leaves" }, stance: UNSTATED,
        }),
        AutoMovieMotionExchange.handOver({
          ...offers, grip: null, returns: [],
          bearings: [{ type: "stays", end: onPart("giver"), on: worldAt(origin) }],
          answer: {
            type: "takes", grip: { a: takerTip, b: offset(0, 0.06), hold: OPEN }, holds, opens: null,
            closes: {
              on: { bodies: ["cube"] }, depth: 0, opens: [{ coordinate: jaw, value: 0.1 }], parts: null,
              members: [{ solid: { body: "taker", part: "jaw" }, by: [jaw], later: 0, spread: 0.001 }],
            },
          },
        }),
      ],
    });
    assert.ok(played.report.statements.some(({ statement }) => statement.path.join("/") === "gives/bearing0"));
    const end = played.second("gives/way/passes/end");
    assertNear(end, 1.3 + holds, "the taker lets go");
    assert.equal(played.second("gives/way/closes/end"), end);
    assert.equal(played.second("gives/way/closes/closed"), played.second("gives/leaves"));
    const gap = readClosingGap(played, "taker", ["jaw"], "cube");
    const approach = gap(1, 1.3, 60);
    const contact = () => traceContact(played, [1, 1.3, end], { taker: ["jaw", "tip"], cube: ["middle"] });
    assert.ok(approach.first.least > 0.001 && approach.shown.shown.least >= 0,
      JSON.stringify({ holds, approach, sides: approach.shown.shown.least < 0 ? contact() : undefined }));
    assertNear(approach.last.least, 0, () => JSON.stringify(approach), 0.001);
    if (holds > 0) {
      const closed = gap(1.3, end, 50);
      assert.ok(closed.shown.shown.least >= 0, JSON.stringify({ holds, closed, sides: closed.shown.shown.least < 0 ? contact() : undefined }));
      assertNear(closed.last.least, 0, () => JSON.stringify(closed), 0.001);
    }
    for (const second of [1, 1.1, 1.2061, 1.2088, 1.3, 1.3 + holds / 2, end]) {
      const left = played.frame("cube", "middle", second, "left");
      for (const side of ["left", "right"] as const) {
        const frame = played.frame("cube", "middle", second, side);
        assertNear(distanceOf(played.frame("giver", null, second, side).position, origin), 0, "bearing");
        assertNear(distanceOf(frame.position, left.position), 0, `continuous at ${second}`);
        const a = frame.rotation;
        const b = left.rotation;
        assertNear(Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w), 1, `cube rotation at ${second}`, 1e-10);
        if (second <= 1.3) assertNear(distanceOf(frame.position, MEETS), 0, `offered at ${second}`);
        assertNear(distanceOf(played.frame("taker", "tip", second, side).position, frame.position), 0.06, `taken at ${second} ${side}`);
      }
    }
  });

  test("two ends that nobody offers clasp and part without a shake while a jaw of one closes on the other", (): void => {
    // Each tip begins on its own side, and the open jaw looks away from the other arm. The clasp is 0.85 m from both posts,
    // where both bars are level enough for the jaw to stand beside the other bar and not below it.
    const away = { turn: 20, lift: 55, bend: -110 };
    const jaw = { body: "giver", of: "jaw" };
    const played = playActs({
      seconds: 2.5, bodies: [
        placeJawedReacher({ id: "giver", length: 0.45, at: { x: 0, y: 0, z: 0 }, values: away }),
        placeReacher({ id: "taker", length: 0.45, at: { x: 0, y: 0, z: 1.7 }, facing: 180, values: away }),
      ],
      statements: [AutoMovieMotionExchange.handshake({
        id: "clasps", from: STAGE_START, arrives: 0.8, receives: UNSTATED, bearings: [], balanced: [], returns: [],
        offers: null,
        answer: {
          type: "shakes", clasp: { a: giverTip, b: takerTip, hold: OPEN },
          closes: [{
            on: { bodies: ["taker"] }, depth: 0.001, opens: [{ coordinate: jaw, value: 0.1 }], parts: null,
            members: [{ solid: { body: "giver", part: "jaw" }, by: [jaw], later: 0, spread: 0.001 }],
          }],
          loads: 0.15, shake: null, dwell: 0.3,
        },
      })],
    });
    for (const [name, second] of [["clasps/contact", 0.8], ["clasps/closed", 0.95], ["clasps/shaken", 0.95], ["clasps/leaves", 1.25], ["clasps/end", 1.25]] as const) {
      assertNear(played.second(name), second, name);
    }
    let reads = 0;
    const closed = readClosingGap({ ...played, reader: {
      read(request) { ++reads; return played.reader.read(request); },
      batch(requests) { reads += requests.length; return played.reader.batch(requests); },
    } }, "giver", ["jaw"], "taker")(0.95, 1.25, 18);
    for (const { least } of [closed.first, closed.last]) assertNear(least, 0, () => `the jaw touches the taker ${JSON.stringify(closed)}`, 0.002);
    assert.equal(reads, 19, "success reads the displayed samples once");
    const comparison = closed.linear;
    assert.equal(reads, 19 + 17, "only the interior needs another read");
    assert.equal(closed.linear, comparison);
    assert.equal(reads, 19 + 17);
    for (const second of [0.8, 0.95, 1.1, 1.25]) for (const side of ["left", "right"] as const)
      assertNear(distanceOf(played.frame("giver", "tip", second, side).position, played.frame("taker", "tip", second, side).position), 0, `clasped at ${second}, ${side}`);
  });
});
