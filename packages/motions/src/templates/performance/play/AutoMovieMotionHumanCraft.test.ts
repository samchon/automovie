import type { IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanReach } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanCraft as Craft } from "./AutoMovieMotionHumanCraft";

const phases = (play: IAutoMovieMotionHumanPlay) => {
  const timing = play.binding?.timing;
  assert.ok(timing !== undefined && "phases" in timing);
  return timing.phases.map(({ name, length }) => [name, length]);
};
const work = (play: IAutoMovieMotionHumanPlay) => Object.values(play.binding?.groups ?? {}).flat();
const arm = (play: IAutoMovieMotionHumanPlay, side: "left" | "right") => {
  const found = work(play).flatMap((part) => part.type === "reachArm" && part.props.side === side ? [part.props] : []);
  assert.equal(found.length, 1);
  return found[0]!;
};
/** The instants of a row of goals with the metres each one lies from the origin of its surface. */
const places = (stages: readonly IAutoMovieMotionHumanReach.IStage<string>[]) => stages.map((stage) => {
  assert.ok(stage.type === "goal" && stage.goal.target.type === "proportional");
  const { x, y, z } = stage.goal.target;
  return [stage.start, x?.metres, y?.metres, z?.metres];
});

const ATTITUDE = { forward: { x: 0, y: -1, z: 0.4 }, up: { x: 0, y: 0, z: 1 } } as const;
const CANVAS = { type: "site", entity: "easel", site: "canvas" } as const;
const PASS = {
  name: "line", on: CANVAS, attitude: ATTITUDE, approach: 0.6,
  path: { type: "through", from: { x: 0.1 }, ways: [{ to: { x: 0.05, y: 0.02 }, seconds: 0.3 }, { to: { z: 0.2 }, seconds: 0.4 }] },
} as const satisfies Craft.IPass;
const BRUSH = {
  hand: "right", by: { type: "tool", prop: "brush", site: "tip" }, passes: [PASS], withdraw: 0.5,
} as const satisfies Craft.IWorkSurface;

test("a pass goes through each place at the seconds the author gave to the way", () => {
  const play = Craft.workSurface(BRUSH);
  assert.deepEqual(phases(play), [["opening", 0.6], ["line", 0.3], ["lineAt1", 0.4], ["lineLeft", 0.5]]);
  const { stages, back } = arm(play, "right");
  assert.deepEqual(places(stages), [["line", 0.1, 0, 0], ["lineAt1", 0.05, 0.02, 0], ["lineLeft", 0, 0, 0.2]]);
  assert.equal(back, "end");
  for (const stage of stages) {
    assert.ok(stage.type === "goal" && stage.goal.target.type === "proportional");
    assert.deepEqual(stage.goal.effector, { type: "held", prop: "brush", site: "tip" });
    assert.deepEqual(stage.goal.target.of, CANVAS);
    assert.deepEqual(stage.goal.target.facing, { z: ATTITUDE.forward, y: ATTITUDE.up });
  }
});

test("a tool comes off straight out of the surface before the next pass", () => {
  const play = Craft.workSurface({
    ...BRUSH, passes: [{ ...PASS, clear: { metres: 0.05, seconds: 0.2 } }, { ...PASS, name: "next", approach: 0.7 }],
  });
  assert.deepEqual(phases(play).slice(2), [["lineAt1", 0.4], ["lineLeft", 0.2], ["lineClear", 0.7], ["next", 0.3], ["nextAt1", 0.4], ["nextLeft", 0.5]]);
  assert.deepEqual(places(arm(play, "right").stages)[3], ["lineClear", 0, 0.05, 0.2]);
});

test("each stroke turns back at its far end and lies a step further than the one before it", () => {
  const strokes = { type: "strokes", from: { z: -0.1 }, to: { z: 0.14 }, count: 3, seconds: { out: 0.4, back: 0.6 } } as const;
  const deeper = Craft.workSurface({ ...BRUSH, passes: [{ ...PASS, path: { ...strokes, step: { y: -0.25 } } }] });
  assert.deepEqual(phases(deeper), [
    ["opening", 0.6], ["line", 0.4], ["lineOut1", 0.6], ["lineBack1", 0.4], ["lineOut2", 0.6], ["lineBack2", 0.4], ["lineOut3", 0.6], ["lineLeft", 0.5],
  ]);
  assert.deepEqual(places(arm(deeper, "right").stages), [
    ["line", 0, 0, -0.1], ["lineOut1", 0, -0.25, 0.14], ["lineBack1", 0, -0.25, -0.1], ["lineOut2", 0, -0.5, 0.14],
    ["lineBack2", 0, -0.5, -0.1], ["lineOut3", 0, -0.75, 0.14], ["lineLeft", 0, -0.75, -0.1],
  ]);
  const level = Craft.workSurface({ ...BRUSH, passes: [{ ...PASS, path: strokes }] });
  assert.ok(places(arm(level, "right").stages).every(([, , y]) => y === 0));
});

