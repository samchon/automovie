import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { deliveryOutputFrame } from "./deliveryOutputFrame";

describe("deliveryOutputFrame", (): void => {
  test("locates the frame containing an instant, flooring within it", (): void => {
    assert.equal(deliveryOutputFrame({ ticks: 0, timeBase: [1, 1] }, [24, 1]), 0);
    assert.equal(deliveryOutputFrame({ ticks: 1, timeBase: [1, 24] }, [24, 1]), 1);
    assert.equal(deliveryOutputFrame({ ticks: 2999, timeBase: [1, 48_000] }, [24, 1]), 1);
  });

  test("reads an NTSC clock exactly", (): void => {
    // Frame 30 starts at 1.001 s on 30000/1001.
    assert.equal(
      deliveryOutputFrame({ ticks: 1001, timeBase: [1, 1000] }, [30_000, 1001]),
      30,
    );
    assert.equal(
      deliveryOutputFrame({ ticks: 1000, timeBase: [1, 1000] }, [30_000, 1001]),
      29,
    );
  });
});
