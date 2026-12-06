import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFirstHumanBinding } from "./prepareFirstHumanBinding";

describe("prepareFirstHumanBinding", () => {
  test("prepares nothing until read, then once, returning the same reader to every later read", () => {
    let prepared: number = 0;
    const reader: () => { id: number } = prepareFirstHumanBinding((): { id: number } => ({ id: ++prepared }));
    assert.equal(prepared, 0);
    const first: { id: number } = reader();
    assert.equal(reader(), first);
    assert.equal(reader(), first);
    assert.equal(prepared, 1);
  });
});
