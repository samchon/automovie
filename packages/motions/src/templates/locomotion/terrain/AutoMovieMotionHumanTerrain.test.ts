import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { here } from "../../../internal/test/here";
import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanTerrain as Terrain } from "./AutoMovieMotionHumanTerrain";

const location = here();

test("a bearing slide lands at the last footfall before the separate settle", () => {
  const target = { type: "site", entity: "ice", site: "mark" } as const;
  const action = Terrain.traverse({
    on: "ice", lift: 0.1, settle: 0.5,
    steps: [{ side: "right", target, seconds: 0.6, slide: true }],
  });
  const terrain = action.binding?.operands?.terrain;
  assert.ok(terrain?.type === "footwork");
  assert.deepEqual(terrain.props.steps, [{
    side: "right", target, slide: true, leave: "start", time: "footfall1",
  }]);
  assert.deepEqual(action.binding?.timing?.names, { footfall1: "arrived" });
});

test("the route retains each waypoint and the stair clock splits at the last landing", () => {
  const to = { x: 0, y: 0, z: 4 };
  const via = [{ x: 1, y: 0, z: 2 }];
  const walk = Terrain.mediumWalk({ via, to }).binding?.operands?.terrain;
  assert.ok(walk?.type === "stepLocomote");
  assert.deepEqual(walk.props.path, [...via, to]);
  const steps = { period: 0.7, swing: 0.6, settle: 0.4, clearance: 0.03, edge: 0.02 };
  const stair = Terrain.climbStairs({ count: 4, direction: "up", steps });
  const operation = { type: "input", name: "terrain" };
  assert.deepEqual(stair.binding?.timing?.phases.map((p) => p.length), [
    { type: "operation", operation, end: "arrived" },
    { type: "operation", operation, start: "arrived" },
  ]);
  const climb = stair.binding?.operands?.terrain;
  assert.ok(climb?.type === "stepClimb");
  assert.deepEqual(climb.props.steps, steps);
});

test("a scramble over the left knee is the mirror of one over the right knee", () => {
  const run = {
    on: { kind: "prop", subject: "ledge", point: "top" }, durations: [0.6, 0.3, 0.5, 0.6, 0.3, 0.5, 0.4, 0.4], lift: 0.12,
    insets: { palms: 0.7, knee: 0.25, feet: 0.15 },
  } as const;
  const parts = (knee: "left" | "right"): readonly (readonly string[])[] => {
    const support = Terrain.scramble({ ...run, knee }).binding?.operands?.terrain;
    assert.ok(support?.type === "stanceSupport");
    return support.props.stances.map(({ contacts, free = [] }) => [...contacts.map(({ part }) => part), ...free]);
  };
  const mirrored = parts("right").map((stance) => new Set(stance.map((part) =>
    part.startsWith("left") ? part.replace("left", "right") : part.replace("right", "left"))));
  assert.deepEqual(parts("left").map((stance) => new Set(stance)), mirrored);
});

test("palms stay on the ledge until both feet can take the weight, and right foot and knee never overlap", () => {
  const on = { kind: "prop", subject: "ledge", point: "top" } as const;
  const insets = { palms: 0.7, knee: 0.25, feet: 0.15 };
  const up = Terrain.scramble({
    on,
    knee: "right",
    durations: [0.6, 0.3, 0.5, 0.6, 0.3, 0.5, 0.4, 0.4],
    lift: 0.12,
    insets,
  });
  const down = Terrain.slideOff({
    on,
    insets: { seat: -0.5, palms: -0.25 },
    durations: [1, 1, 1],
    bear: 0.5,
  });
  const rest = Terrain.support({ on, stances: [{ contacts: [{ part: "seat", kind: "bear", target: "on" }] }] });
  for (const action of [up, down, rest]) {
    const support = action.binding?.operands?.terrain;
    assert.ok(support?.type === "stanceSupport");
    assert.equal(support.props.on, on);
    if (action === rest) continue;
    const stances = support.props.stances;
    const release = action === up ? 6 : 2;
    assert.deepEqual(stances[release - 1]?.contacts.map((c) => c.part),
      ["leftHand", "rightHand", "leftFoot", "rightFoot"]);
    assert.deepEqual(stances[release]?.contacts.map((c) => c.part), ["leftFoot", "rightFoot"]);
    if (action === up) {
      assert.deepEqual(
        stances.map((s) => s.event),
        ["palms", "rightFootFree", "knee", "step", "rightKneeFree", "feet", "handsFree", "stance3"],
      );
      assert.deepEqual(stances[1]?.free, ["rightFoot"]);
      assert.ok(!stances[1]?.contacts.some((c) => c.part === "rightFoot" || c.part === "rightKnee"));
      assert.ok(stances[2]?.contacts.some((c) => c.part === "rightKnee" && c.inset === insets.knee));
      assert.equal(stances[3]?.contacts[3]?.lift, 0.12);
      assert.equal(stances[3]?.contacts[3]?.inset, insets.feet);
      assert.deepEqual(stances[4]?.free, ["rightKnee"]);
      assert.ok(!stances[4]?.contacts.some((c) => c.part === "rightFoot" || c.part === "rightKnee"));
      assert.ok(stances[5]?.contacts.some((c) => c.part === "rightFoot" && c.inset === insets.feet));
      assert.ok(stances[0]?.contacts.filter((c) => c.part === "leftHand" || c.part === "rightHand")
        .every((c) => c.inset === insets.palms));
      assert.deepEqual(stances[6]?.free, ["leftHand", "rightHand"]);
    } else {
      assert.equal(stances[0]?.contacts[0]?.inset, -0.5);
      assert.equal(stances[0]?.contacts[1]?.inset, -0.25);
      assert.equal(stances[0]?.contacts[2]?.inset, -0.25);
      assert.equal(stances[1]?.bear, 0.5);
      assert.equal(stances[1]?.contacts[0]?.inset, -0.25);
      assert.equal(stances[1]?.contacts[1]?.inset, -0.25);
    }
  }
});

