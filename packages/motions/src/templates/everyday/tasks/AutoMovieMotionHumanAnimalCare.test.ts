import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanAnimalCare as Care } from "./AutoMovieMotionHumanAnimalCare";

const operations = (play: IAutoMovieMotionHumanPlay) => Object.values(play.binding?.groups ?? {}).flat();

const place = (x: number, y: number, z: number) => ({
  type: "world", transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
} as const);

const COAT = {
  frame: { type: "root", entity: "cat" }, along: [{ x: 0, y: 0.25, z: 0.1 }, { x: 0, y: 0.25, z: -0.1 }], over: [{ x: 0, y: 0.32, z: 0 }],
} as const satisfies Care.ICoat;

const pet = (posture: Care.IPosture, strokes: number) => Care.feedAndPetCompanion({
  type: "pet", hand: "left", posture, coat: COAT, strokes, withdraw: 0.8, pace: { along: 1, over: 0.5 },
});

test("the palm bears on the coat along each stroke and is clear of it on the way back", () => {
  const arm = operations(pet({ type: "stoop" }, 2)).find((part) => part.type === "reachArm");
  assert.ok(arm?.type === "reachArm");
  const traces = arm.props.stages.map((stage) => {
    assert.ok(stage.type === "trace" && stage.path.type === "polyline");
    return [stage.start, stage.end, stage.contact === undefined, stage.path.points];
  });
  assert.deepEqual(traces, [
    ["petting1", "stroked1", false, COAT.along],
    ["stroked1", "petting2", true, [COAT.along[1], ...COAT.over, COAT.along[0]]],
    ["petting2", "stroked2", false, COAT.along],
  ]);
});

test("a stoop bends no more than the reach asks, and a crouch as far as it says", () => {
  const trunk = (posture: Care.IPosture) => operations(pet(posture, 1)).filter(({ type }) => type.startsWith("trunk"));
  const [lean, ...others] = trunk({ type: "stoop" });
  assert.equal(others.length, 0);
  assert.ok(lean?.type === "trunkLean");
  assert.equal(lean.props.angle, undefined);
  // Both ends of the stroke stay within reach.
  assert.deepEqual(
    lean.props.within?.map(({ target }) => target.type === "offset" ? target.transform.position : undefined), COAT.along,
  );
  const [crouch] = trunk({ type: "crouch", knees: 90, pitch: 20 });
  assert.ok(crouch?.type === "trunkCrouch");
  assert.deepEqual(crouch.props.depth, { type: "knee", degrees: 90 });
});

test("someone on the knees or on a chair stays there", () => {
  assert.equal(pet({ type: "kneel" }, 1).binding?.operands?.support?.type, "kneel");
  const { law } = pet({ type: "seated" }, 1);
  assert.ok(law.type === "human" && law.base.type === "entered");
  assert.equal(law.base.props.require?.base, "seated");
});

test("the knees bend from the last place of the way to the floor and straighten after the bowl is down", () => {
  const play = Care.feedAndPetCompanion({
    type: "feed", bowl: "bowl", hand: "right", floor: { type: "rest", on: place(0.3, 0, 0.2) }, bend: { knees: 100, pitch: 30 },
    food: {
      type: "scoop", scoop: "scoop", hand: "right", way: 0.6, withdraw: 0.4, rest: { type: "rest", on: place(0.2, 0.9, 0.5) },
      strokes: [{ name: "sunk", cup: place(0, 1, 0.5), seconds: 0.5 }, { name: "tipped", cup: place(0.2, 1, 0.5), seconds: 0.6, hold: 0.4 }],
    },
    carry: [{ name: "lifted", bowl: place(0, 1, 0.4), seconds: 0.5 }, { name: "aside", bowl: place(0.3, 0.7, 0.2), seconds: 0.5 }],
    seconds: { lower: 1, rise: 0.9 },
  });
  const crouch = operations(play).find((part) => part.type === "trunkCrouch");
  assert.ok(crouch?.type === "trunkCrouch");
  assert.equal(crouch.props.start, "aside");
  assert.deepEqual([crouch.props.rise, crouch.props.fall], [{ start: "aside", end: "bowlPlaced" }, { start: "bowlPlaced", end: "end" }]);
  // The scoop is back before the hand goes for the bowl.
  assert.deepEqual(
    operations(play).flatMap((part) => part.type === "gripOn" ? [[part.props.target, part.props.start, part.props.release]] : []),
    [
      [{ type: "site", entity: "scoop", site: "grip" }, "start", "foodPlaced"],
      [{ type: "site", entity: "bowl", site: "rimGrip" }, "served", "bowlPlaced"],
    ],
  );
});

test("the bent middle finger goes to and fro on the spot as often as asked", () => {
  const arm = operations(Care.feedAndPetCompanion({
    type: "scratch", hand: "right", posture: { type: "crouch", knees: 90, pitch: 20 }, spot: { from: place(0, 0.5, 0.4), to: place(0.03, 0.5, 0.4) },
    repeat: { count: 5, cycle: 0.3 }, withdraw: 0.6,
  })).find((part) => part.type === "reachArm");
  assert.ok(arm?.type === "reachArm");
  const stroke = arm.props.stages.find((stage) => stage.type === "stroke");
  assert.ok(stroke?.type === "stroke" && stroke.stroke.type === "between");
  assert.deepEqual([stroke.count, stroke.stroke.from.align, stroke.stroke.to.align], [5, "contact", "contact"]);
  assert.deepEqual(stroke.stroke.from.effector, { type: "hand", side: "right", surface: "middlePad" });
});
