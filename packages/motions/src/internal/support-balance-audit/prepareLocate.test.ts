import type { IHumanAuditLattice } from "../motion-audit-timing/IHumanAuditLattice";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareLocate } from "./prepareLocate";

describe("prepareLocate", (): void => {
  // Samples every quarter second from 0 to 2.
  const times: IHumanAuditLattice = { length: 9, at: (i: number): number => i / 4 };
  const locate: (t: number, strict: boolean) => number = prepareLocate(times);

  test("finds the first sample at or after a second", (): void => {
    assert.equal(locate(0, false), 0);
    assert.equal(locate(0.5, false), 2);
    assert.equal(locate(0.6, false), 3);
  });

  test("passes a sample that falls on the second when strict", (): void => {
    assert.equal(locate(0.5, true), 3);
    assert.equal(locate(0.6, true), 3);
  });

  test("returns the sample count past the last sample and zero before the first", (): void => {
    assert.equal(locate(2, true), 9);
    assert.equal(locate(5, false), 9);
    assert.equal(locate(-1, true), 0);
  });

  test("agrees with a linear scan at every sample and between samples", (): void => {
    for (let k = -2; k <= 20; ++k) {
      const t: number = k / 8;
      for (const strict of [false, true]) {
        let expected: number = 0;
        while (
          expected < times.length &&
          (times.at(expected) < t || (strict && times.at(expected) === t))
        )
          ++expected;
        assert.equal(locate(t, strict), expected);
      }
    }
  });
});
