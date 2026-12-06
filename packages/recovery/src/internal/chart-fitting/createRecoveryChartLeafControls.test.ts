import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryChartLeafControls } from "./createRecoveryChartLeafControls";

describe("createRecoveryChartLeafControls", (): void => {
  test("gives one unit leaf sixteen controls, four edges and a twelve-control boundary ring", (): void => {
    const layout = createRecoveryChartLeafControls({ leaves: [{ id: "root", bounds: [0, 1, 0, 1] }], maxControls: 64 });
    assert.equal(layout.controls, 16);
    assert.equal(layout.patches.length, 1);
    assert.deepEqual([...layout.patches[0].controlIds].sort((a: number, b: number): number => a - b), Array.from({ length: 16 }, (_: unknown, k: number): number => k));
    assert.equal(layout.edges.length, 4);
    assert.equal(layout.bindings.length, 4);
    assert.equal(layout.boundary.length, 12);
    assert.deepEqual(layout.relations, []);
  });

  test("shares the four controls of a common edge between side-by-side leaves", (): void => {
    const layout = createRecoveryChartLeafControls({
      leaves: [
        { id: "west", bounds: [0, 0.5, 0, 1] },
        { id: "east", bounds: [0.5, 1, 0, 1] },
      ],
      maxControls: 64,
    });
    // 2 x 16 controls less the 4 on the shared edge.
    assert.equal(layout.controls, 28);
    const [west, east] = layout.patches;
    assert.ok(west !== undefined && east !== undefined);
    const shared: number[] = west.controlIds.filter((id: number): boolean => east.controlIds.includes(id));
    assert.equal(shared.length, 4);
  });

  test("refuses an empty partition, an exhausted budget and a collapsed rectangle", (): void => {
    assert.throws(() => createRecoveryChartLeafControls({ leaves: [], maxControls: 64 }), /nonempty leaf partition/u);
    assert.throws(() => createRecoveryChartLeafControls({ leaves: [{ id: "root", bounds: [0, 1, 0, 1] }], maxControls: 15 }));
    assert.throws(
      () => createRecoveryChartLeafControls({ leaves: [{ id: "root", bounds: [0, 0, 0, 1] }], maxControls: 64 }),
      /positive widths/u,
    );
  });
});
