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
import { readClosingGap } from "../../../internal/test/staging/readClosingGap";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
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
  test("a thing that is taken goes with the partner, and the giver comes back", (): void => {
    const played = playActs({
      // The third arm stands for a member of the giver that opens.
      seconds: 3, bodies: [...both, cube, placeReacher({ id: "member", length: 0.3, at: { x: 3, y: 0, z: 0 } })],
      statements: [AutoMovieMotionExchange.handOver({
        ...offers, answer: { type: "takes", grip: { a: takerTip, b: onPart("cube", "bottom"), hold: OPEN }, closes: null, holds: null, opens: { bends: [{ coordinate: { body: "member", of: "bend" }, value: -30 }], arrives: 0.25 } },
        returns: [{ end: giverTip, target: worldAt(BACK), arrives: 0.7, stance: UNSTATED }],
      })],
    });
    for (const [name, second] of [["gives/offered", 1], ["gives/leaves", 1.3], ["gives/end", 2]] as const) assertNear(played.second(name), second, name);
    for (const second of [1, 1.15, 1.3]) assertNear(distanceOf(played.frame("cube", "middle", second, "left").position, MEETS), 0, `offered at ${second}`);
    for (const second of [0, 0.5, 1, 1.3]) assertNear(distanceOf(played.frame("giver", "tip", second, "left").position, played.frame("cube", "top", second, "left").position), 0, `giver at ${second}`);
    for (const second of [1, 1.3, 2, 3]) assertNear(distanceOf(played.frame("taker", "tip", second).position, played.frame("cube", "bottom", second).position), 0, `partner at ${second}`);
    assertNear(distanceOf(played.frame("giver", "tip", 2).position, BACK), 0, "the giver comes back");
    assertNear(played.value("member", "bend", 1), -80, "the member is closed while the thing is offered", 0.01);
    assertNear(played.value("member", "bend", 1.25), -30, "it is open before the giver lets go", 0.51);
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

  test("two ends meet, stay together through the shake and part", (): void => {
    const played = playActs({
      seconds: 3.5, bodies: both,
      statements: [AutoMovieMotionExchange.handshake({
        id: "greets", from: STAGE_START, arrives: 1, receives: UNSTATED, bearings: [], balanced: [], returns: [],
        offers: { end: giverTip, target: worldAt(MEETS), arrives: 1, stance: UNSTATED },
        answer: {
          type: "shakes", clasp: { a: giverTip, b: takerTip, hold: OPEN }, closes: [], loads: 0.2, dwell: 0.3,
          shake: {
            frames: [giverTip, takerTip], along: { x: 0, y: 1, z: 0 }, amplitude: 0.03, period: 0.4, lasts: 0.8, ramp: 0,
            size: { keys: [{ at: { type: "instant", id: "greets/closed", offset: 0.1 }, value: 1 }, { at: { type: "instant", id: "greets/closed", offset: 0.5 }, value: 0.5 }] },
          },
        },
      })],
    });
    for (const [name, second] of [["greets/contact", 1], ["greets/closed", 1.2], ["greets/shaken", 2], ["greets/leaves", 2.3], ["greets/end", 2.3]] as const) assertNear(played.second(name), second, name);
    for (const second of [1, 1.3, 1.5, 1.9, 2.3]) assertNear(distanceOf(played.frame("giver", "tip", second, "left").position, played.frame("taker", "tip", second, "left").position), 0, `together at ${second}`);
    // A quarter of the period after its begin the shake is at its first turn. One period later it has fallen to half.
    assertNear(played.frame("giver", "tip", 1.3).position.y, MEETS.y + 0.03, "first turn", 0.002);
    assertNear(played.frame("giver", "tip", 1.7).position.y, MEETS.y + 0.015, "third turn", 0.002);
    assertNear(played.frame("giver", "tip", 1.9).position.y, MEETS.y - 0.015, "fourth turn", 0.002);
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

  test("handOver covers grip: null, non-null closes, finite holds, and bearings/balanced", (): void => {
    const finger = placeReacher({ id: "finger", length: 0.4, at: { x: 0.65, y: 0.25, z: 0.6 }, facing: -90, values: { lift: 40, bend: -50 } });
    const bottomClear = { type: "offset" as const, from: onPart("cube", "bottom"), by: { position: { x: 0, y: 0.04, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const played = playActs({
      seconds: 2.2, gravity: 0, bodies: [...both, cube, finger],
      statements: [
        AutoMovieMotionContact.hold({
          id: "external", from: STAGE_START, a: giverTip, b: onPart("cube", "top"), hold: OPEN,
          lasts: { type: "instant", id: "gives/leaves" }, stance: UNSTATED,
        }),
        AutoMovieMotionExchange.handOver({
          ...offers, grip: null,
          bearings: [{ type: "stays", end: onPart("giver"), on: worldAt({ x: 0, y: 0, z: 0 }) }], balanced: [],
          answer: {
            type: "takes", grip: { a: takerTip, b: bottomClear, hold: OPEN },
            closes: {
              on: { bodies: ["cube"] }, depth: 0, opens: [{ coordinate: { body: "finger", of: "bend" }, value: -50 }],
              members: [{ solid: { body: "finger", part: "far" }, by: [{ body: "finger", of: "bend" }], later: 0, spread: 0.5 }],
              parts: null,
            },
            holds: 0.5, opens: null,
          },
          returns: [],
        }),
      ],
    });
    assertNear(played.second("gives/offered"), 1, "offered");
    assertNear(played.second("gives/leaves"), 1.3, "leaves");
    for (const second of [1.1, 1.5, 1.75]) {
      assertNear(distanceOf(played.frame("taker", "tip", second, "left").position, played.frame("cube", "bottom", second, "left").position), 0.04, `taker holds during finite holds at ${second}`);
    }
  });

  test("handshake covers non-empty closes, shake: null, and offers: null", (): void => {
    const played = playActs({
      seconds: 2.5, bodies: both,
      statements: [AutoMovieMotionExchange.handshake({
        id: "clasps", from: STAGE_START, arrives: 0.8, receives: UNSTATED, bearings: [], balanced: [], returns: [],
        offers: null,
        answer: {
          type: "shakes", clasp: { a: giverTip, b: takerTip, hold: OPEN },
          closes: [{
            on: { bodies: ["taker"] }, depth: 0.001, opens: [{ coordinate: { body: "giver", of: "bend" }, value: -80 }],
            members: [{ solid: { body: "giver", part: "far" }, by: [{ body: "giver", of: "bend" }], later: 0, spread: 0.5 }],
            parts: null,
          }],
          loads: 0.15, shake: null, dwell: 0.3,
        },
      })],
    });
    for (const [name, second] of [["clasps/contact", 0.8], ["clasps/closed", 0.95], ["clasps/shaken", 0.95], ["clasps/leaves", 1.25], ["clasps/end", 1.25]] as const) {
      assertNear(played.second(name), second, name);
    }
    const gap = readClosingGap(played, "giver", ["far"], "taker");
    const closed = gap(0.95, 1.25, 18);
    const distances = [0.8, 0.95, 1.1, 1.25].flatMap((second) =>
      (["left", "right"] as const).map((side) => ({
        second, side, apart: distanceOf(played.frame("giver", "tip", second, side).position, played.frame("taker", "tip", second, side).position),
      })),
    );
    assertNear(distanceOf(played.frame("giver", "tip", 1.1, "left").position, played.frame("taker", "tip", 1.1, "left").position), 0, `clasped without shake or offers ${JSON.stringify({ distances, closed })}`);
    for (const { apart } of distances)
      assertNear(apart, 0, JSON.stringify({ distances, closed }));
  });

  test("the same tips stay together through the dwell without closing members", (): void => {
    const played = playActs({
      seconds: 2.5, bodies: both,
      statements: [AutoMovieMotionExchange.handshake({
        id: "clasps", from: STAGE_START, arrives: 0.8, receives: UNSTATED, bearings: [], balanced: [], returns: [],
        offers: null,
        answer: {
          type: "shakes", clasp: { a: giverTip, b: takerTip, hold: OPEN },
          closes: [], loads: 0.15, shake: null, dwell: 0.3,
        },
      })],
    });
    for (const second of [0.8, 0.95, 1.1, 1.25])
      for (const side of ["left", "right"] as const)
        assertNear(distanceOf(played.frame("giver", "tip", second, side).position, played.frame("taker", "tip", second, side).position),
          0, `without a closing member at ${second} ${side}`);
  });
});
