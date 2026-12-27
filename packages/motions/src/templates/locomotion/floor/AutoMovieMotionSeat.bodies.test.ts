import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionSeat } from "./AutoMovieMotionSeat";

useStageCompiler();

describe("Sitting down and rising from a seat", (): void => {
  test.each([0.42, 0.5])("a person sits down on a seat of %d m, leaning ahead, and rises from it", (seatHeight): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const stool = placeBox({ id: "stool", half: { x: 0.25, y: seatHeight / 2, z: 0.25 }, mass: null, at: { x: 0, y: seatHeight / 2, z: -0.3 } });
    const played = playActs({
      bodies: [GROUND, body, stool],
      statements: [
        AutoMovieMotionSeat.sit({ id: "sits", from: STAGE_START, until: { type: "instant", id: "rises/begin" }, body: "a", on: onPart("stool", "top"), seconds: 1.2, leans: 0.08 }),
        AutoMovieMotionSeat.rise({ id: "rises", from: { type: "instant", id: "sits/end" }, body: "a", on: onPart("stool", "top"), seconds: 1.0, leans: 0.08 }),
      ],
    });
    assertNear(played.second("sits/lowers"), 0.55 * 1.2, "sits lowers");
    assertNear(played.second("sits/sits"), 1.2, "sits arrives");
    assertNear(played.second("rises/gathers"), 1.2 + 0.35, "rises gathers");
    assertNear(played.second("rises/rises"), 1.2 + 0.65, "rises rises");
    assertNear(played.second("rises/stands"), 2.2, "rises stands");
    assertNear(played.frame("a", "seat", 1.2).position.y, seatHeight, "seat rests at stool height", 0.03);
    assert.ok(played.frame("a", "chest", 1.2).position.z > played.frame("a", null, 1.2).position.z + 0.02, "leans brings chest ahead of hips");
    assertNear(played.frame("a", null, 2.2).position.y, played.frame("a", null, 0).position.y, "rises back to standing height", 0.04);
    assertNear(distanceOf(played.frame("a", null, 1.2, "left").position, played.frame("a", null, 1.2).position), 0, "it rises from where it sat", 0.005);
  });

  test("a person who is stopped on the way to a seat does not rest on it", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const stool = placeBox({ id: "stool", half: { x: 0.25, y: 0.22, z: 0.25 }, mass: null, at: { x: 0, y: 0.22, z: -0.3 } });
    const played = playActs({
      seconds: 1.6, bodies: [GROUND, body, stool],
      statements: [AutoMovieMotionSeat.sit({ id: "sits", from: STAGE_START, until: { ...STAGE_START, offset: 0.6 }, body: "a", on: onPart("stool", "top"), seconds: 1.4 })],
    });
    const index = played.motion.bodies.findIndex(({ id }) => id === "a");
    const cut = (side: "left" | "right") => {
      const sample = played.reader.read({ second: 0.6, side, rates: true }).bodies[index];
      assert.ok(sample?.type === "present" && sample.velocities && sample.rates);
      return { speeds: [...sample.velocities, ...sample.rates], root: sample.frames.subarray(0, 3) };
    };
    const before = cut("left");
    const after = cut("right");
    assert.ok(before.speeds.some((v) => Math.abs(v) > 1e-8), "sitting down had already begun");
    before.root.forEach((value, i) => assertNear(after.root[i]!, value, `root position ${i} at cancellation`, 1e-8));
    before.speeds.forEach((value, i) => assertNear(after.speeds[i]!, value, `speed ${i} at cancellation`, 1e-8));
    const height = played.frame("a", "seat", 1.4).position.y;
    assert.ok(height > 0.44 + 0.05, `cancelled sit stops before resting on stool, seat at ${height} m`);
    for (const site of ["leftHeel", "leftToePads", "rightHeel", "rightToePads"]) {
      const initial = played.frame("a", site, 0).position;
      for (const [second, side] of [[0.6, "left"], [0.6, "right"], [1, "right"], [1.4, "left"]] as const) {
        const held = played.frame("a", site, second, side).position;
        for (const axis of ["x", "y", "z"] as const)
          assertNear(held[axis], initial[axis], `${site} ${axis} at ${second} s from the ${side}`, 0.001);
      }
    }
  });
});
