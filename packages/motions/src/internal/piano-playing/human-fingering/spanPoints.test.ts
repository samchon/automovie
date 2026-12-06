import { spanPoints } from "./spanPoints";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("scores stretch at two a semitone and large span at one with the thumb", () => {
  // 1-2: MaxComf 8, MaxRel 5. A tenth stretches 2 past comfort and 5 past
  // the relaxed span: 2 * 2 + 1 * 5.
  assert.equal(spanPoints(1, 2, 10), 9);
  // Inside MinRel 1 to MaxRel 5 and the comfortable span: no points.
  assert.equal(spanPoints(1, 2, 2), 0);
  // A unison is one semitone below MinRel 1, the small span with the thumb.
  assert.equal(spanPoints(1, 2, 0), 1);
});

test("doubles the span rate without the thumb", () => {
  // 2-3: MaxComf 3, MinRel 1, MaxRel 2.
  assert.equal(spanPoints(2, 3, 1), 0);
  // A major third: 2 * (4 - 3) stretch and 2 * (4 - 2) large span.
  assert.equal(spanPoints(2, 3, 4), 6);
});
