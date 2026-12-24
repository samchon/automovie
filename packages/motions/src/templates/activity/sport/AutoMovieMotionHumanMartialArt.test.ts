import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanMartialArt as Forms } from "./AutoMovieMotionHumanMartialArt";

const step: Forms.IStep = {
  lead: "left", target: { type: "site", entity: "floor", site: "lead" },
  shift: 0.35, enter: 0.45, lift: 0.06, exit: 0.5, settle: 0.3,
  ready: { posture: { trunk: { pitch: 4 } } },
};

test("choku-zuki alternates the entire punch and withdrawal posture from the right", () => {
  const left = { posture: { trunk: { yaw: -10 } } };
  const right = { posture: { trunk: { yaw: 10 } } };
  const { binding } = Forms.martialArt({
    ...step, kind: "chokuZuki", count: 3, extend: 0.15, pause: 0.25, left, right,
  });
  const stance = binding?.operands?.stance;
  assert.ok(stance?.type === "support" && stance.props.contacts);
  const strokes = stance.props.keys?.filter((key) => key.time.startsWith("stroke"));
  assert.deepEqual(strokes?.map((key) => key.posture), [right.posture, left.posture, right.posture]);
  assert.equal(stance.props.contacts[2]?.target, step.target);
  assert.equal(stance.props.contacts[2]?.end, "relax");
  assert.deepEqual(stance.props.contacts[3]?.target, { type: "site", site: "soleLeft" });
  assert.deepEqual(binding?.timing?.phases.map((phase) => phase.name), [
    "shift", "step", "ready", "stroke1", "draw1", "stroke2", "draw2", "stroke3", "relax", "returned",
  ]);
});

test("a tai chi push keeps both palms open across the forward and returning weight shifts", () => {
  const { binding } = Forms.martialArt({
    ...step, kind: "taiChiPush", push: 3, draw: 2.8, extended: { posture: { trunk: { pitch: 8 } } },
  });
  assert.deepEqual(binding?.timing?.phases.slice(2, 4), [
    { name: "ready", length: 3 }, { name: "stroke", length: 2.8 },
  ]);
  assert.deepEqual(binding?.groups?.hands?.map((part) =>
    part.type === "handShape" && part.props.shape), ["flat", "flat"]);
});

test("every kind brings its own form by its name and mirrors with the stepping foot", () => {
  const kinds = [
    "horseStance", "chokuZuki", "taiChiPush", "frontStance", "karateStanceTransfer", "taiChiTransfer",
    "taekwondoStanceReset", "muayThaiStanceReset", "capoeiraGinga", "sumoShiko", "wingChunStance",
  ] as const;
  for (const kind of kinds)
    for (const lead of ["left", "right"] as const) {
      const { binding } = Forms.martialArt({ kind, lead });
      const names = binding?.timing?.phases.map((phase) => phase.name) ?? [];
      assert.deepEqual(names.slice(0, 4), ["shift", "step", "raised", "ready"], kind);
      assert.deepEqual(names.slice(-3), ["relax", "lowered", "returned"], kind);
      assert.equal(new Set(names).size, names.length, kind);
      const stance = binding?.operands?.stance;
      assert.ok(stance?.type === "support");
      const known: ReadonlySet<string> = new Set([...names, "end"]);
      assert.ok(stance.props.keys?.every((key) => known.has(key.time)), kind);
      const arms = binding?.groups?.hands?.map((part) => {
        assert.ok(part.type === "reachArm");
        assert.ok(part.props.stages.every((stage) => stage.start === undefined || known.has(stage.start)), kind);
        return part.props.side;
      });
      assert.deepEqual(arms, lead === "left" ? ["left", "right"] : ["right", "left"]);
    }
});

test("a series alternates as many punches as it is given, at the given pace", () => {
  const { binding } = Forms.martialArt({ kind: "chokuZuki", count: 2, seconds: { beat: 0.3, hold: 0.1 } });
  assert.deepEqual(binding?.timing?.phases.slice(3, 7), [
    { name: "ready", length: 0.3 },
    { name: "stroke1", length: 0.1, still: true },
    { name: "draw1", length: 0.3 },
    { name: "stroke2", length: 0.1, still: true },
  ]);
});
