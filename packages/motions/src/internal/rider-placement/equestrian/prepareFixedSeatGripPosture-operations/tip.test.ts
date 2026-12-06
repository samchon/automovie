import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import type { IClavicle } from "./IClavicle";
import { tip } from "./tip";

const arm = { tip: { x: 1, y: 0, z: 2 } } as IClavicle;
const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-12;

describe("tip", () => {
  it("leaves the rest tip in place at zero flexion and abduction", () => {
    assert.deepEqual(tip(arm, 0, 0), { x: 1, y: 0, z: 2 });
  });

  it("keeps the tip's length under any flexion and abduction", () => {
    for (const [f, a] of [[0.3, 0.2], [-1.1, 0.7], [2, -0.4]] as const) {
      const p = tip(arm, f, a);
      assert.ok(close(p.x * p.x + p.y * p.y + p.z * p.z, 5));
    }
  });

  it("turns the tip a quarter about +Y by flexion, then lifts it about +Z by abduction", () => {
    const flexed = tip(arm, Math.PI / 2, 0);
    assert.ok(close(flexed.x, 2) && close(flexed.y, 0) && close(flexed.z, -1));
    const raised = tip(arm, Math.PI / 2, Math.PI / 2);
    assert.ok(close(raised.x, 0) && close(raised.y, 2) && close(raised.z, -1));
  });
});
