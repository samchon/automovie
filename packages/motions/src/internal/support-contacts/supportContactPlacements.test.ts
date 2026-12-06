import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { supportContactPlacements } from "./supportContactPlacements";

type Contact = IAutoMovieMotionHumanSupport.IContact;
const foot = (part: "leftFoot" | "rightFoot", extra: Partial<Contact> = {}): Contact => ({ part, kind: "bear", target: "on", ...extra });
const stance = (...contacts: Contact[]) => ({ contacts }) as unknown as IAutoMovieMotionHumanSupport.IStance;

test("keeps a contact's placement and identity while it stays alike across stances", () => {
  const placed = supportContactPlacements([stance(foot("leftFoot"), foot("rightFoot")), stance(foot("leftFoot"), foot("rightFoot"))]);
  assert.deepEqual(
    placed[1]!.contacts.map((c) => [c.placed, c.identity]),
    [
      [0, 0],
      [0, 1],
    ],
  );
});

test("places a stepped or changed contact anew with a fresh identity", () => {
  const placed = supportContactPlacements([
    stance(foot("leftFoot"), foot("rightFoot")),
    stance(foot("leftFoot", { step: true }), foot("rightFoot", { inset: 0.1 })),
  ]);
  assert.deepEqual(
    placed[1]!.contacts.map((c) => [c.placed, c.identity]),
    [
      [1, 2],
      [1, 3],
    ],
  );
});

test("names each contact's limb", () => {
  const [first] = supportContactPlacements([stance(foot("leftFoot"))]);
  assert.ok(first!.contacts[0]!.limb !== undefined);
});
