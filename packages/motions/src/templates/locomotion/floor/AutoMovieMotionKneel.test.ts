import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { kneelWays } from "../../../internal/whole-body/kneelWays";
import { AutoMovieMotionKneel } from "./AutoMovieMotionKneel";

const WHO = { from: STAGE_START, body: "a", ground: onPart("ground", "top"), still: 0.3 } as const;
/** What a kneel states besides its seconds: upright, with the hands on the thighs, down to stay. */
const STAYS = { leans: 0, braced: true, rises: false } as const;
const { SHIFTS } = AutoMovieMotionKneel;
const TOES = ["leftToePads", "rightToePads"];
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];

test("the authored shifts follow the second knee both down and up", () => {
  const read = readSupports(AutoMovieMotionKneel.kneel({
    ...WHO, ...STAYS, id: "kneels", side: "right", on: "both", rises: true, still: 0.21,
    seconds: { step: 0.4, lower: 0.5, settle: 0.3, hold: 0.6, load: 0.4, follows: 0.12, rest: 0.42 },
  }), "a");
  assert.deepEqual(["still", "load", "shifts", "passes", "second", "shiftsUp", "passesUp", "plants", "rest"].map(read.delay),
    [0.21, 0.4, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.42]);
});

test("a crouch can state its own angles and choose whether the heels rise", () => {
  const crouch = (low: AutoMovieMotionKneel.ICrouch["low"]) => AutoMovieMotionKneel.crouch({
    ...WHO, id: "dips", low, braced: true, seconds: { lowers: 0.6, holds: 0.3, rises: 0.7 },
  });
  assert.deepEqual(crouch({ knee: 75, leans: 45, flat: true }), crouch("half"));
  const custom = readSupports(crouch({ knee: 95, leans: 32, flat: false }), "a");
  assert.deepEqual(custom.sites("lowest"), TOES);
});

test.each(["half", "deep"] as const)("a %s crouch holds every support in the declared deck frame, including the returning heels", (low) => {
  const ground = onPart("lift", "deck");
  const { way } = readSupports(AutoMovieMotionKneel.crouch({
    ...WHO, ground, id: "dips", low, braced: true, seconds: { lowers: 0.6, holds: 0.3, rises: 0.7 },
  }), "a");
  const feet = way.statements.filter((one) => one.type === "relation" && one.b.type === "offset" &&
    one.b.from.type === "body" && FEET.includes(one.b.from.frame ?? ""));
  assert.equal(feet.length, low === "half" ? 4 : 6);
  for (const contact of feet) {
    assert.ok(contact.type === "relation");
    assert.deepEqual(contact.a, ground);
    assert.deepEqual(contact.hold?.x, { type: "kept", at: STAGE_START });
    assert.deepEqual(contact.hold?.z, { type: "kept", at: STAGE_START });
    assert.deepEqual(contact.hold?.y, { type: "held", value: 0 });
  }
});

/** The frame of the first body that a goal asks for a place. */
const placedOf = (one: IAutoMovieStagingStatement): string | undefined =>
  one.type === "goal" && one.aim.type === "frame" && one.aim.frame.type === "body" ? one.aim.frame.frame : undefined;

test.each(["both", "heels"] as const)("plants the second foot before releasing the first knee from %s", (on): void => {
  const { kneel } = kneelWays({ body: "a", stood: STAGE_START, ground: onPart("ground", "top") });
  const { contacts, positions } = kneel({
    ...STAYS, side: "right", on, rises: true,
    seconds: { ...SHIFTS, step: 0.4, lower: 0.5, settle: 0.3, hold: 0 },
  });
  const beats = positions.map(({ name }) => name);
  assert.deepEqual(beats.slice(beats.indexOf("settled")), ["settled", "shiftsUp", "passesUp", "plants", "up", "returns", "home", "rest"]);
  const spans = (frame: string) => contacts
    .filter(({ b }) => b.type === "body" && b.frame === frame)
    .map(({ from, to }) => [from, to]);
  assert.deepEqual(spans("rightKnee"), [["down", "plants"]]);
  assert.deepEqual(spans("leftKnee"), [["second", "shiftsUp"]]);
  assert.deepEqual(spans("leftHeel"), [["begin", "shifts"], ["plants", null]]);
  assert.deepEqual(spans("leftToePads"), [["begin", "shifts"], ["second", "shiftsUp"], ["plants", null]]);
  assert.deepEqual(spans("rightHeel"), [["begin", "load"], ["home", null]]);
});

