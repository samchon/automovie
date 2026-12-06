import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanAuditBalanceContact } from "./IHumanAuditBalanceContact";
import { prepareArriving } from "./prepareArriving";

const contact = (part: string, start: number, end: number, takes: boolean, foot?: "left" | "right") =>
  ({ contact: { part }, start, end, takes, foot, holds: (t: number): boolean => start <= t && t < end }) as unknown as IHumanAuditBalanceContact;

test("finds a taking contact that starts after now and before the horizon", () => {
  const arriving = prepareArriving([contact("leftHand", 2, 3, true)]);
  assert.equal(arriving(1, 2.5, false), true);
  assert.equal(arriving(1, 2, false), false);
  assert.equal(arriving(2, 2.5, false), false);
  assert.equal(arriving(1, 1, false), false);
});

test("ignores a contact that does not take load", () => {
  assert.equal(prepareArriving([contact("leftHand", 2, 3, false)])(1, 3, false), false);
});

test("ignores an arrival on a part that already holds now", () => {
  const arriving = prepareArriving([contact("leftHand", 0, 1.5, true), contact("leftHand", 2, 3, true)]);
  assert.equal(arriving(1, 2.5, false), false);
  assert.equal(arriving(1.6, 2.5, false), true);
});

test("counts only non-foot arrivals when asked about feet", () => {
  assert.equal(prepareArriving([contact("leftFoot", 2, 3, true, "left")])(1, 2.5, true), false);
  assert.equal(prepareArriving([contact("leftHand", 2, 3, true)])(1, 2.5, true), true);
});
