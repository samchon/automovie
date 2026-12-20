import type { IAutoMovieMotionHumanHammerTurn } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanSport as Sport } from "./AutoMovieMotionHumanSport";

test("the second heel takes the first turn's exit and the release inherits only the final turn", () => {
  const posture = { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} };
  function mark(site: string, seconds: number): IAutoMovieMotionHumanHammerTurn.IPlant {
    return { seconds, posture, target: { type: "site", entity: "ring", site } };
  }
  const first = { heel: mark("h1", 1), ball: mark("b1", 2), plant: mark("p1", 3) };
  const second = { heel: mark("h2", 4), ball: mark("b2", 5), plant: mark("p2", 6) };
  const play = Sport.hammerTurn({
    pivot: "left", turns: [first, second],
    windup: { seconds: 0.5, posture }, recovery: { seconds: 1, posture },
    implement: { prop: "hammer", hand: "right", support: "loop", freedom: { type: "fixed" } },
    release: true,
  });
  const binding = play.binding;
  assert.deepEqual(binding?.timing?.names, { heel2: "turn1", turn2: "release" });
  assert.deepEqual(binding?.timing?.phases.map(({ name }) => name), [
    "windup", "heel", "ball1", "plant1", "heel2", "ball2", "plant2", "turn2",
  ]);
  const feet = binding?.operands?.feet;
  assert.ok(feet?.type === "support");
  assert.deepEqual((feet.props.contacts ?? []).filter((c) => c.kind === "pivot").map((c) => c.target), [
    first.heel.target, first.ball.target, second.heel.target, second.ball.target,
  ]);
  const launch = binding?.groups?.arms?.find((part) => part.type === "custodyLaunch");
  assert.ok(launch?.type === "custodyLaunch");
  assert.deepEqual(launch.props, {
    prop: "hammer", sides: ["right"], time: "turn2", aim: { type: "inherit" },
  });
});
