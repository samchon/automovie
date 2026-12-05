import { assert, describe, test } from "../../../../../test/src/support/unit";
import { concatenateRecoveryEventCurves } from "./concatenateRecoveryEventCurves";
import { createRecoveryEventLine } from "./createRecoveryEventLine";
import { readRecoveryEventEndpointAuthority } from "./readRecoveryEventEndpointAuthority";

describe("native endpoint authorities", (): void => {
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
    assert.throws(
      () => concatenateRecoveryEventCurves([outgoing, incoming], "joined"),
      /exact endpoint coefficient/u,
    );
    assert.throws(() => concatenateRecoveryEventCurves([], "joined"), /nonempty paths/u);
  });

  test("maps a reversed endpoint by native coordinate and leaves interior cuts unnamed", (): void => {
    const piece = createRecoveryEventLine([0, 0, 0], [6, 0, 0], "a").pieces[0]!;
    const reverse = { ...piece, source: { ...piece.source, start: 1, end: 0.5 } };
    assert.equal(readRecoveryEventEndpointAuthority(reverse, 0), "a.knot1");
    assert.equal(readRecoveryEventEndpointAuthority(reverse, 1), null);
    assert.throws(
      () => readRecoveryEventEndpointAuthority({ ...piece, source: { ...piece.source, end: 1.25 } }, 1),
      /normalized native parameter/u,
    );
  });
});
