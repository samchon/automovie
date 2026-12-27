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

  it("measures the weft across a narrow side seam before and after clearing and joining", () => {
    // Actual peak faces on two cuts at 986f88d4a95. Each row is the pattern
    // point and the world point before and after that operation, in metres.
    const upright = prepareGarmentPanels({
      panels: [{ id: "front", grain: { x: 0, y: 1 }, edges: [] }],
    });
    for (const triangle of [
      // Clearing, vertices 12, 696, 11.
      [
        [[0.1480345673058869, -0.3347135088350059],
          [0.24648762083110015, 1.1117710041468774, -0.10967624639200903],
          [0.24468342812215416, 1.1121831055984268, -0.11148043910102871]],
        [[0.14802799451080018, -0.33575975386652623],
          [0.24649226849907735, 1.110724759115357, -0.10967159872403184],
          [0.24687913778443607, 1.1106754895480506, -0.10928472943870073]],
        [[0.1480345673058869, -0.35386693381798157],
          [0.24648762083110015, 1.0926175791639017, -0.10967624639200903],
          [0.24627156455538676, 1.0926211227191045, -0.10989230266772104]],
      ],
      // Joining, vertices 702, 208, 209.
      [
        [[-0.14802799451080018, -0.3357597538665262],
          [-0.09619058875755937, 1.109133862146902, -0.1175936176578684],
          [-0.09619058875755937, 1.109133862146902, -0.1175936176578684]],
        [[-0.1480345673058869, -0.33471350883500584],
          [-0.09540328477683643, 1.1101751104079922, -0.11762589459133979],
          [0.09274156096678268, 1.110063203742553, -0.11754784522939465]],
        [[-0.1480345673058869, -0.35386693381798157],
          [-0.10116792802361425, 1.0932821872348026, -0.12433805515594987],
          [0.06265469152649103, 1.0932024357944874, -0.1238450204451082]],
      ],
      // Clearing, vertices 414, 759, 413.
      [
        [[-0.1553924092422428, -0.3560089683202962],
          [0.24304030629907158, 1.209047902120611, 0.11487902632010503],
          [0.24483452037988576, 1.209637740051034, 0.11308481223941756]],
        [[-0.15541081252324346, -0.35658015711920743],
          [0.2430272932142799, 1.2084767133216998, 0.11489203940489669],
          [0.2425643390529279, 1.2084486365241947, 0.11535499356628828]],
        [[-0.15542921580424413, -0.3756744876758399],
          [0.24301428012948828, 1.1893823827650674, 0.11490505248968834],
          [0.2432001279148749, 1.1893861363197258, 0.11471920470429993]],
      ],
      // Joining, vertices 412, 759, 411.
      [
        [[-0.15542921580424413, -0.3571513459181186],
          [0.05745686797499925, 1.1998543243340132, 0.14149042971522913],
          [0.05661393423973771, 1.1994826796899998, 0.14040765675402767]],
        [[-0.15541081252324346, -0.35658015711920743],
          [0.05734166682658977, 1.200430968732281, 0.141208736533492],
          [0.05734166682658977, 1.200430968732281, 0.141208736533492]],
        [[-0.15542921580424413, -0.3386282041603973],
          [0.051083096776107145, 1.216100508527194, 0.1297660947136658],
          [0.04938137457446028, 1.2160310689531375, 0.12937596348613675]],
      ],
    ] as const) {
      // Intersect the horizontal yarn through the middle corner with the
      // opposite side, independently of the strain tensor and the face order.
      const [low, mid, high] = [...triangle].sort((a, b) => a[0][1] - b[0][1]);
      assert.ok(low && mid && high);
      const t = (mid[0][1] - low[0][1]) / (high[0][1] - low[0][1]);
      const across = (a: number, b: number, c: number) => b - (a + t * (c - a));
      const width = Math.abs(across(low[0][0], mid[0][0], high[0][0]));
      assert.ok(width > 6e-6 && width < 19e-6);
      const flat = triangle.map(([[x, y]]) => ({ x, y }));
      for (const step of [1, 2] as const) {
        const span = mid[step].map((b, k) => across(low[step][k]!, b, high[step][k]!));
        const length = Math.sqrt(span.reduce((sum, v) => sum + v * v, 0));
        const points = triangle.flatMap((row) => [...row[step]]);
        const seen: number[] = [];
        assert.ok(visitGarmentStrain({ ...topology, flat }, upright, points, (_i, _s, _a, _h, _warp, weft) => {
          seen.push(weft);
        }));
        assert.equal(seen.length, 1);
        assert.ok(Math.abs(seen[0]! * width - length) < 1e-9 * length);
      }
    }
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
