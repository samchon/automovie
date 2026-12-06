import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import type { IStep } from "./IStep";
import { oneFootAtATime } from "./oneFootAtATime";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

function hold(type: "hand" | "foot", side: "left" | "right", site: string): IAutoMovieMotionHumanBase.IHold {
  return { effector: { type, side }, target: { type: "site", entity: "rope", site } };
}
function step(time: string, left: string, right: string): IStep {
  return {
    stance: { time, holds: [hold("hand", "left", "h"), hold("hand", "right", "h"), hold("foot", "left", left), hold("foot", "right", right)] },
    duration: 0.8,
  };
}

test("moves the left foot alone before both feet change", () => {
  const out: IStep[] = oneFootAtATime([step("a", "f1", "f1"), step("b", "f2", "f2")]);
  assert.deepEqual(out.map((s) => s.stance.time), ["a", "bLeft", "b"]);
  const between = out[1]!.stance.holds;
  // Both hands still bear, the left foot is on its new place and the right on its old one.
  assert.equal(between.filter((h) => h.effector.type === "hand").length, 2);
  assert.deepEqual(between.find((h) => h.effector.type === "foot" && h.effector.side === "left")?.target, hold("foot", "left", "f2").target);
  assert.deepEqual(between.find((h) => h.effector.type === "foot" && h.effector.side === "right")?.target, hold("foot", "right", "f1").target);
  assert.equal(out[1]!.duration, 0.8);
});

test("inserts nothing when only one foot changes", () => {
  const steps: IStep[] = [step("a", "f1", "f1"), step("b", "f2", "f1"), step("c", "f2", "f3")];
  assert.deepEqual(oneFootAtATime(steps).map((s) => s.stance.time), ["a", "b", "c"]);
});

test("inserts nothing for a first stance or a footless one", () => {
  const free: IStep = { stance: { time: "hang", holds: [hold("hand", "left", "h")] }, duration: 1 };
  assert.deepEqual(oneFootAtATime([step("a", "f1", "f1")]).map((s) => s.stance.time), ["a"]);
  assert.deepEqual(oneFootAtATime([free, step("b", "f2", "f2")]).map((s) => s.stance.time), ["hang", "b"]);
});
