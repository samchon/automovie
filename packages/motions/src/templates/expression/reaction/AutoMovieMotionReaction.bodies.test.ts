import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionReaction } from "./AutoMovieMotionReaction";

useStageCompiler();

const GROUND_TOP = onPart("ground", "top");

/** Read the supports at their actual beats, even when a failed solve moved a beat. */
function bearingDetails(played: ReturnType<typeof playActs>): string {
  const parts = ["leftHeel", "leftToePads", "leftKnee", "leftPalm", "seat", "lowerBack", "upperBack", "sternum"];
  const beats = played.motion.instants.flatMap(({ statement: { path }, second }) => {
    if (second === null || path.length !== 2 ||
      !["tipped", "lifts0", "caught0", "seated", "rolls", "supine", "kneels", "braced", "prone"].includes(path[1]!)) return [];
    return (["left", "right"] as const).map((side) => {
      const pose = played.pose("a", second, side);
      return { path, second, side, points: Object.fromEntries(parts.map((name) => [name, pose(name).position])) };
    });
  });
  return JSON.stringify(beats);
}

describe("Reactions of a person: give, stagger, and fall", (): void => {
  test("the hips give along the way of a hit and come back over the feet", (): void => {
    const body = placeAthlete("a", "f-average", "guard");
    const played = playActs({
      bodies: [body],
      statements: [AutoMovieMotionReaction.give({
        id: "flinches", from: STAGE_START, body: "a", how: "flinch", way: { x: 0, z: -1 },
        share: 0.8, chestAngle: 5, side: "right", notices: 0.2, rises: 0.3, holds: 0.2, recovers: 0.4,
      })],
    });
    for (const [name, second] of [["given", 0.5], ["leaves", 0.7], ["end", 1.1]] as const) {
      assertNear(played.second(`flinches/${name}`), second, name);
    }
    assert.ok(played.frame("a", null, 0.5).position.z < played.frame("a", null, 0).position.z - 0.01, "hips give back along way");
    assertNear(played.frame("a", null, 1.1).position.z, played.frame("a", null, 0).position.z, "hips recover at end");
    // The startle is shown at four fifths strength until the hands leave.
    for (const [name, full] of [["jawOpen", 0.4], ["eyeWideLeft", 0.7], ["eyeWideRight", 0.7]] as const) {
      // One multiply and a cubic read at either end of the hold, in shares.
      for (const at of [0.5, 0.7]) assertNear(played.value("a", name, at), 0.8 * full, name, 8 * Number.EPSILON);
      assertNear(played.value("a", name, 1.1), 0, `${name} at rest`, 8 * Number.EPSILON);
    }
  });

  test("a stagger tips, steps after the weight and ends in a stand", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const played = playActs({
      bodies: [body],
      statements: [AutoMovieMotionReaction.stagger({
        id: "staggers", from: STAGE_START, body: "a", notices: 0.2, way: { x: 0, z: -1 },
        steps: [{ side: "right", goes: 0.35 }, { side: "left", goes: 0.45 }],
        tips: 0.25, swings: 0.2, settles: 0.4, tipShare: 0.35, lift: 0.06,
      })],
    }, bearingDetails);
    for (const [name, second] of [["still", 0.2], ["tipped", 0.45], ["lifts0", 0.65], ["caught0", 0.85], ["lifts1", 1.05], ["caught1", 1.25], ["stands", 1.65], ["end", 1.65]] as const) {
      assertNear(played.second(`staggers/${name}`), second, name);
    }
    assert.ok(played.frame("a", "rightSole", 1.65).position.z < played.frame("a", "rightSole", 0).position.z - 0.2, "right foot stepped back");
    assert.ok(played.frame("a", "leftSole", 1.65).position.z < played.frame("a", "leftSole", 0).position.z - 0.25, "left foot stepped back");
  });

  test("a fall onto the back brings the upper back down to the ground", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const back = playActs({
      bodies: [GROUND, body],
      statements: [AutoMovieMotionReaction.fall({
        id: "fallsBack", from: STAGE_START, body: "a", ground: GROUND_TOP, notices: 0.2, onto: "back",
        seated: 0.5, rolls: 0.4, supine: 0.4, rollLean: -45,
      })],
    }, bearingDetails);
    for (const [name, second] of [["still", 0.2], ["seated", 0.7], ["rolls", 1.1], ["supine", 1.5], ["end", 1.5]] as const) {
      assertNear(back.second(`fallsBack/${name}`), second, name);
    }
    assert.ok(back.frame("a", "upperBack", 1.5).position.y < back.frame("a", "upperBack", 0).position.y - 0.8, "upper back reaches ground in back fall");
  });

  test("a fall onto the front brings the chest down to the ground", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const front = playActs({
      bodies: [GROUND, body],
      statements: [AutoMovieMotionReaction.fall({
        id: "fallsFront", from: STAGE_START, body: "a", ground: GROUND_TOP, notices: 0.2, onto: "front",
        kneels: 0.5, braced: 0.4, prone: 0.5, kneelLean: 30, kneelHip: 100, braceLean: 70, braceElbow: 30,
        kneeAhead: 0.2, palmOut: 0.22, palmAhead: 0.55,
      })],
    }, bearingDetails);
    for (const [name, second] of [["still", 0.2], ["kneels", 0.7], ["braced", 1.1], ["prone", 1.6], ["end", 1.6]] as const) {
      assertNear(front.second(`fallsFront/${name}`), second, name);
    }
    assert.ok(front.frame("a", "chest", 1.6).position.y < front.frame("a", "chest", 0).position.y - 0.8, "chest reaches ground in front fall");
  });
});
