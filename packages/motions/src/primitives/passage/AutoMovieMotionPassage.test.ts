import type { IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../internal/statement/UNSTATED";
import { STAGE_LOCATION as location } from "../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { onPart } from "../../internal/test/staging/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { placeWalker } from "../../internal/test/staging/placeWalker";
import { playActs } from "../../internal/test/staging/playActs";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { walkerHips } from "../../internal/test/staging/walkerHips";
import { walkerSteps } from "../../internal/test/staging/walkerSteps";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "./AutoMovieMotionPassage";

const STILL = { x: 0, y: 0, z: 0, w: 1 };
const HEIGHT: number = 0.52;
const STRIDE: number = 0.24;
const STANCE: number = 0.6;
const ground: IAutoMovieStagingBody = placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
const spot = (x: number, z: number): IAutoMovieFrameOffset => ({ type: "offset", from: onPart("ground", "top"), by: { position: { x, y: 0, z }, rotation: STILL } });
const PASSES: number = 3;

/** Where a foot stands, so that the hip passes over it in the middle of its stance. */
const footfall = (hip: IAutoMovieVector3, phase: number, pass: number): number => hip.z + STRIDE * (pass + phase + STANCE / 2);

describe("A body that goes from place to place", (): void => {
  test.each([2, 4, 6])("%d ends take turns at their places while the body goes evenly", (legs): void => {
    const hips: readonly IAutoMovieVector3[] = walkerHips(legs);
    const { steps, seconds } = walkerSteps({ legs, height: HEIGHT, stride: STRIDE, passes: PASSES });
    const played = playActs({
      seconds, bodies: [ground, placeWalker({ id: "walker", legs, height: HEIGHT, speed: STRIDE })],
      statements: [AutoMovieMotionPassage.steps({ ...steps, id: "goes", location, from: STAGE_START })],
    });
    // Three passes, and the last end runs later than they do by its phase.
    assertNear(played.second("goes/end"), 3 + (legs - 1) / legs, "end");
    for (const second of [0, 0.7, 1.4, 2.3]) assertNear(played.frame("walker", null, second).position.z, STRIDE * second, `trunk at ${second}`, 0.003);
    hips.forEach((hip, leg): void => {
      for (let pass = 0; pass < PASSES; pass++) {
        for (const share of [0.02, 0.3, 0.58]) {
          const second: number = pass + leg / legs + share;
          assertNear(distanceOf(played.frame("walker", `foot${leg}`, second).position, { x: hip.x, y: 0, z: footfall(hip, leg / legs, pass) }), 0, `foot ${leg} at ${second}`);
        }
        const swing: number = pass + leg / legs + 0.8;
        if (swing < 2.4) assert.ok(played.frame("walker", `foot${leg}`, swing).position.y > 0.005, `foot ${leg} drags at ${swing}`);
      }
    });
  });

  test("a stand that begins late in a pass lasts into the next one", (): void => {
    const place: IAutoMovieVector3 = { x: 0, y: 0.6, z: 0.65 };
    const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { ...place, y: 0.3 } });
    const played = playActs({
      seconds: 3.5, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionPassage.steps({
        id: "taps", location, from: STAGE_START, period: { least: 1, most: 1 }, count: 3, balanced: [], shift: null, beside: [], carrier: null,
        ends: [{
          id: "tip", phase: 0, limb: null, hangs: true,
          contacts: [{
            a: onPart("table", "top"), b: onPart("arm", "tip"), from: 0.8, to: 1.2, begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 },
            hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          }],
        }],
      })],
    });
    assertNear(played.second("taps/end"), 3, "end");
    for (const second of [0.8, 1, 1.19, 1.8, 2, 2.19, 2.8, 2.99]) assertNear(distanceOf(played.frame("arm", "tip", second).position, place), 0, `tip at ${second}`);
    for (const second of [1.5, 2.5]) assert.ok(played.frame("arm", "tip", second).position.y > place.y + 0.005, `the tip is lifted at ${second}`);
  });

  test("parts go through their positions and touches in every pass, each from its own phase", (): void => {
    const place: IAutoMovieVector3 = { x: 0, y: 0.6, z: 0.65 };
    const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { ...place, y: 0.3 } });
    const bend = (value: number) => [{ coordinate: { body: "other", of: "bend" }, value }];
    const turn = (share: number, value: number) => ({ share, values: [{ of: "turn", value }] as const });
    const played = playActs({
      seconds: 2.6, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "other", length: 0.3, at: { x: 3, y: 0, z: 0 } })],
      statements: [AutoMovieMotionPassage.repeat({
        id: "works", location, from: STAGE_START, period: { least: 1, most: 1 }, count: 2,
        parts: [
          {
            id: "taps", phase: 0, positions: [], joints: [],
            contacts: [{
              a: onPart("table", "top"), b: onPart("arm", "tip"), from: 0.4, to: 0.6, sets: 1, begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 },
              hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
            }],
          },
          {
            id: "nods", phase: 0.25, contacts: [],
            positions: [{ name: "low", share: 0.3, until: 0.5, root: null, named: [], bends: bend(-30) }, { name: "high", share: 1, root: null, named: [], bends: bend(-80) }],
            joints: [{ body: "other", pace: { type: "keyed" }, keys: [turn(0, 0), turn(0.5, 20), turn(1, 0)] }],
          },
        ],
      })],
    });
    assertNear(played.second("works/end"), 2.25, "end");
    for (const pass of [0, 1]) {
      assertNear(played.second(`works/way/low${pass}`), pass + 0.55, `low of pass ${pass}`);
      assertNear(played.second(`works/way/high${pass}`), pass + 1.25, `high of pass ${pass}`);
      for (const share of [0.4, 0.5, 0.59]) assertNear(distanceOf(played.frame("arm", "tip", pass + share).position, place), 0, `touch at ${pass + share}`);
      for (const share of [0.55, 0.65, 0.75]) assertNear(played.value("other", "bend", pass + share), -30, `low at ${pass + share}`, 0.51);
      assertNear(played.value("other", "bend", pass + 1.25), -80, `high after pass ${pass}`, 0.51);
      assertNear(played.value("other", "turn", pass + 0.75), 20, `joint in pass ${pass}`, 0.1);
    }
    assert.ok(played.frame("arm", "tip", 1).position.y > place.y + 0.005, "it is lifted between the passes");
  });

  test("an end that hangs sets out with the act, and later where it let go", (): void => {
    const place: IAutoMovieVector3 = { x: 0, y: 0.6, z: 0.65 };
    const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { ...place, y: 0.3 } });
    const played = playActs({
      seconds: 2.6, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionPassage.steps({
        id: "taps", location, from: { ...STAGE_START, offset: 0.6 }, period: { least: 1, most: 1 }, count: 2, balanced: [], shift: null, beside: [], carrier: null,
        ends: [{
          id: "tip", phase: 0, limb: null, hangs: true,
          contacts: [{
            a: onPart("table", "top"), b: onPart("arm", "tip"), from: 0.5, to: 0.7, begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 },
            hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          }],
        }],
      })],
    });
    const tip = (second: number): IAutoMovieVector3 => played.frame("arm", "tip", second).position;
    for (const second of [0.2, 0.4, 0.6]) assertNear(distanceOf(tip(second), tip(0)), 0, `it waits at ${second}`, 1e-6);
    assert.ok(distanceOf(tip(0.85), tip(0)) > 0.02, "it is on its way in the middle of the first swing");
    for (const second of [1.1, 1.2, 1.29, 2.1, 2.2, 2.29]) assertNear(distanceOf(tip(second), place), 0, `tip at ${second}`);
    assert.ok(tip(1.7).y > place.y + 0.005, "it is lifted in the middle of the second swing");
  });

  test("a limb comes to its values over a ramp and has them in every pass", (): void => {
    // The tip meets the table in the pose that the arm has but for its turn, so the contact corrects nothing.
    const { y, z } = reacherTip(0.5, { turn: 20, lift: 40, bend: -80 });
    const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.6, y: y / 2, z: 0.2 }, mass: null, at: { x: 0, y: y / 2, z } });
    const values = [{ of: "turn", value: 20 }] as const;
    const played = playActs({
      seconds: 3, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionPassage.steps({
        id: "taps", location, from: STAGE_START, period: { least: 1, most: 1 }, count: 3, balanced: [], shift: null, beside: [], carrier: null,
        ends: [{
          id: "tip", phase: 0, hangs: true, limb: { body: "arm", pace: { type: "keyed" }, ramp: 0.3, keys: [{ share: 0, values }, { share: 1, values }] },
          contacts: [{
            a: onPart("table", "top"), b: onPart("arm", "tip"), from: 0.5, to: 0.7, begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 },
            // The place across is open, so nothing but the base says how far the arm is turned.
            hold: { x: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          }],
        }],
      })],
    });
    assertNear(played.value("arm", "turn", 0), 0, "it begins where it was", 0.01);
    for (const second of [0.3, 0.6, 1.6, 2.6]) assertNear(played.value("arm", "turn", second), 20, `turn at ${second}`, 1);
  });

  test("the time in the air gives the height of a jump", (): void => {
    const hips: readonly IAutoMovieVector3[] = walkerHips(4);
    const feet = (z: number) => hips.map((hip, leg) => ({ a: spot(hip.x, hip.z + z), b: onPart("walker", `foot${leg}`) }));
    const at = (y: number, z: number) => ({ frame: onPart("walker"), in: { type: "world" as const }, place: { x: 0, y, z }, facing: 0, spread: { distance: 0.01, angle: 1 } });
    const played = playActs({
      seconds: 2, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [AutoMovieMotionPassage.jump({
        id: "jumps", location, from: STAGE_START, leaves: feet(0), lands: feet(0.3), crouches: 0.4, pushes: 0.25, flies: 0.4, lasts: null,
        low: { ...UNSTATED, root: at(0.4, 0) }, air: { ...UNSTATED, share: 0.3 }, turns: null,
      })],
    });
    assertNear(played.second("jumps/air"), 0.77, "the pose in the air");
    assertNear(played.second("jumps/leave"), 0.65, "leave");
    assertNear(played.second("jumps/land"), 1.05, "land");
    assertNear(played.frame("walker", null, 0.4).position.y, 0.4, "low", 0.011);
    const leave: IAutoMovieVector3 = played.frame("walker", null, 0.65).position;
    const land: IAutoMovieVector3 = played.frame("walker", null, 1.05).position;
    // All mass is in the trunk, so its middle flies on a parabola.
    for (const share of [0.25, 0.5, 0.75]) {
      const { y } = played.frame("walker", null, 0.65 + 0.4 * share).position;
      assertNear(y, leave.y + share * (land.y - leave.y) + (9.81 * 0.4 ** 2 * share * (1 - share)) / 2, `height at ${share}`);
    }
    feet(0.3).forEach((_, leg): void => {
      const hip: IAutoMovieVector3 | undefined = hips[leg];
      assert.ok(hip);
      for (const second of [1.05, 1.5, 2]) assertNear(distanceOf(played.frame("walker", `foot${leg}`, second).position, { x: hip.x, y: 0, z: hip.z + 0.3 }), 0, `foot ${leg} at ${second}`);
    });
  });

  test("a course flies wherever nothing bears the body, and has its poses at the named beats", (): void => {
    const hips: readonly IAutoMovieVector3[] = walkerHips(4);
    const stands = (z: number, from: string, to: string | null, sets: string | null) =>
      hips.map((hip, leg) => ({ a: spot(hip.x, hip.z + z), b: onPart("walker", `foot${leg}`), from, to, sets }));
    const low = (z: number) => ({ frame: onPart("walker"), in: { type: "world" as const }, place: { x: 0, y: 0.4, z }, facing: 0, spread: { distance: 0.01, angle: 1 } });
    const beat = (name: string, arrives: number) => ({ name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [] });
    const played = playActs({
      seconds: 2.4, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [AutoMovieMotionPassage.course({
        id: "hops", location, from: STAGE_START, balanced: [{ bodies: ["walker"], from: "begin", to: "crouched" }],
        contacts: [...stands(0, "begin", "leaves", null), ...stands(0.15, "lands", "leaves again", "leaves"), ...stands(0.3, "lands again", null, "leaves again")],
        beats: [
          { ...beat("crouched", 0.4), root: low(0), sets: "begin" }, beat("leaves", 0.25), beat("lands", 0.3),
          { ...beat("crouched again", 0.3), root: low(0.15), sets: "lands" }, beat("leaves again", 0.25), beat("lands again", 0.3), beat("stands", 0.4),
        ],
      })],
    });
    const seconds = { crouched: 0.4, leaves: 0.65, lands: 0.95, "crouched again": 1.25, "leaves again": 1.5, "lands again": 1.8, stands: 2.2, end: 2.2 };
    for (const [name, second] of Object.entries(seconds)) assertNear(played.second(`hops/${name}`), second, name);
    for (const second of [0.4, 1.25]) assertNear(played.frame("walker", null, second).position.y, 0.4, `low at ${second}`, 0.011);
    for (const from of [0.65, 1.5]) {
      const [leave, middle, land] = [from, from + 0.15, from + 0.3].map((second) => played.frame("walker", null, second).position);
      assertNear(middle!.y, (leave!.y + land!.y) / 2 + (9.81 * 0.3 ** 2) / 8, `height of the flight from ${from}`);
    }
    hips.forEach((hip, leg): void => {
      for (const [second, z] of [[0.3, 0], [0.95, 0.15], [1.4, 0.15], [1.8, 0.3], [2.4, 0.3]] as const)
        assertNear(distanceOf(played.frame("walker", `foot${leg}`, second).position, { x: hip.x, y: 0, z: hip.z + z }), 0, `foot ${leg} at ${second}`);
    });
  });

  test("a body that is to jump stands still until the act begins", (): void => {
    const [first, ...others] = walkerHips(4).map((hip, leg) => ({ a: spot(hip.x, hip.z), b: onPart("walker", `foot${leg}`) }));
    assert.ok(first);
    const played = playActs({
      seconds: 1.6, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [
        AutoMovieMotionContact.bear({ id: "stands", location, from: STAGE_START, ends: [first, ...others], lasts: 0.6, balanced: [], pose: UNSTATED }),
        AutoMovieMotionPassage.jump({
          id: "jumps", location, from: { type: "instant", id: "stands/end" }, leaves: [first, ...others], lands: [first, ...others], crouches: 0.4, pushes: 0.25, flies: 0.2, lasts: null,
          low: { ...UNSTATED, root: { frame: onPart("walker"), in: { type: "world" }, place: { x: 0, y: 0.4, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 } } },
          air: { ...UNSTATED, share: 0.5 }, turns: null,
        }),
      ],
    });
    for (const second of [0.2, 0.4, 0.6]) assertNear(played.frame("walker", null, second).position.y, HEIGHT, `it stands at ${second}`, 1e-6);
    assertNear(played.frame("walker", null, 1).position.y, 0.4, "low", 0.011);
  });

  // The feet state that all their turns are open. A hold of the author counts in place of that.
  test.each<[string, { readonly hold?: IAutoMovieDirections }]>([
    ["what its feet state", {}],
    ["a stated hold", { hold: { turnX: { type: "open" }, turnZ: { type: "open" } } }],
  ])("a body turns on its ends without a step, by %s", (_, held): void => {
    const hips: readonly IAutoMovieVector3[] = walkerHips(4);
    const played = playActs({
      seconds: 1, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: HEIGHT, speed: 0 })],
      statements: [AutoMovieMotionPassage.turn({
        id: "turns", location, from: STAGE_START, arrives: 1, balanced: ["walker"], pivots: hips.map((hip, leg) => ({ a: spot(hip.x, hip.z), b: onPart("walker", `foot${leg}`), ...held })),
        faces: { frame: onPart("walker"), in: { type: "world" }, facing: 12, spread: { distance: 0.01, angle: 0.5 } },
      })],
    });
    const { rotation } = played.frame("walker", null, 1, "left");
    assertNear((2 * Math.atan2(rotation.y, rotation.w) * 180) / Math.PI, 12, "facing", 0.51);
    hips.forEach((hip, leg): void => {
      for (const second of [0.3, 0.6, 1]) assertNear(distanceOf(played.frame("walker", `foot${leg}`, second, "left").position, { x: hip.x, y: 0, z: hip.z }), 0, `foot ${leg} at ${second}`);
    });
  });

  test("what sits on a carrier goes with it", (): void => {
    const played = playActs({
      seconds: 2,
      bodies: [
        placeBox({ id: "cart", half: { x: 0.3, y: 0.1, z: 0.4 }, mass: 30, at: { x: 0, y: 0.1, z: 0 } }),
        placeBox({ id: "rider", half: { x: 0.1, y: 0.2, z: 0.1 }, mass: 5, at: { x: 0, y: 0.4, z: 0 } }),
      ],
      statements: [AutoMovieMotionPassage.ride({
        id: "rides", location, from: STAGE_START, seats: [{ a: onPart("cart", "top"), b: onPart("rider", "bottom") }], lasts: null, balanced: [], pose: UNSTATED,
        carrier: {
          pace: { type: "eased" },
          // The way leads aside by half of what it leads ahead, and the cart keeps facing ahead.
          course: { type: "points", frame: onPart("cart"), in: { type: "world" }, points: [{ place: { x: 0.5, y: 0.1, z: 1 } }], attitude: { type: "along", axis: { x: Math.sqrt(0.2), y: 0, z: Math.sqrt(0.8) }, upright: { x: 0, y: 1, z: 0 } } },
        },
      })],
    });
    assertNear(distanceOf(played.frame("cart", null, 2).position, { x: 0.5, y: 0.1, z: 1 }), 0, "cart");
    for (const second of [0, 0.6, 1.2, 2]) {
      const { x, y, z } = played.frame("cart", null, second).position;
      assertNear(distanceOf(played.frame("rider", null, second).position, { x, y: y + 0.3, z }), 0, `rider at ${second}`);
    }
  });
});
