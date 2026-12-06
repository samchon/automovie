import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDepth } from "./prepareDepth";

type Mechanism = Parameters<typeof prepareDepth>[0];

test("pushes linearly to the depth when the insert stays", () => {
  const depth = prepareDepth({ depth: 0.04 } as Mechanism);
  assert.equal(depth(0), 0);
  assert.ok(Math.abs(depth(0.5) - 0.02) < 1e-15);
  assert.ok(Math.abs(depth(1) - 0.04) < 1e-15);
});

test("goes in and out on a raised cosine when withdrawn, deepest at the middle", () => {
  const depth = prepareDepth({ depth: 0.04, withdraw: true } as Mechanism);
  assert.equal(depth(0), 0);
  assert.ok(Math.abs(depth(0.5) - 0.04) < 1e-15);
  assert.ok(Math.abs(depth(1)) < 1e-15);
  assert.ok(Math.abs(depth(0.25) - depth(0.75)) < 1e-15);
});
