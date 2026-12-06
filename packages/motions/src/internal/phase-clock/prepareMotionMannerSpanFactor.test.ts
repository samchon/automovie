import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionMannerSpanFactor } from "./prepareMotionMannerSpanFactor";

test("gives an explicit fixed span priority over a default hold", () => {
  const span: (opening: string) => number = prepareMotionMannerSpanFactor(
    { tempo: 0.5, hold: 1.75 },
    { fixed: ["ready"] },
  );

  assert.deepEqual(["start", "ready", "strokeEnd", "finish"].map(span), [
    0.5,
    1,
    1.75,
    0.5,
  ]);
});

test("replaces the default holds when the authored hold set is empty", () => {
  const span: (opening: string) => number = prepareMotionMannerSpanFactor(
    { tempo: 0.5, hold: 1.75 },
    { holds: [], fixed: ["recover"] },
  );

  assert.deepEqual(["ready", "strokeEnd", "recover"].map(span), [0.5, 0.5, 1]);
});
