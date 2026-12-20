import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPlay as Play } from "./AutoMovieMotionHumanPlay";

test("three pumps keep the fist until the selected sign opens and holds", () => {
  const curled = { flexion: [40, 60, 30] } as const;
  const straight = { flexion: [0, 0, 0] } as const;
  const fist = { thumb: curled, index: curled, middle: curled, ring: curled, little: curled };
  const round = Play.rockPaperScissors({
    side: "right", sign: "scissors", beat: 0.4, rise: 0.15, hold: 1,
    recover: 0.5, flexion: 60, pump: 25, fist,
    signs: {
      rock: fist,
      scissors: { ...fist, index: straight, middle: straight },
      paper: { thumb: straight, index: straight, middle: straight, ring: straight, little: straight },
    },
  });
  assert.deepEqual(round.binding?.timing?.phases.map((phase) => phase.name), [
    "ready", "pump1", "pump1Peak", "pump2", "pump2Peak", "pump3", "pump3Peak",
    "show", "reveal", "relax",
  ]);
  const hand = round.binding?.groups?.round?.[1];
  assert.ok(hand?.type === "handSequence");
  const keys = hand.props.keys;
  assert.deepEqual(keys.map((key) => key.time), ["pump1", "show", "reveal", "relax"]);
  assert.deepEqual(keys[2]?.digits, keys[3]?.digits);
  assert.deepEqual(keys[2]?.digits[1], { type: "pose", digit: "index", ...straight });
  assert.deepEqual(keys[2]?.digits[3], { type: "pose", digit: "ring", ...curled });
});

