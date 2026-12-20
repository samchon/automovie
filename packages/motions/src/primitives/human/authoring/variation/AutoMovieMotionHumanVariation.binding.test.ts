import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";

test("a profile and a segment chain remain independent of any resolved performer", () => {
  assert.deepEqual(AutoMovieMotionHumanVariation.profile({ kind: "child", age: 8 }), {
    type: "profile", props: { kind: "child", age: 8 },
  });
  assert.deepEqual(AutoMovieMotionHumanVariation.coordination({ segments: 3, duration: 2 }), {
    type: "coordination", props: { segments: 3, duration: 2 },
  });
});

test("a default request and a duration reference preserve the same key and load", () => {
  const props = { key: "grip.load", load: 2 } as const;
  assert.deepEqual(AutoMovieMotionHumanDefaults.value(props), { type: "default", props });
  assert.deepEqual(AutoMovieMotionHumanDefaults.number(props), { type: "default", ...props });
});

test("target width, free travel and repeated stimuli keep their separate meanings", () => {
  assert.deepEqual(AutoMovieMotionHumanVariation.accuracy({ reach: 0.4, target: 0.02 }), {
    type: "aimed", reach: 0.4, target: 0.02,
  });
  assert.deepEqual(AutoMovieMotionHumanVariation.transport({ reach: 0.4 }), {
    type: "transport", reach: 0.4,
  });
  assert.deepEqual(AutoMovieMotionHumanVariation.reaction({ sense: "heard", stimulus: "bell", repeat: 2 }), {
    type: "latency", sense: "heard", stimulus: "bell", repeat: 2,
  });
});
