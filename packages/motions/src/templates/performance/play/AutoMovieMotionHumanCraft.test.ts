import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanCraft as Craft } from "./AutoMovieMotionHumanCraft";

const names = (play: IAutoMovieMotionHumanPlay): readonly string[] => play.binding?.timing?.phases.map(({ name }) => name) ?? [];
const work = (play: IAutoMovieMotionHumanPlay) => play.binding?.groups?.work ?? play.binding?.groups?.contact ?? [];

const ATTITUDE = { forward: { x: 0, y: -1, z: 0.4 }, up: { x: 0, y: 0, z: 1 } } as const;
const PAINT = {
  easel: "easel", brush: "brush", hand: "right", attitude: ATTITUDE, clear: 0.05,
  strokes: [
    { style: { type: "dab", taps: 4, lift: 0.02 }, from: { x: 0, up: 0 }, to: { x: 0.1, up: 0.2 }, seconds: 1 },
    { style: { type: "detail", brace: { x: 0, up: -0.1 } }, from: { x: 0, up: 0 }, to: { x: 0.02, up: 0 }, seconds: 1 },
  ],
  pace: { dip: 0.6, approach: 0.6, clear: 0.2, withdraw: 0.5 },
} as const satisfies Craft.IPaint;
const PALETTE = {
  prop: "palette", at: { out: 0.6, up: -1, ahead: 1, y: { x: 0, y: 1, z: 0 }, z: { x: 0, y: 0, z: 1 } },
  dip: { x: 0, z: 0, radius: 0.01, turns: 2, seconds: 0.7, attitude: ATTITUDE },
} as const;

test("a dab meets the canvas once a tap and starts and ends off it", () => {
  const brush = work(Craft.paintAtEasel(PAINT)).find((part) => part.type === "reachArm");
  assert.ok(brush?.type === "reachArm");
  const [dab] = brush.props.stages;
  assert.ok(dab?.type === "course" && typeof dab.place.y === "object");
  const { from, waves = [] } = dab.place.y;
  const off = (u: number): number => waves.reduce((sum, { amplitude, turns, phase = 0 }) =>
    sum + amplitude * Math.sin((360 * turns * u + phase) * Math.PI / 180), from);
  const near = (actual: number, expected: number): void => assert.ok(Math.abs(actual - expected) < 1e-12);
  for (const u of [0, 0.25, 0.5, 0.75, 1]) near(off(u), 0.02);
  for (const u of [0.125, 0.375, 0.625, 0.875]) near(off(u), 0);
});

test("paint is taken before each stroke or before the first one, and the eyes go with it", () => {
  const each = Craft.paintAtEasel({ ...PAINT, palette: { ...PALETTE, before: "each" } });
  const first = Craft.paintAtEasel({ ...PAINT, palette: { ...PALETTE, before: "first" } });
  assert.deepEqual(names(each).filter((name) => /^dip\d$/.test(name)), ["dip1", "dip2"]);
  assert.deepEqual(names(first).filter((name) => /^dip\d$/.test(name)), ["dip1"]);
  assert.deepEqual(names(Craft.paintAtEasel(PAINT)).filter((name) => name.startsWith("dip")), []);
  const looks = work(each).flatMap((part) => part.type === "lookAt" ? [part.props] : []);
  assert.deepEqual(looks.map(({ target }) => target.type === "site" ? target.entity : undefined), ["palette", "easel", "palette", "easel"]);
  // No look begins before the one ahead of it ends.
  assert.ok(looks.every(({ start }, i) => i === 0 || start === looks[i - 1]?.end));
});

test("the palette is held level by the other hand to the end", () => {
  const arms = work(Craft.paintAtEasel({ ...PAINT, palette: { ...PALETTE, before: "first" } })).flatMap((part) => part.type === "reachArm" ? [part.props] : []);
  const palette = arms.find(({ side }) => side === "left");
  const [stage] = palette?.stages ?? [];
  assert.ok(stage?.type === "goal");
  assert.equal(stage.end, "end");
  assert.ok(stage.goal.freedom?.type === "slab" && stage.goal.freedom.of?.type === "world");
  assert.deepEqual(stage.goal.freedom.normal, { x: 0, y: 1, z: 0 });
});

test("only a fine stroke rests the little finger on the canvas", () => {
  const fingers = work(Craft.paintAtEasel(PAINT)).flatMap((part) => part.type === "handSequence" ? [part.props] : []);
  assert.deepEqual(fingers.map(({ start, back, side }) => [start, back, side]), [["stroke2", "stroke2Clear", "right"]]);
});

test("the painter steps back with both feet after the last stroke and returns to the same marks", () => {
  const play = Craft.paintAtEasel({ ...PAINT, appraise: { first: "left", back: 0.3, lift: 0.04, tilt: -6, pace: { step: 0.4, look: 1 } } });
  assert.ok(names(play).indexOf("backing") > names(play).indexOf("stroke2Clear"));
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "footwork");
  assert.deepEqual(
    base.props.steps.map(({ side, target }) => [side, target.type === "proportional" ? target.z?.metres : undefined]),
    [["left", -0.3], ["right", -0.3], ["right", 0], ["left", 0]],
  );
});

