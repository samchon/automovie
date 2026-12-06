import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { ISprintSetChainProps } from "./ISprintSetChainProps";
import { sprintStartSetChain } from "./sprintStartSetChain";

/** A set chain: a shank, thigh and trunk on a fixed ankle, wrists ahead. */
const PROPS: ISprintSetChainProps = {
  ankle: { u: 0, v: 0.1 },
  wrist: { u: 0.75, v: 0 },
  shank: 0.45,
  thigh: 0.45,
  trunk: 0.6,
  arm: 0.6,
  knee: 90,
  hip: 60,
};

function distance(
  a: { u: number; v: number },
  b: { u: number; v: number },
): number {
  return Math.hypot(a.u - b.u, a.v - b.v);
}

describe("sprintStartSetChain", () => {
  test("hangs the shoulders an arm's reach above the wrists", () => {
    const set = sprintStartSetChain(PROPS);
    assert.ok(set !== undefined);
    assert.ok(
      Math.abs(distance(set.shoulders, PROPS.wrist) - PROPS.arm) <= 1e-12,
      `${distance(set.shoulders, PROPS.wrist)}`,
    );
    // A right knee angle puts the hip on the hypotenuse of shank and thigh.
    assert.ok(
      Math.abs(
        distance(set.hip, PROPS.ankle) - Math.hypot(PROPS.shank, PROPS.thigh),
      ) < 1e-12,
    );
    assert.ok(Math.abs(distance(set.hip, set.shoulders) - PROPS.trunk) < 1e-12);
    // Admitted: the shoulders ahead of the hip and above the wrists.
    assert.ok(set.shoulders.u > set.hip.u);
    assert.ok(set.shoulders.v > PROPS.wrist.v);
  });

  test("refuses wrists no elevation of the shank reaches", () => {
    assert.equal(
      sprintStartSetChain({ ...PROPS, wrist: { u: 5, v: 0 } }),
      undefined,
    );
  });

  test("scans the quarter turn by degrees and halves each crossing fifty times", () => {
    // `arm` is read once per chain placed: once per scanned degree, and fifty
    // times inside each crossing besides its root.
    let reads: number = 0;
    const props: ISprintSetChainProps = {
      ...PROPS,
      get arm(): number {
        ++reads;
        return PROPS.arm;
      },
    };
    sprintStartSetChain(props);
    const scanned: number = 89;
    const crossings: number = (reads - scanned) / 51;
    assert.ok(Number.isInteger(crossings) && crossings >= 1, `${reads} reads`);
  });
});
