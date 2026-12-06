import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { SupportContactForm } from "./SupportContactForm";
import { prepareSupportContactSwing } from "./prepareSupportContactSwing";

const kinds: string[] = [];
const form = ((contact: { kind: string }) => {
  kinds.push(contact.kind);
  return (point: { x: number; y: number; z: number }) => ({ target: { bone: "leftHand", goal: point } });
}) as unknown as SupportContactForm;
const swing = prepareSupportContactSwing(form, { part: "leftHand", kind: "plant" } as never, 0.1);

test("bears the contact on its way, whatever kind it lands as", () => {
  assert.deepEqual(kinds, ["bear"]);
});

test("passes over the midpoint, risen above the higher end", () => {
  assert.deepEqual(swing({ x: 0, y: 0.2, z: 0 }, { x: 1, y: 0.5, z: 2 })?.goal, { x: 0.5, y: 0.6, z: 1 });
  assert.deepEqual(swing(null, { x: 1, y: 0.5, z: 2 })?.goal, { x: 1, y: 0.6, z: 2 });
});

test("passes through a given waypoint, and nowhere without either end", () => {
  assert.deepEqual(swing(null, null, { x: 3, y: 3, z: 3 })?.goal, { x: 3, y: 3, z: 3 });
  assert.equal(swing(null, null), null);
});
