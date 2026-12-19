import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanCarrier } from "./AutoMovieMotionHumanCarrier";
import { humanTemplateFixture } from "../../internal/test/motions/humanTemplateFixture";
import { readMotionFinding } from "../../internal/test/motions/readMotionFinding";

const ARRIVAL = {
  position: { x: 0, y: 0, z: 1 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** approachCart refuses a cart whose handles are not staged. */
test("carrier approachCart refuses an unstaged cart", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanCarrier.approachCart(
    fixture.context({ cart: "cart" }),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** holdHandles refuses a carrier whose grip handles are not staged. */
test("carrier holdHandles refuses an unstaged carrier", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanCarrier.holdHandles(
    fixture.context({ on: "cart", duration: 1, transition: 0.2 }),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** supportTransfer refuses named dock surfaces that are not staged. */
test("carrier supportTransfer refuses an unstaged dock surface", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanCarrier.supportTransfer(
    fixture.context({
      to: { prop: "dock", surface: "deck" },
      lead: "left",
      duration: 1,
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** push refuses a carrier whose handles and load are not staged. */
test("carrier push refuses an unstaged loaded carrier", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanCarrier.push(
    fixture.context({
      carrier: "cart",
      handles: [
        { side: "left", site: "leftHandle" },
        { side: "right", site: "rightHandle" },
      ],
      direction: "push",
      resistance: { type: "force", newtons: 10 },
      to: { x: 0, y: 0, z: 1 },
      arrival: ARRIVAL,
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** pushCart refuses a forward cart push when the cart is not staged. */
test("carrier pushCart refuses an unstaged forward cart", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanCarrier.pushCart(
    fixture.context({
      carrier: "cart",
      handles: [
        { side: "left", site: "leftHandle" },
        { side: "right", site: "rightHandle" },
      ],
      resistance: { type: "force", newtons: 10 },
      to: { x: 0, y: 0, z: 1 },
      arrival: ARRIVAL,
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});