const HAND = { surface: "palm", x: 0.06, z: 0, up: -0.04, out: { x: 1, y: 0, z: 0 }, fingers: { x: 0, y: 0, z: 1 } } as const;
const THROW = {
  mode: "wheelThrow", wheel: "wheel", rim: { type: "site", entity: "wheel", site: "outside" }, brace: true,
  passes: [
    { stage: "center", seconds: 1, turns: 4, hands: { left: { from: HAND }, right: { from: { ...HAND, x: -0.06 } } } },
    { stage: "pullWall", seconds: 2, turns: 3, raise: 0.05, hands: { left: { from: HAND, to: { ...HAND, up: 0 } }, right: { from: HAND } } },
  ],
  between: { approach: { seconds: 1, turns: 1 }, change: { seconds: 0.5, turns: 2 }, withdraw: { seconds: 0.5, turns: 0.5 } },
} as const satisfies Craft.IWheelThrow;

test("the wheel turns on through every pass and the wall rises in its own pass alone", () => {
  const drives = work(Craft.sculptClay(THROW)).flatMap((part) => part.type === "drive" ? [part.props] : []);
  const [head, wall] = drives;
  assert.deepEqual(head?.keys.map(({ time, travel }) => [time, travel]), [
    ["start", 0], ["center1", 360], ["center1Done", 1800], ["pullWall2", 2520], ["pullWall2Done", 3600], ["end", 3780],
  ]);
  assert.deepEqual(wall?.keys.map(({ time, travel }) => [time, travel]), [
    ["center1", 0], ["center1Done", 0], ["pullWall2", 0], ["pullWall2Done", 0.05],
  ]);
  const [centred] = THROW.passes;
  assert.equal(work(Craft.sculptClay({ ...THROW, passes: [centred] })).filter((part) => part.type === "drive").length, 1);
});

test("hands follow the rim about the still axis, and the elbows brace on the potter's own thighs when asked", () => {
  const arms = (brace: boolean) => work(Craft.sculptClay({ ...THROW, brace })).flatMap((part) => part.type === "reachArm" ? [part.props] : []);
  for (const { side, brace, stages } of arms(true)) {
    assert.ok(brace?.start === "center1" && brace.end === "pullWall2Done");
    assert.deepEqual(brace.goal.target, { type: "site", site: side === "left" ? "thighInnerLeft" : "thighInnerRight" });
    for (const stage of stages) {
      assert.ok(stage.type === "goal" && stage.goal.track === "live" && stage.goal.target.type === "proportional");
      assert.deepEqual(stage.goal.target.of, { type: "root", entity: "wheel" });
      assert.deepEqual(stage.goal.target.y?.from, THROW.rim);
    }
  }
  assert.ok(arms(false).every(({ brace }) => brace === undefined));
});

test("the stand turns only between two marks, held by the hand that does not model", () => {
  const mark = {
    on: { type: "site", entity: "clay", site: "outerWallLeft" }, from: { x: -0.02, z: 0 }, to: { x: 0.02, z: 0 }, bulge: 0.004,
    attitude: { forward: { x: 0, y: 0, z: 1 }, up: { x: 0, y: -1, z: 0 } }, seconds: 1,
  } as const;
  const play = Craft.sculptClay({
    mode: "tabletopSculpt", stand: "stand", hand: "left", with: { type: "tool", prop: "loop" }, clear: 0.03,
    marks: [{ ...mark, turn: 40 }, { ...mark, turn: 25 }, mark], pace: { approach: 0.5, clear: 0.2, withdraw: 0.5 },
  });
  const turn = work(play).find((part) => part.type === "drive");
  assert.deepEqual(turn?.type === "drive" ? turn.props.keys.map(({ time, travel }) => [time, travel]) : undefined, [
    ["mark1", 0], ["mark1Clear", 0], ["mark2", 40], ["mark2Clear", 40], ["mark3", 65],
  ]);
  const arm = work(play).find((part) => part.type === "reachArm");
  assert.ok(arm?.type === "reachArm" && arm.props.side === "left");
  const [first] = arm.props.stages;
  assert.ok(first?.type === "course" && first.effector.type === "held" && first.effector.site === "tip");
  assert.deepEqual(first.place.y, { from: 0, waves: [{ amplitude: 0.004, turns: 0.5 }] });
});

