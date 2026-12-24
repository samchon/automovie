import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanSport as Sport } from "./AutoMovieMotionHumanSport";

// The joint origins stand for synthetic marks in this binding test only.
const start = {
  front: "left", hold: 1, line: { type: "root" },
  frontStep: 1, rearStep: 2, raise: 3,
  marks: { trunk: { pitch: 60 } }, set: { trunk: { pitch: 40 } },
  landmarks: {
    frontHip: [{ bone: "leftUpperLeg" }], frontKnee: [{ bone: "leftLowerLeg" }],
    frontAnkle: [{ bone: "leftFoot" }], frontShoulder: [{ bone: "leftUpperArm" }],
    rearHip: [{ bone: "rightUpperLeg" }], rearKnee: [{ bone: "rightLowerLeg" }],
    rearAnkle: [{ bone: "rightFoot" }],
  },
} as const;

/** What a stated time leaves after its first part. */
const rest = <Of>(of: Of, lead: number) => ({ type: "split", exact: true, take: "rest", of, lead }) as const;

test("the track setup places both feet from the performer's measured leg shares and holds through the gun", () => {
  const play = Sport.athletics(start);
  const support = play.binding?.operands?.blocks;
  assert.ok(support?.type === "support");
  const [, front, rear] = support.props.contacts ?? [];
  assert.ok(
    front?.target !== undefined &&
    "type" in front.target &&
    front.target.type === "proportional" &&
    rear?.target !== undefined &&
    "type" in rear.target &&
    rear.target.type === "proportional",
  );
  assert.deepEqual(front.target.z?.shares, { thigh: -0.6, shank: -0.6 });
  assert.deepEqual(rear.target.z?.shares, { thigh: -1.05, shank: -1.05 });
  assert.deepEqual(support.props.keys?.[1]?.angles?.map(({ degrees }) => degrees), [
    { type: "exact", value: 90 },
    { type: "range", minimum: 106, maximum: 128 },
    { type: "range", minimum: 37, maximum: 49 },
  ]);
  assert.deepEqual(play.binding?.timing?.names, { end: "gun" });
});

test("an author's own block setting moves both feet and opens the angles of the set", () => {
  const play = Sport.athletics({
    ...start, setting: {
      front: 0.5, rear: 0.75, frontKnee: { type: "range", minimum: 80, maximum: 85 },
      rearKnee: { type: "exact", value: 110 }, frontHip: { type: "exact", value: 45 },
    },
  });
  const support = play.binding?.operands?.blocks;
  assert.ok(support?.type === "support");
  const behind = (support.props.contacts ?? []).slice(1, 3).map(({ target }) =>
    target !== undefined && "type" in target && target.type === "proportional" ? target.z?.shares : undefined);
  assert.deepEqual(behind, [{ thigh: -0.5, shank: -0.5 }, { thigh: -0.75, shank: -0.75 }]);
  assert.deepEqual(support.props.keys?.[1]?.angles?.map(({ degrees }) => degrees), [
    { type: "range", minimum: 80, maximum: 85 }, { type: "exact", value: 110 }, { type: "exact", value: 45 },
  ]);
});

test("a drive releases both hands before the rear pedal and the front pedal last", () => {
  const play = Sport.athletics({
    ...start, on: "blocks", drive: 0.5, reaction: 0.125, rearOff: 0.375, exit: "entered",
  });
  const support = play.binding?.operands?.blocks;
  assert.ok(support?.type === "support");
  const contacts = support.props.contacts ?? [];
  assert.deepEqual(contacts.slice(1).map(({ end }) => end),
    ["end", "rearBlockOff", "release", "release"]);
  assert.deepEqual(contacts[1]?.target, { type: "site", entity: "blocks", site: "front" });
  assert.deepEqual(play.binding?.timing?.phases.slice(-3).map(({ length }) => length),
    [0.125, rest(0.375, 0.125), rest(0.5, 0.375)]);
  assert.deepEqual(play.binding?.timing?.names, { end: "blockExit" });
});
