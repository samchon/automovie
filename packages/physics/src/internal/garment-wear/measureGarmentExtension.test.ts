import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { measureGarmentExtension } from "./measureGarmentExtension";
import { prepareGarmentPanels } from "./prepareGarmentPanels";
import { visitGarmentStrain } from "./visitGarmentStrain";

describe("measureGarmentExtension", (): void => {
  // One face whose grain runs along x, stretched 10 % along it and 5 % across it.
  const topology = {
    indices: [0, 1, 2],
    particles: [0, 1, 2],
    flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    panels: ["front", "front", "front"],
  } as unknown as Parameters<typeof measureGarmentExtension>[0];
  const pattern = prepareGarmentPanels({
    panels: [{ id: "front", grain: { x: 1, y: 0 }, edges: [] }],
  });
  const pose: number[] = [0, 0, 0, 1.1, 0, 0, 0, 1.05, 0];

  it("names the widest stretch with its extensions along the grain and across it", (): void => {
    const { extension, place, yarns } = measureGarmentExtension(topology, pattern, pose);
    assert.ok(Math.abs(extension - 0.1) < 1e-12);
    assert.equal(place, "\"front\" at (0.333, 0.333)");
    const [along, across] = yarns.match(/-?\d+(\.\d+)?(e-?\d+)?/g)!.map(Number);
    assert.ok(Math.abs(along! - 0.1) < 1e-12);
    assert.ok(Math.abs(across! - 0.05) < 1e-12);
    assert.match(yarns, /^, \S+ along its grain and \S+ across it$/);
  });

  it("keeps the yarn basis for every stage and rejects a missing direction", (): void => {
    let reads: number = 0;
    const source = (scale: number) => ({
      panels: [{ id: "front", edges: [], get grain() { ++reads; return { x: 3 * scale, y: 4 * scale }; } }],
    });
    for (const scale of [1, 1e-200, 1e200]) {
      reads = 0;
      const panels = prepareGarmentPanels(source(scale));
      for (const stretch of [1.1, 1, 1.2, 1.1]) {
        const value = measureGarmentExtension(topology, panels, [0, 0, 0, stretch, 0, 0, 0, stretch, 0]);
        assert.ok(Math.abs(value.extension - (stretch - 1)) < 1e-12);
      }
      assert.equal(reads, 1);
    }
    assert.equal(measureGarmentExtension(topology, prepareGarmentPanels(source(0)), pose).extension, Infinity);
    assert.equal(measureGarmentExtension(topology, pattern, new Float64Array(9)).extension, Infinity);
  });

  it("detects pure shear principal stretch sqrt(1.6) under reflection, cyclic permutation, and diagonal-flipped patches", (): void => {
    // Pure shear F with columns (1, 0, 0) and (0.6, 0.8, 0): all 3 edges of unit right triangle stay <= rest length!
    const expectedPrincipal: number = Math.sqrt(1.6);
    const checkPose = (
      topo: Parameters<typeof visitGarmentStrain>[0],
      coords: readonly number[],
      label: string,
    ): void => {
      let seen: number = 0;
      const ok: boolean = visitGarmentStrain(topo, pattern, coords, (_face, principal, area, _shear, warp, weft) => {
        ++seen;
        assert.ok(Math.abs(principal - expectedPrincipal) < 1e-12, `${label}: principal=${principal}`);
        assert.ok(Math.abs(area - 0.8) < 1e-12, `${label}: area=${area}`);
        assert.ok(Math.abs(warp - 1) < 1e-12, `${label}: warp=${warp}`);
        assert.ok(Math.abs(weft - 1) < 1e-12, `${label}: weft=${weft}`);
      });
      assert.equal(ok, true, `${label}: visitGarmentStrain returned false`);
      assert.ok(seen > 0);
      const ext = measureGarmentExtension(topo, pattern, coords);
      assert.ok(Math.abs(ext.extension - (expectedPrincipal - 1)) < 1e-12, `${label}: ext=${ext.extension}`);
    };

    // 1. Base pure shear (edge lengths 1, 1, sqrt(0.8) <= 1, 1, sqrt(2)).
    checkPose(topology, [0, 0, 0, 1, 0, 0, 0.6, 0.8, 0], "pure shear");

    // 2. Reflection: second column (0.6, -0.8, 0).
    checkPose(topology, [0, 0, 0, 1, 0, 0, 0.6, -0.8, 0], "reflected pure shear");

    // 3. Cyclic corner permutation (1, 2, 0).
    const cyclicTopo = {
      ...topology,
      indices: [1, 2, 0],
    } as unknown as Parameters<typeof visitGarmentStrain>[0];
    checkPose(cyclicTopo, [0, 0, 0, 1, 0, 0, 0.6, 0.8, 0], "cyclic permutation");

    // 4. Diagonal-flipped 2-triangle constant-gradient square patch.
    const flat4 = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
    const pos4: number[] = [0, 0, 0, 1, 0, 0, 1.6, 0.8, 0, 0.6, 0.8, 0];
    for (const [diagLabel, indices] of [
      ["diag 0-2", [0, 1, 2, 0, 2, 3]],
      ["diag 1-3", [0, 1, 3, 1, 2, 3]],
    ] as const) {
      const patchTopo = {
        indices,
        particles: [0, 1, 2, 3],
        flat: flat4,
        panels: ["front", "front", "front", "front"],
      } as unknown as Parameters<typeof visitGarmentStrain>[0];
      checkPose(patchTopo, pos4, diagLabel);
    }
  });
});
