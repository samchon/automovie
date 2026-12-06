import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import { supportContactsByIdentity } from "./supportContactsByIdentity";

describe("supportContactsByIdentity", (): void => {
  const contact = (identity: number, placed: number): ISupportContactPlaced => ({
    part: "leftFoot",
    kind: "bear",
    identity,
    placed,
    limb: 0,
  });

  test("indexes each identity by its first contact, leaving gaps undefined", (): void => {
    const first2: ISupportContactPlaced = contact(2, 0);
    const again2: ISupportContactPlaced = contact(2, 1);
    const first0: ISupportContactPlaced = contact(0, 2);
    const byIdentity = supportContactsByIdentity([first2, again2, first0]);
    assert.equal(byIdentity.length, 3);
    assert.equal(byIdentity[0], first0);
    assert.equal(byIdentity[1], undefined);
    assert.equal(byIdentity[2], first2);
  });

  test("indexes nothing for no contacts", (): void => {
    assert.equal(supportContactsByIdentity([]).length, 0);
  });
});
