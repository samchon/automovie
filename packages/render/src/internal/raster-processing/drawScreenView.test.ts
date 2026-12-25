import { SCREEN_VIEW } from "./SCREEN_VIEW";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { PQ } from "./PQ";
import { drawScreenView } from "./drawScreenView";
import { encodeSrgb } from "./encodeSrgb";

/** View one pixel whose channels are the given 16-bit shares. */
function view(transfer: "pq" | "hlg", primaries: "bt709" | "bt2020", values: readonly [number, number, number]): number[] {
  const data: Uint16Array = Uint16Array.from([...values.map((value: number): number => Math.round(value * 65_535)), 65_535]);
  return [...drawScreenView({ width: 1, height: 1, data }, { transfer, primaries }).pixels];
}

describe("drawScreenView", (): void => {
  test("leaves light below the knee as it is and brings the peak to white", (): void => {
    for (const light of [1, 10, 40]) {
      const value: number = PQ.encode(light);
      const byte: number = Math.round(255 * encodeSrgb(light / SCREEN_VIEW.white));
      assert.deepEqual(view("pq", "bt709", [value, value, value]), [byte, byte, byte, 255]);
    }
    for (const light of [1_000, 4_000]) {
      const value: number = PQ.encode(light);
      assert.deepEqual(view("pq", "bt709", [value, value, value]), [255, 255, 255, 255]);
    }
    assert.deepEqual(view("pq", "bt2020", [0, 0, 0]), [0, 0, 0, 255]);
  });

  test("grows with light, and keeps white white in either primaries", (): void => {
    for (const transfer of ["pq", "hlg"] as const) {
      let last: number = -1;
      for (let step: number = 0; step <= 20; ++step) {
        const value: number = (step / 20) * (transfer === "pq" ? PQ.encode(SCREEN_VIEW.peak) : 1);
        const [r, g, b] = view(transfer, "bt2020", [value, value, value]) as [number, number, number, number];
        assert.ok(r >= last && Math.abs(r - g) <= 1 && Math.abs(g - b) <= 1);
        last = r;
      }
      assert.equal(last, 255);
    }
  });

  test("shows the same light alike from PQ and HLG", (): void => {
    // An HLG value of 0.75 is the 203 cd/m2 of a white page on a display of 1,000.
    const value: number = PQ.encode(SCREEN_VIEW.white);
    assert.ok(Math.abs(view("hlg", "bt2020", [0.75, 0.75, 0.75])[0]! - view("pq", "bt2020", [value, value, value])[0]!) <= 1);
  });
});
