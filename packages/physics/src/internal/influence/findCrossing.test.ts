import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findCrossing } from "./findCrossing";
import { findRise } from "./findRise";

describe("findCrossing", (): void => {
  test("stops at the requested time tolerance and requires zero extra reads when already bracketed", (): void => {
    let reads: number = 0;
    const [b0, a0] = findCrossing(
      (t) => {
        ++reads;
        return t - 0.5;
      },
      [0.4995, -0.0005],
      [0.5005, 0.0005],
      0.002,
    );
    assert.equal(reads, 0, "bracket already within tolerance must not evaluate");
    assert.equal(b0, 0.4995);
    assert.equal(a0, 0.5005);

    // Step discontinuity on [0, 1] at 0.37 with width = 1/4096 takes <= 16 reads (vs 30+ to 2^-30 s).
    reads = 0;
    const [b1, a1] = findCrossing(
      (t) => {
        ++reads;
        return t < 0.37 ? -1 : 1;
      },
      [0, -1],
      [1, 1],
      1 / 4096,
    );
    assert.ok(b1 < 0.37 && a1 >= 0.37);
    assert.ok(a1 - b1 <= 1 / 4096);
    assert.ok(reads <= 20, `step crossing took ${reads} reads at 1/4096 s`);
  });

  test("P1: findRise threads caller width tolerance to findCrossing", (): void => {
    let reads: number = 0;
    const hit = findRise(
      (t) => {
        ++reads;
        return t < 0.37 ? -1 : 1;
      },
      [0, 1],
      1 / 256,
    );
    assert.ok(hit !== null && hit >= 0.37 && hit <= 0.37 + 1 / 256);
    // 2 endpoint reads + <= 12 crossing reads at width=1/256 (pre-fix ignored width and refined to 2^-20 in 22+ reads).
    assert.ok(reads <= 14, `P1: findRise at width=1/256 took ${reads} reads`);
  });

  test("findRise detects narrow one-turn peaks close to either interval endpoint", (): void => {
    // Peak at 0.25004 with half-width 2e-5 (closer to 0.25 than the old fixed 1/8192 probe).
    const nearLeft = (t: number): number => {
      const u: number = (t - 0.25004) / 0.00002;
      return 1 - u * u;
    };
    const riseLeft: number | null = findRise(nearLeft, [0.25, 0.5]);
    assert.ok(riseLeft !== null, "expected rise near left endpoint");
    assert.ok(Math.abs(riseLeft - 0.25002) <= 1e-8, `got ${riseLeft}`);

    // Symmetric peak close to the right endpoint 0.5.
    const nearRight = (t: number): number => {
      const u: number = (t - 0.49996) / 0.00002;
      return 1 - u * u;
    };
    const riseRight: number | null = findRise(nearRight, [0.25, 0.5]);
    assert.ok(riseRight !== null, "expected rise near right endpoint");
    assert.ok(Math.abs(riseRight - 0.49994) <= 1e-8, `got ${riseRight}`);
  });
});
