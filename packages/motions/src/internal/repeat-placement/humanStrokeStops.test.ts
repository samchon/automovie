import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanStrokeStops } from "./humanStrokeStops";

test("humanStrokeStops rests at each cycle bound and the swing's turn", () => {
  assert.deepEqual(humanStrokeStops({ bounds: [0, 1, 3], amplitudes: [1, 1], variations: [] }), [0, 0.5, 1, 2, 3]);
});

test("humanStrokeStops places given rests by their share of each cycle", () => {
  assert.deepEqual(humanStrokeStops({ bounds: [2, 4], amplitudes: [1], variations: [] }, [0.25, 0.75]), [2, 2.5, 3.5, 4]);
  assert.deepEqual(humanStrokeStops({ bounds: [2, 4], amplitudes: [1], variations: [] }, []), [2, 4]);
});
