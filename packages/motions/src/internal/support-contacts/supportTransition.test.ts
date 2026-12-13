import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import type { ISupportContactStance } from "./ISupportContactStance";
import { supportTransition } from "./supportTransition";

describe("supportTransition", (): void => {
  const contact: ISupportContactPlaced = {
    part: "leftHand", kind: "bear", identity: 0, placed: 0, limb: 2,
  };
  const a: ISupportContactStance = {
    contacts: [contact],
    prefer: { pitch: 0, roll: 0, joints: {} },
  };
  function to(b: ISupportContactStance): ReturnType<typeof supportTransition> {
    return supportTransition(b, 1, [a, b]);
  }

  test("retains only the same authored hold on a stationary datum", (): void => {
    assert.ok(to({ ...a, duration: 2, event: "held" }).stationary);
    assert.ok(!to({ ...a, turn: 45 }).stationary);
    assert.ok(!to({ ...a, free: ["leftHand"] }).stationary);
    assert.ok(!to({ ...a, prefer: { ...a.prefer!, pitch: 10 } }).stationary);
    assert.ok(!to({ ...a, contacts: [{ ...contact, target: "on" }] }).stationary);
  });

  test("an explicit replacement steps the same chain while a release does not", (): void => {
    const next: ISupportContactPlaced = { ...contact, identity: 1, placed: 1 };
    const step: ReturnType<typeof supportTransition> = to({ ...a, contacts: [next] });
    assert.equal(step.stationary, false);
    assert.deepEqual(step.moved, [next]);
    assert.equal(step.from(next), contact);
    assert.deepEqual(step.kept, []);
    const released: ReturnType<typeof supportTransition> =
      to({ ...a, contacts: [next], free: ["leftHand"] });
    assert.deepEqual(released.moved, []);
    assert.deepEqual(released.added, [next]);
  });
});