test("a crouch has a beat for its rest and its rise only where they are asked for, and a low one lifts its heels", (): void => {
  const crouch = (low: "half" | "seat", holds: number, rises: number | null) =>
    readSupports(AutoMovieMotionKneel.crouch({ ...WHO, id: "crouches", low, braced: true, seconds: { lowers: 0.6, holds, rises } }), "a");
  const stays = crouch("half", 0, null);
  assert.deepEqual(stays.beats, ["begin", "still", "lowest", "end"]);
  assert.deepEqual(stays.beats.map(stays.sites), [FEET, FEET, FEET, FEET]);
  const rises = crouch("seat", 0.3, 0.7);
  assert.deepEqual(rises.beats, ["begin", "still", "lowest", "kept", "stood", "end"]);
  assert.deepEqual(rises.beats.map(rises.sites), [FEET, TOES, TOES, TOES, FEET, FEET]);
  assert.deepEqual(["lowest", "kept", "stood"].map(rises.delay), [0.6, 0.3, 0.7]);
});

test("a slower step back brings the knee and all that follows it later", (): void => {
  const ids = ["load", "out", "back", "down", "second", "settled", "end"];
  const timed = (step: number): readonly number[] =>
    ids.map(secondsOf(AutoMovieMotionKneel.kneel({
      ...WHO, ...STAYS, id: "kneels", side: "right", on: "both", seconds: { ...SHIFTS, step, lower: 0.5, settle: 0.3, hold: 0.6 },
    })));
  const near = (seconds: readonly number[], expected: readonly number[]): void => {
    for (const [index, second] of expected.entries()) assertNear(seconds[index]!, second, ids[index]!, 1e-9);
  };
  // It stands for 0.3 s and loads for as long. The second knee takes 0.6 s behind the first one.
  near(timed(0.4), [0.6, 0.8, 1, 1.5, 2.1, 2.4, 3]);
  near(timed(0.8), [0.6, 1, 1.4, 1.9, 2.5, 2.8, 3.4]);
});

test("the hands lie on the thighs only where a crouch is braced", (): void => {
  const palms = (braced: boolean) => readSupports(AutoMovieMotionKneel.crouch({
    ...WHO, id: "crouches", low: "half", braced, seconds: { lowers: 0.6, holds: 0, rises: null },
  }), "a").way.statements.map(placedOf).filter((frame) => frame?.endsWith("Palm"));
  assert.deepEqual(palms(true), ["leftPalm", "rightPalm"]);
  assert.deepEqual(palms(false), []);
});

test("a lean on both knees bends the hips by as much as the trunk leans", (): void => {
  const settled = readSupports(AutoMovieMotionKneel.kneel({
    ...WHO, ...STAYS, id: "kneels", side: "right", on: "both", leans: 25, seconds: { ...SHIFTS, step: 0.4, lower: 0.5, settle: 0.3, hold: 0 },
  }), "a").way.statements.flatMap((one) =>
    one.type === "goal" && one.when.type === "moment" && JSON.stringify(one.when.at) === JSON.stringify(at("@Passage/settled")) && one.aim.type === "measure" && one.aim.measure.type === "coordinate"
      ? [[one.aim.measure.coordinate.of, one.aim.within]] : []);
  assert.deepEqual(settled.filter(([of]) => typeof of === "string" && of.endsWith("UpperLeg")), ["leftUpperLeg", "rightUpperLeg"].map((of) => [of, { least: 25, most: 25 }]));
});
