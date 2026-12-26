import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { kneelWays } from "../../../internal/whole-body/kneelWays";
import { AutoMovieMotionKneel } from "./AutoMovieMotionKneel";

const WHO = { from: STAGE_START, body: "a", ground: onPart("ground", "top") } as const;
const TOES = ["leftToePads", "rightToePads"];
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];

/** The frame of the first body that a goal asks for a place. */
const placedOf = (one: IAutoMovieStagingStatement): string | undefined =>
  one.type === "goal" && one.aim.type === "frame" && one.aim.frame.type === "body" ? one.aim.frame.frame : undefined;

test.each(["both", "heels"] as const)("plants the second foot before releasing the first knee from %s", (on): void => {
  const { kneel } = kneelWays({ body: "a", stood: STAGE_START, act: "kneels", ground: onPart("ground", "top") });
  const { contacts, positions } = kneel({
    side: "right", on, rises: true,
    seconds: { step: 0.4, lower: 0.5, settle: 0.3, hold: 0 },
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
    readSupports(AutoMovieMotionKneel.crouch({ ...WHO, id: "crouches", low, seconds: { lowers: 0.6, holds, rises } }), "a");
  const stays = crouch("half", 0, null);
  assert.deepEqual(stays.beats, ["begin", "still", "lowest", "end"]);
  assert.deepEqual(stays.beats.map(stays.sites), [FEET, FEET, FEET, FEET]);
  const rises = crouch("seat", 0.3, 0.7);
  assert.deepEqual(rises.beats, ["begin", "still", "lowest", "kept", "stood", "end"]);
  assert.deepEqual(rises.beats.map(rises.sites), [FEET, TOES, TOES, TOES, FEET, FEET]);
  assert.deepEqual(["lowest", "kept", "stood"].map(rises.delay), [0.6, 0.3, 0.7]);
});

test("the hands lie on the thighs unless a crouch says that they do not", (): void => {
  const palms = (braced?: boolean) => readSupports(AutoMovieMotionKneel.crouch({
    ...WHO, id: "crouches", low: "half", seconds: { lowers: 0.6, holds: 0, rises: null }, ...(braced === undefined ? {} : { braced }),
  }), "a").way.statements.map(placedOf).filter((frame) => frame?.endsWith("Palm"));
  assert.deepEqual(palms(), ["leftPalm", "rightPalm"]);
  assert.deepEqual(palms(true), palms());
  assert.deepEqual(palms(false), []);
});

test("a lean on both knees bends the hips by as much as the trunk leans", (): void => {
  const settled = readSupports(AutoMovieMotionKneel.kneel({
    ...WHO, id: "kneels", side: "right", on: "both", leans: 25, seconds: { step: 0.4, lower: 0.5, settle: 0.3, hold: 0 },
  }), "a").way.statements.flatMap((one) =>
    one.type === "goal" && one.when.type === "moment" && JSON.stringify(one.when.at) === JSON.stringify(at("../settled")) && one.aim.type === "measure" && one.aim.measure.type === "coordinate"
      ? [[one.aim.measure.coordinate.of, one.aim.within]] : []);
  assert.deepEqual(settled.filter(([of]) => typeof of === "string" && of.endsWith("UpperLeg")), ["leftUpperLeg", "rightUpperLeg"].map((of) => [of, { least: 25, most: 25 }]));
});
