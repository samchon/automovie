import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shotBeat } from "./shotBeat";

describe("shotBeat", (): void => {
  test("strips one leading shot: prefix", (): void => {
    assert.equal(shotBeat("shot:arrival"), "arrival");
    assert.equal(shotBeat("shot:shot:echo"), "shot:echo");
    assert.equal(shotBeat("shot:"), "");
  });

  test("keeps an id without the prefix, including one that only contains it", (): void => {
    for (const id of ["arrival", "Shot:arrival", "a/shot:b", ""]) assert.equal(shotBeat(id), id);
  });
});