test("the hand itself works where no tool is named", () => {
  const [stage] = arm(Craft.workSurface({ ...BRUSH, hand: "left", by: { type: "hand", surface: "thumbPad" } }), "left").stages;
  assert.ok(stage?.type === "goal");
  assert.deepEqual(stage.goal.effector, { type: "hand", side: "left", surface: "thumbPad" });
});

test("a digit rests on the surface through its own pass and until the tool is off", () => {
  const fingers = work(Craft.workSurface({
    ...BRUSH,
    passes: [
      { ...PASS, name: "free" },
      { ...PASS, name: "fine", clear: { metres: 0.05, seconds: 0.2 }, brace: { digit: "littleTip", at: { z: -0.1 } } },
      { ...PASS, name: "last", brace: { digit: "littleTip", at: { x: 0.02 } } },
    ],
  })).flatMap((part) => part.type === "handSequence" ? [part.props] : []);
  assert.deepEqual(fingers.map(({ side, start, back, keys }) => [side, start, back, keys.map(({ time }) => time)]), [
    ["right", "fine", "fineClear", ["fine", "fineLeft"]], ["right", "last", "end", ["last", "lastLeft"]],
  ]);
});

test("the other hand holds a level palette to the end", () => {
  const at = { out: 0.6, up: -1, ahead: 1, y: { x: 0, y: 1, z: 0 }, z: { x: 0, y: 0, z: 1 } } as const;
  const palette = (level?: true) => {
    const { back, stages } = arm(Craft.workSurface({
      ...BRUSH, other: { type: "held", prop: "palette", site: "face", at, ...(level === undefined ? {} : { level }) },
    }), "left");
    const [stage] = stages;
    assert.ok(stage?.type === "goal" && stage.start === "line" && stage.end === "end" && back === undefined);
    return stage.goal;
  };
  const { freedom } = palette(true);
  assert.ok(freedom?.type === "slab" && freedom.of?.type === "world");
  assert.deepEqual(freedom.normal, { x: 0, y: 1, z: 0 });
  assert.equal(palette().freedom, undefined);
});

test("the other hand lies where and when the author says and goes on from there", () => {
  const board = { type: "site", entity: "plank", site: "hold" } as const;
  const { stages, shape, back } = arm(Craft.workSurface({
    ...BRUSH, moments: [{ name: "sweeping", seconds: 0.5 }, { name: "swept", seconds: 0.4 }],
    other: { type: "laid", surface: "palm", places: [{ on: board, from: "line", until: "lineLeft" }, { on: CANVAS, from: "sweeping" }, { on: board, from: "swept" }] },
  }), "left");
  assert.deepEqual(stages.map(({ start, end }) => [start, end]), [["line", "lineLeft"], ["sweeping", "sweeping"], ["swept", "swept"]]);
  assert.deepEqual([shape, back], ["flat", "end"]);
});

test("the other hand turns the stand by its handle on the author's own instants", () => {
  const keys = [{ time: "line", travel: 0, stop: true }, { time: "lineLeft", travel: 40, stop: true }] as const;
  const parts = work(Craft.workSurface({ ...BRUSH, other: { type: "turned", prop: "stand", articulation: "turn", handle: "rim", keys } }));
  const turn = parts.find((part) => part.type === "drive");
  assert.deepEqual(turn?.type === "drive" ? [turn.props.articulation, turn.props.keys] : undefined, ["turn", keys]);
  const grip = parts.find((part) => part.type === "gripOn");
  assert.ok(grip?.type === "gripOn");
  assert.deepEqual([grip.props.side, grip.props.time, grip.props.release], ["left", "line", "lineLeft"]);
});