const PLACE = { type: "site", entity: "plank", site: "hold" } as const;
const SAW = {
  mode: "saw", saw: "saw", hand: "right", cut: { type: "site", entity: "plank", site: "cutLine" }, angle: 45, stroke: { back: -0.1, out: 0.14 },
  depth: 0.01, strokes: 4, steady: PLACE, pace: { approach: 1, saw: 4, withdraw: 1 },
} as const satisfies Craft.ISaw;
const course = (play: IAutoMovieMotionHumanPlay) => {
  const stage = work(play).flatMap((part) => part.type === "reachArm" ? part.props.stages : []).find(({ type }) => type === "course");
  assert.ok(stage?.type === "course");
  return stage;
};

test("the saw goes to and fro along its own line, sinks and never leaves the plane of the cut", () => {
  const { place, forward, up } = course(Craft.woodworkSawSandMeasure(SAW));
  const read = (component: typeof place.x, u: number): number => typeof component === "number" ? component
    : (component.waves ?? []).reduce(
      (sum, { amplitude, turns, phase = 0 }) => sum + amplitude * Math.sin((360 * turns * u + phase) * Math.PI / 180),
      component.from + ((component.to ?? component.from) - component.from) * u,
    );
  const near = (actual: number, expected: number): void => assert.ok(Math.abs(actual - expected) < 1e-12);
  const half: number = Math.SQRT1_2;
  for (const [u, along] of [[0, -0.1], [0.125, 0.14], [0.25, -0.1], [1, -0.1]] as const) {
    near(read(place.x, u), along * half);
    near(read(place.y, u), -along * half - 0.01 * u);
    assert.equal(read(place.z, u), 0);
  }
  // The teeth look into the wood, square to the blade's line, and its flat side along the plank.
  near(read(up.x, 0), -half);
  near(read(up.y, 0), -half);
  assert.deepEqual(forward, { x: 0, y: 0, z: -1 });
});

test("the other palm is on the wood while the saw works, and a foot goes back only when asked", () => {
  const still = Craft.woodworkSawSandMeasure(SAW);
  const arm = work(still).find((part) => part.type === "reachArm" && part.props.side === "left");
  assert.ok(arm?.type === "reachArm");
  const [palm] = arm.props.stages;
  assert.ok(palm?.type === "goal" && palm.start === "sawing" && palm.end === "sawed");
  assert.deepEqual(palm.goal.target, PLACE);
  assert.equal(still.binding?.operands?.support, undefined);
  const base = Craft.woodworkSawSandMeasure({ ...SAW, stance: { foot: "right", back: 0.3, lift: 0.04 } }).binding?.operands?.support;
  assert.ok(base?.type === "footwork");
  assert.deepEqual(base.props.steps.map(({ side, leave, time }) => [side, leave, time]), [["right", "start", "sawing"], ["right", "sawed", "end"]]);
});

test("the dust is swept after the sanding by the hand that held the wood", () => {
  const sand = {
    mode: "sand", block: "block", hand: "left", on: PLACE, from: { x: 0, z: 0 }, to: { x: 0, z: 0.2 }, strokes: 8, steady: PLACE,
    pace: { approach: 1, sand: 3, turn: 0.5, sweep: 0.6, withdraw: 0.5 },
  } as const satisfies Craft.ISand;
  const swept = Craft.woodworkSawSandMeasure({ ...sand, sweep: { from: PLACE, to: { type: "site", entity: "plank", site: "farEnd" } } });
  const arm = work(swept).find((part) => part.type === "reachArm" && part.props.side === "right");
  assert.ok(arm?.type === "reachArm");
  assert.deepEqual(arm.props.stages.map(({ start, end }) => [start, end]), [["sanding", "sandingLeft"], ["sweeping", "sweeping"], ["swept", "swept"]]);
  assert.ok(!names(Craft.woodworkSawSandMeasure(sand)).includes("sweeping"));
});

test("the blade comes out, is locked while it is read, and goes in again with the hook on the end", () => {
  const play = Craft.woodworkSawSandMeasure({
    mode: "measure", tape: "tape", hand: "right", end: PLACE, hook: { at: PLACE, surface: "indexPad" }, length: 0.3,
    pace: { approach: 1, draw: 1, lock: 0.2, read: 1, recoil: 0.8, withdraw: 0.5 },
  });
  const blade = work(play).find((part) => part.type === "drive");
  assert.deepEqual(blade?.type === "drive" ? blade.props.keys.map(({ time, travel }) => [time, travel]) : undefined, [
    ["hooked", 0], ["drawn", 0.3], ["unlocked", 0.3], ["recoiled", 0],
  ]);
  const thumb = work(play).find((part) => part.type === "handDriveHeld");
  assert.ok(thumb?.type === "handDriveHeld");
  assert.deepEqual([thumb.props.start, thumb.props.time, thumb.props.holdEnd, thumb.props.end], ["drawn", "locked", "read", "unlocked"]);
  const [hook] = work(play).flatMap((part) => part.type === "reachArm" && part.props.side === "right" ? part.props.stages : []);
  assert.ok(hook?.type === "goal" && hook.start === "hooked" && hook.end === "recoiled" && hook.goal.track === "live");
});
