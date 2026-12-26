import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { runHelpers } from "../../../internal/locomotion/runHelpers";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { legShare } from "../../../internal/test/staging/legShare";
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
    interface IHeight {
      readonly part: string;
      readonly second: number;
      readonly height: number;
    }
    interface IToe {
      readonly part: string;
      readonly high: number;
      low?: IHeight;
    }
    const misses: IHeight[] = [];
    function aboveFloor(part: string, second: number, height: number): void {
      if (height > 0) return;
      misses.push({ part, second, height });
    }
    const flights = ([[1, "left"], [2, "right"], [3, "left"]] as const).map(([step, side]) => {
      const off = played.second(`runs/leaves${step}`);
      const land = played.second(`runs/land${step}`);
      assertNear(land - off, STEPS[step - 1]!.flies, `flight ${step} lasts as stated`, 0.001);
      const heel = `${side}Heel`;
      const landing = played.pose("a", land);
      aboveFloor(heel, land, landing(heel).position.y);
      if (step < 3) {
        const mid = played.second(`runs/mid${step}`);
        aboveFloor(heel, mid, played.frame("a", heel, mid).position.y);
      }
      const middle = (off + land) / 2;
      const air = played.pose("a", middle);
      const toes: IToe[] = ["leftToePads", "rightToePads"].map((part) => ({ part, high: air(part).position.y }));
      for (let i = 1; off + i / 1000 < land; ++i) {
        const second = off + i / 1000;
        const pose = second === middle ? undefined : played.pose("a", second);
        for (const toe of toes) {
          const { part } = toe;
          const height = pose === undefined ? toe.high : pose(part).position.y;
          // The support plane allows the distance tolerance of compileActs.
          if (height >= -0.001) continue;
          if (toe.low === undefined || height < toe.low.height) toe.low = { part, second, height };
        }
      }
      for (const { part, high, low } of toes) {
        aboveFloor(part, middle, high);
        if (low !== undefined) misses.push(low);
      }
      return { land, landing, air, toes };
    });
    /** Hips, both parts of each foot and how far each leg is stretched where something is too low. */
    const posture = misses.map(({ second }) => {
      const pose = played.pose("a", second);
      const height = (part: string | null): number => pose(part).position.y;
      return { second, hips: height(null), legs: (["left", "right"] as const).map((side) => ({ side, share: legShare(pose, side), heel: height(`${side}Heel`), pads: height(`${side}ToePads`) })) };
    });
    assert.deepEqual(misses, [], `the heels stay lifted and the toes clear the floor ${JSON.stringify(posture)}`);
    // Left foot leaves first (`first: "left"`), so leftSole lands ahead at land1.
    const first = flights[0]!;
    assert.ok(first.landing("leftToePads").position.z > first.landing("rightToePads").position.z + 0.3, "first: left lands ahead");
    // Airborne mid-flight clears ground.
    const { air, toes } = flights[1]!;
    assert.ok(air("leftSole").position.y > 0.03 && air("rightSole").position.y > 0.03, "both feet airborne during flight");
    for (const { part, high } of toes)
      assert.ok(high > 0, `${part} clear the ground`);
    for (const [step, side] of [[1, "right"], [2, "left"], [3, "right"]] as const) {
      const off = played.second(`runs/leaves${step}`);
      assertNear(played.frame("a", `${side}ToePads`, off, "left").position.y, 0, `${side} pushes off at step ${step}`);
    }
    assertNear(flights[2]!.landing("leftToePads").position.y, 0, "the last landing bears the runner");
    // Continuity at landing join.
    const l = played.frame("a", null, first.land, "left").position;
    const r = first.landing(null).position;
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
    const standing = played.pose("a", stands);
    for (const side of ["left", "right"] as const) {
      assertNear(standing(`${side}Sole`).position.y, 0, `${side} sole grounded at stands`, 0.03);
    }
  });

  test("runAndStop closes the free foot after a single landing", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const played = playActs({
      bodies: [body], declarations: [declaration],
      statements: [AutoMovieMotionRun.runAndStop({
        id: "halts", from: STAGE_START, body: "a", by: "leg", steps: [STEPS[0]],
        first: "right", leans: 0.35, lifts: 0.12, heels: true,
      })],
    });
    const landing: number = played.second("halts/land1");
    const stands: number = played.second("halts/stands");
    assertNear(stands - landing, 1, "stop after one landing", 0.05);
    assertNear(played.second("halts/end"), stands, "ends standing");
    const left = played.frame("a", null, landing, "left").position;
    const right = played.frame("a", null, landing).position;
    assertNear(distanceOf(left, right), 0, "continuity at landing", 0.005);
    const standing = played.pose("a", stands);
    for (const side of ["left", "right"])
      assertNear(standing(`${side}Sole`).position.y, 0, `${side} sole at rest`, 0.03);
  });

  test("a left landing brings the right foot alongside and keeps both feet down at rest", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const { played, errors } = drawActs({
      bodies: [body], declarations: [declaration],
      statements: [AutoMovieMotionRun.runAndStop({
        id: "halts", from: STAGE_START, body: "a", by: "leg", steps: [STEPS[0]],
        first: "left", leans: 0.35, lifts: 0.12, heels: true,
      })],
    });
    const sites = ["leftHeel", "leftToePads", "leftSole", "rightHeel", "rightToePads", "rightSole"];
    const landing = played.second("halts/land1");
    const arriving = played.pose("a", landing, "left");
    const heights = (pose: typeof arriving) => Object.fromEntries(sites.map((site) => [site, pose(site).position.y]));
    const steps = ["land1", "slows", "closes", "stands"].map((name) => {
      const second = name === "land1" ? landing : played.second(`halts/${name}`);
      const left = name === "land1" ? arriving : played.pose("a", second, "left");
      const right = played.pose("a", second, "right");
      return { name, second, left: heights(left), right: heights(right), root: right(null).position };
    });
    const standing = steps[3]!;
    const joins = distanceOf(arriving(null).position, steps[0]!.root);
    const missed = played.report.statements.flatMap(({ statement, answers }) => answers
      .filter(({ interval, outcome }) => interval.end >= standing.second && outcome.type !== "met")
      .map(({ outcome, worst }) => ({ name: statement.path.join("/"), outcome, worst })));
    const trace = JSON.stringify({ steps, missed, joins, errors });
    assert.deepEqual(errors, [], trace);
    assertNear(standing.second - landing, AutoMovieMotionRun.HALT, trace, 0.05);
    assertNear(played.second("halts/end"), standing.second, trace);
    assertNear(joins, 0, trace, 0.005);
    for (const site of sites)
      for (const side of ["left", "right"] as const)
        assertNear(standing[side][site]!, 0, `${site} on the ${side}: ${trace}`, 0.03);
  });

  test("runHelpers declares a forefoot flight without adding time to the stride", (): void => {
    for (const heels of [false, true]) for (const flies of [0, 0.17]) {
      const { beats } = runHelpers.parts({
        body: "a", stood: STAGE_START, by: "scene", heels, first: "right",
        steps: [{ x: 0.4, z: 0.6, stands: 0.2, flies }],
      });
      const air = beats.find(({ name }) => name === "air1");
      const land = beats.find(({ name }) => name === "land1")!;
      if (heels || flies === 0) {
        assert.equal(air, undefined);
        assert.equal(land.arrives, flies);
      } else {
        assert.ok(air);
        // Two equal halves of the stated flight, which the reader of the staging takes.
        const half = { type: "sum", terms: [{ value: flies, factor: 0.5 }] };
        assert.deepEqual([air.arrives, land.arrives], [half, half]);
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
