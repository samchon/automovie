import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { runHelpers } from "../../../internal/locomotion/runHelpers";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionRun } from "./AutoMovieMotionRun";

useStageCompiler();

const STEPS: readonly [AutoMovieMotionRun.IStep, ...AutoMovieMotionRun.IStep[]] = [
  { z: 0.9, stands: 0.22, flies: 0.12 },
  { z: 1.8, stands: 0.22, flies: 0.12 },
  { z: 2.7, stands: 0.22, flies: 0.12 },
];

describe("Running and running to a stop through the SDK", (): void => {
  test.each([false, true])("run covers first, leans, lifts, swings, trunk, heels, beat order, and continuity (ground %s)", (ground): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const played = playActs({
      bodies: ground ? [GROUND, body] : [body], declarations: [declaration],
      statements: [AutoMovieMotionRun.run({
        id: "runs", from: STAGE_START, body: "a", by: "leg", steps: STEPS,
        first: "left", leans: 0.35, lifts: 0.14, swings: ["right"], trunk: AutoMovieMotionRun.TRUNK, heels: false,
      })],
    });
    const order = ["leans", "leaves1", "land1", "leaves2", "land2", "leaves3", "land3", "end"] as const;
    for (let i = 1; i < order.length; i++) {
      assert.ok(played.second(`runs/${order[i]}`) >= played.second(`runs/${order[i - 1]}`), `${order[i]} follows ${order[i - 1]}`);
    }
    assertNear(played.second("runs/leans"), 0.35, "leans duration");
    assertNear(played.frame("a", null, 0).position.z, 0, "the lean starts at the stated position");
    // Sample every millisecond of flight. A clear midpoint can hide a
    // toe crossing the floor just after release or just before touchdown.
    const misses: { part: string; second: number; height: number }[] = [];
    for (const [step, side] of [[1, "left"], [2, "right"], [3, "left"]] as const) {
      const off = played.second(`runs/leaves${step}`);
      const land = played.second(`runs/land${step}`);
      assertNear(land - off, STEPS[step - 1]!.flies, `flight ${step} lasts as stated`, 0.001);
      const heel = `${side}Heel`;
      const stance = step === 3 ? [land] : [land, played.second(`runs/mid${step}`)];
      for (const second of stance) {
        const height = played.frame("a", heel, second).position.y;
        if (!(height > 0)) misses.push({ part: heel, second, height });
      }
      for (const foot of ["left", "right"]) {
        const part = `${foot}ToePads`;
        const middle = (off + land) / 2;
        const high = played.frame("a", part, middle).position.y;
        if (!(high > 0)) misses.push({ part, second: middle, height: high });
        let low = { part, second: off, height: Infinity };
        for (let i = 1; off + i / 1000 < land; ++i) {
          const second = off + i / 1000;
          const height = played.frame("a", part, second).position.y;
          assert.ok(Number.isFinite(height), `${part} has a finite height at ${second}`);
          if (height < low.height) low = { part, second, height };
        }
        // Use the distance tolerance of compileActs for the support plane.
        if (!(low.height >= -0.001)) misses.push(low);
      }
    }
    assert.deepEqual(misses, [], "the heels stay lifted and the toes clear the floor");
    // Left foot leaves first (`first: "left"`), so leftSole lands ahead at land1.
    const land1: number = played.second("runs/land1");
    assert.ok(played.frame("a", "leftToePads", land1).position.z > played.frame("a", "rightToePads", land1).position.z + 0.3, "first: left lands ahead");
    // Airborne mid-flight clears ground.
    const air2: number = (played.second("runs/leaves2") + played.second("runs/land2")) / 2;
    assert.ok(played.frame("a", "leftSole", air2).position.y > 0.03 && played.frame("a", "rightSole", air2).position.y > 0.03, "both feet airborne during flight");
    for (const side of ["left", "right"] as const)
      assert.ok(played.frame("a", `${side}ToePads`, air2).position.y > 0, `${side} toes clear the ground`);
    for (const [step, side] of [[1, "right"], [2, "left"], [3, "right"]] as const) {
      const off = played.second(`runs/leaves${step}`);
      assertNear(played.frame("a", `${side}ToePads`, off, "left").position.y, 0, `${side} pushes off at step ${step}`);
    }
    const final = played.second("runs/land3");
    assertNear(played.frame("a", "leftToePads", final).position.y, 0, "the last landing bears the runner");
    // Continuity at landing join.
    const l = played.frame("a", null, land1, "left").position;
    const r = played.frame("a", null, land1).position;
    assertNear(distanceOf(l, r), 0, "hip continuity at landing join", 0.005);
  });

  test.each([false, true])("runAndStop covers deceleration stop, continuity from last landing, and quiet standing (ground %s)", (ground): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const played = playActs({
      bodies: ground ? [GROUND, body] : [body], declarations: [declaration],
      statements: [AutoMovieMotionRun.runAndStop({
        id: "halts", from: STAGE_START, body: "a", by: "leg", steps: STEPS,
        first: "right", leans: 0.35, lifts: 0.12, heels: true,
      })],
    });
    const land3: number = played.second("halts/land3");
    const stands: number = played.second("halts/stands");
    assertNear(stands - land3, AutoMovieMotionRun.HALT, "stop duration matches HALT", 0.05);
    assertNear(played.second("halts/end"), stands, "ends standing");
    const l = played.frame("a", null, land3, "left").position;
    const r = played.frame("a", null, land3).position;
    assertNear(distanceOf(l, r), 0, "continuity from last landing into stop", 0.005);
    // Standing with both feet grounded at `stands`.
    for (const side of ["left", "right"] as const) {
      assertNear(played.frame("a", `${side}Sole`, stands).position.y, 0, `${side} sole grounded at stands`, 0.03);
    }
  });

  test("runHelpers declares a forefoot flight without adding time to the stride", (): void => {
    for (const heels of [false, true]) for (const flies of [0, 0.17]) {
      const { beats } = runHelpers.parts({
        body: "a", stood: STAGE_START, by: "scene", heels, first: "right",
        steps: [{ x: 0.4, z: 0.6, stands: 0.2, flies }],
      });
      const air = beats.find(({ name }) => name === "air1");
      const land = beats.find(({ name }) => name === "land1")!;
      assert.equal(typeof land.arrives, "number");
      if (heels || flies === 0) {
        assert.equal(air, undefined);
        assert.equal(land.arrives, flies);
      } else {
        assert.ok(air);
        assert.equal(air.arrives, flies / 2);
        assert.equal(land.arrives, flies / 2);
        assert.deepEqual(air.named.map(({ frame }) => frame.type === "body" ? frame.frame : null), ["rightToePads", "leftToePads"]);
      }
      assert.equal(land.named.some(({ frame }) => frame.type === "body" && frame.frame === "rightHeel"), !heels);
    }
  });

  test("runHelpers declares first-stride lean via aimed/aligned frame for sideward and zero-displacement strides", (): void => {
    const sideward = runHelpers.parts({ body: "a", stood: STAGE_START, by: "leg", steps: [{ x: 0.9, z: 0, stands: 0.22, flies: 0.12 }] });
    const sideLean = sideward.beats[0]!.root!;
    assert.equal(sideLean.in.type, "aligned");
    assert.equal(sideLean.in.place.type, "offset");
    assert.equal(sideLean.in.place.from.type, "aimed");
    const zero = runHelpers.parts({ body: "a", stood: STAGE_START, by: "leg", steps: [{ x: 0, z: 0, stands: 0.22, flies: 0.12 }] });
    const zeroLean = zero.beats[0]!.root!;
    assert.equal(zeroLean.in.type, "held");
    assert.equal(zeroLean.place?.x, 0);
    assert.equal(zeroLean.place?.z, 0);
  });
});
