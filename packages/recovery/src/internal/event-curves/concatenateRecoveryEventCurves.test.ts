import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { concatenateRecoveryEventCurves } from "./concatenateRecoveryEventCurves";
import { createRecoveryEventLine } from "./createRecoveryEventLine";
import { readRecoveryEventEndpointAuthority } from "./readRecoveryEventEndpointAuthority";

describe("concatenateRecoveryEventCurves", (): void => {
  test("joins touching paths under a new name while retaining the original shared-address occurrences", (): void => {
    const incoming = createRecoveryEventLine([0, 0, 0], [3, 0, 0], "incoming");
    const outgoing = createRecoveryEventLine([3, 0, 0], [3, 6, 0], "outgoing");
    const join = concatenateRecoveryEventCurves([incoming, outgoing], "joined");
    assert.equal(join.id, "joined");
    assert.equal(join.closed, false);
    assert.deepEqual(join.pieces.map(({ width, source }) => [width, source.authority]), [
      [3, "incoming.span0"], [6, "outgoing.span0"],
    ]);
    assert.equal(readRecoveryEventEndpointAuthority(join.pieces[0]!, 1), "incoming.knot1");
    assert.equal(readRecoveryEventEndpointAuthority(join.pieces[1]!, 0), "outgoing.knot0");
  });

  test("refuses paths that do not touch and an empty list", (): void => {
    const incoming = createRecoveryEventLine([0, 0, 0], [3, 0, 0], "incoming");
    const outgoing = createRecoveryEventLine([3, 0, 0], [3, 6, 0], "outgoing");
    assert.throws(
      () => concatenateRecoveryEventCurves([outgoing, incoming], "joined"),
      /exact endpoint coefficient/u,
    );
    assert.throws(() => concatenateRecoveryEventCurves([], "joined"), /nonempty paths/u);
  });
});
