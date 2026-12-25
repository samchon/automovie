import type { IAutoMovieFrameReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionMount } from "./AutoMovieMotionMount";

const SEAT: IAutoMovieFrameReference = onPart("horse", "seat");
const STEP: IAutoMovieMotionJoin = { a: onPart("horse", "leftStirrup"), b: onPart("a", "leftToePads") };
const RESTS: IAutoMovieMotionJoin = { a: onPart("horse", "rightStirrup"), b: onPart("a", "rightToePads") };
const HOLDS: readonly IAutoMovieMotionJoin[] = [{ a: onPart("horse", "mane"), b: onPart("a", "leftPalm") }];

/** Finds a nested statement by id along a chain of groups. */
function findStatement(group: IAutoMovieStagingGroup, ...path: readonly string[]): IAutoMovieStagingStatement {
  let current: IAutoMovieStagingStatement = group;
  for (const id of path) {
    assert.ok(current.type === "group", `expected group before ${id}`);
    const next: IAutoMovieStagingStatement | undefined = current.statements.find((statement) => statement.id === id);
    assert.ok(next !== undefined, `missing statement ${id}`);
    current = next;
  }
  return current;
}

describe("Mounting and dismounting astride", (): void => {
  test("rises over a step with open height and a straight standing knee", (): void => {
    const mounted = AutoMovieMotionMount.mount({
      id: "mounts",
      from: STAGE_START,
      body: "a",
      on: SEAT,
      side: "left",
      holds: HOLDS,
      step: STEP,
      rests: RESTS,
    });
    const mountRoot = findStatement(mounted, "way", "goes", "way", "rootAt2");
    assert.ok(mountRoot.type === "goal" && mountRoot.aim.type === "frame");
    assert.deepEqual(mountRoot.aim.in, { type: "aligned", place: STEP.a, attitude: SEAT });
    assert.deepEqual(mountRoot.aim.hold?.x, { type: "held", value: 0 });
    assert.deepEqual(mountRoot.aim.hold?.y, { type: "open" });
    assert.deepEqual(mountRoot.aim.hold?.z, { type: "held", value: 0 });

    const mountKnee = findStatement(mounted, "way", "goes", "way", "bend0At2");
    assert.ok(mountKnee.type === "goal" && mountKnee.aim.type === "measure");
    assert.deepEqual(mountKnee.aim.measure, { type: "coordinate", coordinate: { body: "a", of: "leftLowerLeg", axis: "flexion" } });
    assert.deepEqual(mountKnee.aim.within, { least: 0, most: 0 });

    const dismounted = AutoMovieMotionMount.dismount({
      id: "dismounts",
      from: STAGE_START,
      body: "a",
      on: SEAT,
      side: "left",
      holds: HOLDS,
      step: STEP,
      rests: RESTS,
      onto: ["ground"],
    });
    const dismountRoot = findStatement(dismounted, "way", "goes", "way", "rootAt0");
    assert.ok(dismountRoot.type === "goal" && dismountRoot.aim.type === "frame");
    assert.deepEqual(dismountRoot.aim.in, { type: "aligned", place: STEP.a, attitude: SEAT });
    assert.deepEqual(dismountRoot.aim.hold?.y, { type: "open" });

    const dismountKnee = findStatement(dismounted, "way", "goes", "way", "bend0At0");
    assert.ok(dismountKnee.type === "goal" && dismountKnee.aim.type === "measure");
    assert.deepEqual(dismountKnee.aim.measure, { type: "coordinate", coordinate: { body: "a", of: "leftLowerLeg", axis: "flexion" } });
    assert.deepEqual(dismountKnee.aim.within, { least: 0, most: 0 });
  });

  test("scales seated and landing foot bounds by leg length", (): void => {
    const legBound = {
      type: "bounded",
      least: { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: -0.054 },
      most: { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: 0.054 },
    } as const;

    const mounted = AutoMovieMotionMount.mount({
      id: "mounts",
      from: STAGE_START,
      body: "a",
      on: SEAT,
      side: "left",
      holds: HOLDS,
      step: STEP,
      rests: RESTS,
    });
    const mountWay = findStatement(mounted, "way", "goes", "way");
    assert.ok(mountWay.type === "group");
    const seatedContact = mountWay.statements.find((statement) =>
      statement.type === "relation" && statement.a.type === "body" && statement.a.body === "horse" && statement.a.frame === "seat");
    assert.ok(seatedContact?.type === "relation");
    assert.deepEqual(seatedContact.hold?.x, legBound);
    assert.deepEqual(seatedContact.hold?.z, legBound);

    const dismounted = AutoMovieMotionMount.dismount({
      id: "dismounts",
      from: STAGE_START,
      body: "a",
      on: SEAT,
      side: "left",
      holds: HOLDS,
      step: STEP,
      rests: RESTS,
      onto: ["ground"],
    });
    const dismountWay = findStatement(dismounted, "way", "goes", "way");
    assert.ok(dismountWay.type === "group");
    const landingContact = dismountWay.statements.find((statement) => statement.type === "relation" && statement.a.type === "projected");
    assert.ok(landingContact?.type === "relation");
    assert.deepEqual(landingContact.hold?.x, legBound);
    assert.deepEqual(landingContact.hold?.z, legBound);
  });

  test("keeps the free leg clear of the mount by the stated margin and respects remapped parts", (): void => {
    const body = { id: "bot", names: { rightUpperLeg: "rThigh", rightLowerLeg: "rShin", rightFoot: "rFoot" } } as const;
    const mounted = AutoMovieMotionMount.mount({
      id: "mounts",
      from: STAGE_START,
      body,
      on: SEAT,
      side: "left",
      holds: [{ a: onPart("horse", "mane"), b: onPart(body, "leftPalm") }],
      step: null,
      rests: { a: onPart("horse", "rightStirrup"), b: onPart(body, "rightToePads") },
      clears: 0.14,
    });
    const clear = findStatement(mounted, "way", "clears", "way", "clear");
    assert.ok(clear.type === "meeting");
    assert.deepEqual(clear.law, { type: "clear", margin: 0.14, yields: "a" });
    assert.deepEqual(clear.a, {
      bodies: ["bot"],
      only: [
        { body: "bot", part: "rThigh" },
        { body: "bot", part: "rShin" },
        { body: "bot", part: "rFoot" },
      ],
    });
    assert.deepEqual(clear.b, { bodies: ["horse"] });
  });
});
