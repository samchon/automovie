import type { IAutoMovieMotionHumanCut } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanCut } from "../../../../index";

const blends: AutoMovieMotionHumanCut.IBlends = {
  reflex: 0.05, quick: 0.1, smooth: 0.2, deliberate: 0.4,
};

describe("AutoMovieMotionHumanCut", () => {
  test("reads the scene durations from reflex to deliberate", () => {
    const names: readonly IAutoMovieMotionHumanCut.Blend[] = ["reflex", "quick", "smooth", "deliberate"];
    const seconds = names.map((name) => AutoMovieMotionHumanCut.blend(name, blends));
    assert.equal(seconds[0], AutoMovieMotionHumanCut.blend("reflex", blends));
    assert.ok(seconds.every((value) => Number.isFinite(value) && value > 0));
    for (let i = 1; i < seconds.length; ++i) assert.ok(seconds[i]! >= seconds[i - 1]!);
    assert.ok(seconds[0]! < seconds[3]!);
  });

  test("resolves a named window and blend in a row while keeping authored overrides", () => {
    const unspecified = AutoMovieMotionHumanCut.row({ target: "any", window: "anytime" }, blends);
    assert.deepEqual(unspecified, {
      window: { start: 0, end: 1 },
      kind: "inertialize",
      entry: 0,
    });
    const authored = AutoMovieMotionHumanCut.row({
      target: "walk",
      window: { start: 0.25, end: "contact" },
      kind: "redirect",
      entry: "release",
      blend: "quick",
      keep: ["guard", "grip"],
      marker: "heelStrike",
    }, blends);
    assert.deepEqual(authored, {
      window: { start: 0.25, end: "contact" },
      kind: "redirect",
      entry: "release",
      blend: AutoMovieMotionHumanCut.blend("quick", blends),
      keep: ["guard", "grip"],
      marker: "heelStrike",
    });
    assert.equal(
      AutoMovieMotionHumanCut.row({ target: "run", window: "anytime", blend: 0.35 }, blends).blend,
      0.35,
    );
    for (const [window, resolved] of [
      ["anytime", { start: 0, end: 1 }],
      ["fromStroke", { start: "stroke", end: 1 }],
      ["fromStrokeEnd", { start: "strokeEnd", end: 1 }],
      ["fromRelax", { start: "relax", end: 1 }],
    ] as const)
      assert.deepEqual(
        AutoMovieMotionHumanCut.row({ target: "any", window }, blends).window,
        resolved,
      );
  });

  test("two productions can give the same transition different durations", () => {
    const action = AutoMovieMotionHumanCut.phase({ target: "run", marker: "step" });
    assert.equal(AutoMovieMotionHumanCut.row(action, { ...blends, smooth: 0.75 }).blend, 0.75);
    assert.equal(AutoMovieMotionHumanCut.row(action, blends).blend, 0.2);
  });

  test("groups rows by target in authored order with each row resolved", () => {
    const rows: readonly IAutoMovieMotionHumanCut.IRow[] = [
      { target: "walk", window: "fromStroke", kind: "redirect", blend: "smooth" },
      { target: "any", window: "anytime", kind: "inertialize" },
      { target: "walk", window: { start: 0.2, end: 0.8 }, entry: 0.4 },
    ];
    const table = AutoMovieMotionHumanCut.table({ rows }, blends);
    assert.deepEqual(Object.keys(table), ["walk", "any"]);
    assert.deepEqual(table.walk!.map((row) => row.window), [
      { start: "stroke", end: 1 },
      { start: 0.2, end: 0.8 },
    ]);
    assert.deepEqual(table.walk!.map((row) => row.kind), ["redirect", "inertialize"]);
    assert.deepEqual(table.walk!.map((row) => row.entry), [0, 0.4]);
    assert.equal(table.walk![0]!.blend, AutoMovieMotionHumanCut.blend("smooth", blends));
    assert.equal(table.walk![1]!.blend, undefined);
    assert.deepEqual(table.any, [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }]);
    assert.deepEqual(AutoMovieMotionHumanCut.table({ rows: [] }, blends), {});
  });

  test("builds a phase cut with its default marker, blend and keep, admitting overrides", () => {
    const defaults = AutoMovieMotionHumanCut.phase({
      target: "walk",
      marker: "leftHeelStrike",
    });
    assert.deepEqual(defaults, {
      target: "walk",
      kind: "phase",
      window: "anytime",
      marker: "leftHeelStrike",
      entry: "leftHeelStrike",
      blend: "smooth",
      keep: ["stanceFoot"],
    });
    const resolved = AutoMovieMotionHumanCut.table({
      rows: [AutoMovieMotionHumanCut.phase({
        target: "run",
        marker: "rightToeOff",
        window: "fromStrokeEnd",
        blend: "deliberate",
        keep: ["stanceFoot", "grip"],
      })],
    }, blends);
    assert.deepEqual(resolved.run, [{
      window: { start: "strokeEnd", end: 1 },
      kind: "phase",
      entry: "rightToeOff",
      blend: AutoMovieMotionHumanCut.blend("deliberate", blends),
      keep: ["stanceFoot", "grip"],
      marker: "rightToeOff",
    }]);
    assert.equal(
      AutoMovieMotionHumanCut.table({
        rows: [AutoMovieMotionHumanCut.phase({ target: "any", marker: "step", blend: 0.4 })],
      }, blends).any![0]!.blend,
      0.4,
    );
  });
});