test("terrain support refuses missing surfaces, invalid free limbs, standing slideOff and bad lift while reusing repeated compiles", () => {
  const compiler = motionSession();
  const missingSurface = compiler.motion.author.prepare({
    type: "performance", id: "missing-on", location,
    performers: [humanPerformer(location, "a", [
      Terrain.support({
        stances: [{
          contacts: [{ part: "leftFoot", kind: "bear" }, { part: "rightFoot", kind: "bear", target: "on" }],
          duration: 0.5,
        }],
      }),
    ])],
  });
  assert.equal(missingSurface.success, false);

  const invalidFree = compiler.motion.author.prepare({
    type: "performance", id: "invalid-free", location,
    performers: [humanPerformer(location, "a", [
      Terrain.support({
        stances: [{
          contacts: [{ part: "leftFoot", kind: "bear" }, { part: "rightFoot", kind: "bear" }],
          free: ["leftHand"],
          duration: 0.5,
        }],
      }),
    ])],
  });
  assert.equal(invalidFree.success, false);

  const standingSlideOff = compiler.motion.author.prepare({
    type: "performance", id: "standing-slide-off", location,
    performers: [humanPerformer(location, "a", [
      Terrain.slideOff({
        on: { kind: "point", at: { x: 0, y: 0, z: -0.2 }, frame: "world" },
        insets: { seat: -0.5, palms: -0.25 },
        durations: [0.5, 0.5, 0.5],
        bear: 0.25,
      }),
    ])],
  });
  assert.equal(standingSlideOff.success, false);

  const zeroLiftScramble = compiler.motion.author.prepare({
    type: "performance", id: "zero-lift-scramble", location,
    performers: [humanPerformer(location, "a", [
      Terrain.scramble({
        knee: "right",
        on: { kind: "point", at: { x: 0, y: 0, z: 0.4 }, frame: "world" },
        durations: [0.5, 0.3, 0.4, 0.5, 0.3, 0.4, 0.3, 0.3],
        lift: 0,
        insets: { palms: 0.7, knee: 0.25, feet: 0.15 },
      }),
    ])],
  });
  assert.equal(zeroLiftScramble.success, false);

  const work: IAutoMovieCompilerExecution[] = [];
  const observed = new AutoMovieCompiler({ observe: (event) => work.push(event) });
  onTestFinished(() => observed.close());
  const performance: IAutoMovieMotionPerformance = {
    type: "performance", id: "terrain-support-reuse", location,
    performers: [humanPerformer(location, "a", [
      Terrain.support({
        stances: [
          {
            contacts: [{ part: "leftFoot", kind: "bear" }, { part: "rightFoot", kind: "bear" }],
            duration: 0.5,
            event: "settled",
          },
        ],
        ends: { kind: "standing" },
      }),
    ])],
  };
  const submitted = observed.replace([performance]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const first = observed.motion.author.prepare(performance.id);
  if (!first.success) assert.fail(JSON.stringify(first.errors));
  assert.ok(work.some(({ type, name }) => type === "execute" && name === "motion.performance"));
  work.length = 0;
  const second = observed.motion.author.prepare(performance.id);
  if (!second.success) assert.fail(JSON.stringify(second.errors));
  assert.equal(work.filter(({ type, name }) => type === "execute" && name === "motion.performance").length, 0);
  assert.ok(work.some(({ type, name }) => type === "reuse" && name === "motion.performance"));
});

