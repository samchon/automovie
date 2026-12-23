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