test("the working arm is back before the moments after the work, where the feet, the eyes and the head go on", () => {
  const play = Craft.workSurface({
    ...BRUSH, moments: [{ name: "backing", seconds: 0.4 }, { name: "appraising", seconds: 1 }],
    looks: [{ target: CANVAS, from: "start", until: "appraising" }],
    tilt: { degrees: -6, start: "backing", reached: "appraising", leave: "appraising", end: "end" },
    steps: { lift: 0.04, falls: [{ foot: "left", ahead: -0.3, leave: "backing", land: "appraising" }] },
  });
  assert.deepEqual(phases(play).slice(-3), [["lineLeft", 0.5], ["backing", 0.4], ["appraising", 1]]);
  assert.equal(arm(play, "right").back, "backing");
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "footwork");
  assert.deepEqual(
    base.props.steps.map(({ side, leave, time, target }) => [side, leave, time, target.type === "proportional" ? target.z?.metres : undefined]),
    [["left", "backing", "appraising", -0.3]],
  );
  const look = work(play).find((part) => part.type === "lookAt");
  assert.ok(look?.type === "lookAt");
  assert.deepEqual([look.props.start, look.props.end], ["start", "appraising"]);
  const tilt = work(play).find((part) => part.type === "lookTilt");
  assert.ok(tilt?.type === "lookTilt");
  assert.deepEqual([tilt.props.roll, tilt.props.toward], [-6, "left"]);
});

const AXIS = { type: "root", entity: "wheel" } as const;
const HAND = { surface: "palm", x: 0.06, z: 0, up: -0.04, out: { x: 1, y: 0, z: 0 }, fingers: { x: 0, y: 0, z: 1 } } as const;
const THROW = {
  axis: AXIS, rim: { type: "site", entity: "wheel", site: "outside" }, brace: true, withdraw: 0.8,
  passes: [
    { name: "center", approach: 1, seconds: 2, hands: { left: { from: HAND }, right: { from: { ...HAND, x: -0.06 } } } },
    { name: "pull", approach: 0.5, seconds: 3, hands: { left: { from: HAND, to: { ...HAND, up: 0 } }, right: { from: HAND } } },
  ],
  drives: [{ prop: "wheel", articulation: "head", keys: [{ time: "start", travel: 0 }, { time: "end", travel: 1800 }] }],
} as const satisfies Craft.IThrowClay;

test("the wheel turns as the author says while both hands go from pass to pass", () => {
  const play = Craft.throwClay(THROW);
  assert.deepEqual(phases(play), [["opening", 1], ["center", 2], ["centerDone", 0.5], ["pull", 3], ["pullDone", 0.8]]);
  assert.deepEqual(work(play).flatMap((part) => part.type === "drive" ? [part.props] : []), THROW.drives);
  assert.deepEqual(arm(play, "left").stages.map(({ start, end }) => [start, end]), [["center", "centerDone"], ["pull", "pull"], ["pullDone", "pullDone"]]);
  assert.deepEqual(arm(play, "right").stages.map(({ start, end }) => [start, end]), [["center", "centerDone"], ["pull", "pullDone"]]);
});

test("hands follow the rim about the still axis, and the elbows brace on the potter's own thighs when asked", () => {
  for (const side of ["left", "right"] as const) {
    const { brace, stages } = arm(Craft.throwClay(THROW), side);
    assert.ok(brace?.start === "center" && brace.end === "pullDone");
    assert.deepEqual(brace.goal.target, { type: "site", site: side === "left" ? "thighInnerLeft" : "thighInnerRight" });
    for (const stage of stages) {
      assert.ok(stage.type === "goal" && stage.goal.track === "live" && stage.goal.target.type === "proportional");
      assert.deepEqual(stage.goal.target.of, AXIS);
      assert.deepEqual(stage.goal.target.y?.from, THROW.rim);
    }
    assert.equal(arm(Craft.throwClay({ ...THROW, brace: false }), side).brace, undefined);
  }
});

test("the blade comes out, is locked while it is read, and goes in again with the hook on the end", () => {
  const end = { type: "site", entity: "plank", site: "end" } as const;
  const play = Craft.measureByTape({
    tape: "tape", hand: "right", end, hook: { at: end, surface: "indexPad" }, length: 0.3,
    pace: { approach: 1, draw: 1, lock: 0.2, read: 1, recoil: 0.8, withdraw: 0.5 },
  });
  const blade = work(play).find((part) => part.type === "drive");
  assert.deepEqual(blade?.type === "drive" ? blade.props.keys.map(({ time, travel }) => [time, travel]) : undefined, [
    ["hooked", 0], ["drawn", 0.3], ["unlocked", 0.3], ["recoiled", 0],
  ]);
  const thumb = work(play).find((part) => part.type === "handDriveHeld");
  assert.ok(thumb?.type === "handDriveHeld");
  assert.deepEqual([thumb.props.start, thumb.props.time, thumb.props.holdEnd, thumb.props.end], ["drawn", "locked", "read", "unlocked"]);
  const [hook] = arm(play, "right").stages;
  assert.ok(hook?.type === "goal" && hook.start === "hooked" && hook.end === "recoiled" && hook.goal.track === "live");
});
