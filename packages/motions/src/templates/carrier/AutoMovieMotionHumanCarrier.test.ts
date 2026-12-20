import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession } from "../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanCarrier as Carrier } from "./AutoMovieMotionHumanCarrier";

const arrival = { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const steps = { lead: "left", length: 0.45, period: 0.6, swing: 0.7, lift: 0.08 } as const;
const cart: Carrier.IPushCart = {
  carrier: "cart", steps, arrival, resistance: { type: "force", newtons: 10 },
  handles: [{ side: "left", site: "leftHandle" }, { side: "right", site: "rightHandle" }],
};

for (const play of [
  Carrier.approachCart({ cart: "cart", station: { type: "world", transform: arrival }, steps, reach: 0.4 }),
  Carrier.holdHandles({ on: "cart", duration: 1, transition: 0.2 }),
  Carrier.push({ ...cart, direction: "push", to: arrival.position }),
  Carrier.pushCart({ ...cart, to: arrival.position }),
]) {
  test(`${play.name} refuses the unstaged cart`, () => {
    const location = {
      file: "packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts", line: 24, column: 20,
    };
    const result = motionSession().motion.prepare({
      type: "performance", id: "missing", location,
      performers: [humanPerformer(location, "pusher", [play])],
    });
    assert.ok(!result.success);
    assert.ok(result.errors.some((finding) =>
      finding.path.length > 0 && JSON.stringify(finding).includes("cart"),
    ), JSON.stringify(result.errors));
  });
}

test("a retained push keeps the walker's offset and omits the release after settling", () => {
  const { binding } = Carrier.pushCart({ ...cart, retain: true, settle: 0.5, blend: 0.3 });
  const route = binding?.operands?.walk;
  const load = binding?.operands?.load;
  assert.ok(route?.type === "travel" && load?.type === "custodyPush");
  assert.deepEqual(route.props.target, {
    type: "kept", of: { type: "root" }, from: { type: "root", entity: "cart" },
    to: { type: "world", transform: arrival },
  });
  assert.equal(route.props.end, "stop");
  assert.equal(load.props.release, undefined);
  assert.deepEqual(binding?.interrupts?.stand?.[0]?.keep, ["grip"]);
});

test("a docking refusal keeps the missing dock surfaces and the co-moving requirement", () => {
  const result = Carrier.supportTransfer({
    from: { prop: "boat", surface: "deck" }, to: { prop: "dock", surface: "deck" },
    docking: "co-moving", lead: "left", duration: 2,
  });
  assert.equal(result.success, false);
  assert.equal(result.errors[0]?.path, "supportTransfer.docking");
  assert.equal(result.errors[0]?.kind, "service");
  assert.equal(result.value, null);
});
