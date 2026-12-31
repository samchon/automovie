import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderStyle } from "../../scene/material/AutoMovieRenderStyle";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import type { ISmoothCartoonNormalsPiece } from "./ISmoothCartoonNormalsPiece";
import { collectCartoonUnits } from "./collectCartoonUnits";
import { prepareCartoonIllustration } from "./prepareCartoonIllustration";
import { prepareCartoonNormals } from "./prepareCartoonNormals";
import { smoothCartoonNormals } from "./smoothCartoonNormals";

describe("smoothCartoonNormals", (): void => {
  /** A flat sheet of columns from..to, whose normals rock along x as a wave. */
  function sheet(
    from: number,
    to: number,
    step: number,
    wavelength: number,
  ): ISmoothCartoonNormalsPiece {
    const rows: number = Math.round(0.06 / step);
    const positions: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];
    const wide: number = to - from + 1;
    for (let j: number = 0; j <= rows; ++j)
      for (let i: number = from; i <= to; ++i) {
        const x: number = i * step;
        const tilt: number = TILT * AutoMovieGeometryMath.sin((2 * Math.PI * x) / wavelength);
        positions.push(x, j * step, 0);
        normals.push(tilt, 0, Math.sqrt(1 - tilt * tilt));
        if (i === to || j === rows) continue;
        const a: number = j * wide + i - from;
        indices.push(a, a + 1, a + wide + 1, a, a + wide + 1, a + wide);
      }
    return {
      positions: Float32Array.from(positions),
      normals: Float32Array.from(normals),
      indices: Uint32Array.from(indices),
    };
  }

  const TILT: number = 0.1;

  /** The largest tilt along the middle row, away from the open borders. */
  function crest(normals: Float32Array, piece: ISmoothCartoonNormalsPiece): number {
    let most: number = 0;
    for (let i: number = 0; i < normals.length; i += 3)
      if (
        Math.abs(piece.positions[i]! - 0.03) < 0.012 &&
        Math.abs(piece.positions[i + 1]! - 0.03) < 0.001
      )
        most = Math.max(most, Math.abs(normals[i]!));
    return most;
  }

  test("weakens a wave as heat flowing for the stated length does, on a coarse and a fine sheet", (): void => {
    // A Gaussian of deviation r scales a wave of wavenumber k by exp(-k² r² / 2).
    const radius: number = 0.003;
    const wavelength: number = 0.02;
    const phase: number = (2 * Math.PI * radius) / wavelength;
    const expected: number = TILT * AutoMovieGeometryMath.exp(-0.5 * phase * phase);
    for (const step of [0.001, 0.002]) {
      const piece: ISmoothCartoonNormalsPiece = sheet(0, Math.round(0.06 / step), step, wavelength);
      const [smoothed]: Float32Array[] = smoothCartoonNormals([piece], radius);
      const found: number = crest(smoothed!, piece);
      assert.ok(
        Math.abs(found / expected - 1) < 0.06,
        `${step} m: ${found}, not ${expected}`,
      );
    }
  });

  test("reaches a length that is eight edges of the mesh long", (): void => {
    const radius: number = 0.008;
    const wavelength: number = 0.04;
    const piece: ISmoothCartoonNormalsPiece = sheet(0, 60, 0.001, wavelength);
    const [smoothed]: Float32Array[] = smoothCartoonNormals([piece], radius);
    const phase: number = (2 * Math.PI * radius) / wavelength;
    const expected: number = TILT * AutoMovieGeometryMath.exp(-0.5 * phase * phase);
    const found: number = crest(smoothed!, piece);
    assert.ok(Math.abs(found / expected - 1) < 0.06, `${found}, not ${expected}`);
  });

  test("gives the corners of a joint the normals of the undivided surface", (): void => {
    const whole: ISmoothCartoonNormalsPiece = sheet(0, 60, 0.001, 0.02);
    const halves: ISmoothCartoonNormalsPiece[] = [
      sheet(0, 27, 0.001, 0.02),
      sheet(27, 60, 0.001, 0.02),
    ];
    const [one]: Float32Array[] = smoothCartoonNormals([whole], 0.004);
    const parts: Float32Array[] = smoothCartoonNormals(halves, 0.004);
    const known: Map<string, number> = new Map();
    for (let i: number = 0; i < one!.length; i += 3)
      known.set(place(whole, i), i);
    parts.forEach((part: Float32Array, index: number): void => {
      for (let i: number = 0; i < part.length; i += 3) {
        const at: number = known.get(place(halves[index]!, i))!;
        for (let c: number = 0; c < 3; ++c)
          assert.ok(Math.abs(part[i + c]! - one![at + c]!) < 1e-5);
      }
    });

    function place({ positions }: ISmoothCartoonNormalsPiece, i: number): string {
      return `${Math.round(positions[i]! * 1e4)} ${Math.round(positions[i + 1]! * 1e4)}`;
    }
  });

  test("leaves a corner that no triangle uses as it was", (): void => {
    const [smoothed]: Float32Array[] = smoothCartoonNormals(
      [{
        positions: Float32Array.from([0, 0, 0, 1, 0, 0, 0, 1, 0, 5, 5, 5]),
        normals: Float32Array.from([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0]),
        indices: Uint32Array.from([0, 1, 2]),
      }],
      0.01,
    );
    assert.deepEqual([...smoothed!.slice(9)], [0, 1, 0]);
  });

  test("reads each surface buffer once across diffusion stages", (): void => {
    for (const size of [4, 8]) {
      const pieces: ISmoothCartoonNormalsPiece[] = Array.from(
        { length: size },
        (_, i: number) => sheet(2 * i, 2 * i + 2, 0.002, 0.02),
      );
      const expected: Float32Array[] = smoothCartoonNormals(pieces, 0.006);
      const reads: number[][] = pieces.map(() => [0, 0, 0]);
      const measured: ISmoothCartoonNormalsPiece[] = pieces.map((piece, i) => ({
        get positions(): ArrayLike<number> {
          ++reads[i]![0]!;
          return piece.positions;
        },
        get normals(): ArrayLike<number> {
          ++reads[i]![1]!;
          return piece.normals;
        },
        get indices(): ArrayLike<number> | null {
          ++reads[i]![2]!;
          return piece.indices;
        },
      }));
      assert.deepEqual(smoothCartoonNormals(measured, 0.006), expected);
      for (const count of reads) assert.deepEqual(count, [1, 1, 1]);
    }
  });

  test("does not weld vertices separated by 2^32 weld cells (~42.95 km)", (): void => {
    // 2^32 * 1e-5 m = 42949.67296 m wraps to 0 under 32-bit integer truncation.
    const farX: number = 42949.67296;
    const [nearNormals, farNormals]: Float32Array[] = smoothCartoonNormals(
      [
        {
          positions: Float64Array.from([0, 0, 0, 0.01, 0, 0, 0, 0.01, 0]),
          normals: Float32Array.from([0, 0, 1, 0, 0, 1, 0, 0, 1]),
          indices: Uint32Array.from([0, 1, 2]),
        },
        {
          positions: Float64Array.from([farX, 0, 0, farX + 0.01, 0, 0, farX, 0.01, 0]),
          normals: Float32Array.from([0, 1, 0, 0, 1, 0, 0, 1, 0]),
          indices: Uint32Array.from([0, 1, 2]),
        },
      ],
      0.01,
    );
    assert.deepEqual([...nearNormals!.slice(0, 3)], [0, 0, 1]);
    assert.deepEqual([...farNormals!.slice(0, 3)], [0, 1, 0]);
  });

  test("Report truncated cartoon smoothing and check nonhuman mark behavior", (): void => {
    // 1. Coarse mesh achieves requested radius without truncation; fine mesh exceeding the
    //    4-step / 19-stage cap reports exact requested vs achieved radius.
    const wavelength: number = 0.04;
    const coarse: ISmoothCartoonNormalsPiece = sheet(0, 30, 0.002, wavelength);
    let coarseReport: unknown = null;
    smoothCartoonNormals([coarse], 0.006, (summary): void => {
      coarseReport = summary;
    });
    assert.equal(coarseReport, null);

    const fine: ISmoothCartoonNormalsPiece = sheet(0, 60, 0.001, wavelength);
    const largeRadius: number = 0.03;
    const fineReports: {
      readonly requested: number;
      readonly achieved: number;
      readonly clampedVertices: number;
      readonly totalVertices: number;
    }[] = [];
    const [fineSmoothed]: Float32Array[] = smoothCartoonNormals([fine], largeRadius, (summary): void => {
      fineReports.push(summary);
    });
    const fineReport = fineReports[0];
    assert.ok(fineReport !== undefined);
    assert.equal(fineReport.requested, largeRadius);
    assert.ok(fineReport.achieved > 0 && fineReport.achieved < largeRadius);
    assert.ok(fineReport.clampedVertices > 0);
    // Actual attenuation matches achieved support rather than the unattained requested radius.
    const achievedPhase: number = (2 * Math.PI * fineReport.achieved) / wavelength;
    const requestedPhase: number = (2 * Math.PI * largeRadius) / wavelength;
    const actualCrest: number = crest(fineSmoothed!, fine);
    assert.ok(actualCrest > TILT * AutoMovieGeometryMath.exp(-0.5 * requestedPhase * requestedPhase) * 2);
    assert.ok(actualCrest <= TILT * AutoMovieGeometryMath.exp(-0.5 * achievedPhase * achievedPhase) * 2.5);

    // 2. prepareCartoonNormals emits `cartoon-smoothing-truncated` warning on first and cached
    //    draws, and clears it when radius becomes achievable.
    const fineGeo: THREE.BufferGeometry = new THREE.BufferGeometry();
    fineGeo.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(fine.positions), 3));
    fineGeo.setAttribute("normal", new THREE.BufferAttribute(Float32Array.from(fine.normals), 3));
    fineGeo.setIndex(new THREE.BufferAttribute(Uint32Array.from(fine.indices!), 1));
    const fineMesh: THREE.Mesh = new THREE.Mesh(fineGeo, new THREE.MeshPhysicalMaterial());
    fineMesh.name = "fine-sheet";
    AutoMovieRenderStyle.describe(fineMesh, { form: "surface", smoothing: largeRadius });
    const scene: THREE.Scene = new THREE.Scene().add(fineMesh);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    try {
      const [unit] = collectCartoonUnits(scene, camera);
      assert.equal(prepareCartoonNormals(unit!), true);
      assert.deepEqual(readDrawFaults(fineMesh).map(({ code, category }) => [code, category]), [
        ["cartoon-smoothing-truncated", "warning"],
      ]);
      // Cached draw still reports truncation.
      assert.equal(prepareCartoonNormals(unit!), true);
      assert.deepEqual(readDrawFaults(fineMesh).map(({ code }) => code), ["cartoon-smoothing-truncated"]);
      // Edit smoothing radius down to achievable value: truncation clears cleanly.
      AutoMovieRenderStyle.describe(fineMesh, { form: "surface", smoothing: 0.004 });
      const [smallerUnit] = collectCartoonUnits(scene, camera);
      assert.equal(prepareCartoonNormals(smallerUnit!), true);
      assert.deepEqual(readDrawFaults(fineMesh), []);

      // 3. Subject-independent nonhuman marks: lateral-eyed animal skull/horn, dial gauge, wing/tail parts
      //    smooth and carry illustration marks through the same generic surface path.
      const nonhumanGeos: [string, THREE.BufferGeometry][] = [
        ["animal.lateral-head", new THREE.SphereGeometry(0.15, 12, 8)],
        ["prop.dial", new THREE.CylinderGeometry(0.1, 0.1, 0.02, 16)],
        ["animal.horn", new THREE.ConeGeometry(0.04, 0.25, 10)],
        ["animal.wing", new THREE.BoxGeometry(0.4, 0.02, 0.15, 4, 1, 2)],
      ];
      for (const [name, g] of nonhumanGeos) {
        const m: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
        prepareCartoonIllustration(
          m,
          { hatch: { spacing: 0.02, angleDeg: 35, coverage: 0.4 } },
          { material: {} as never, alphaMode: "opaque", texture: () => null },
        );
        const mesh: THREE.Mesh = new THREE.Mesh(g, m);
        mesh.name = name;
        AutoMovieRenderStyle.describe(mesh, { form: "surface", smoothing: 0.01 });
        const s: THREE.Scene = new THREE.Scene().add(mesh);
        const [u] = collectCartoonUnits(s, camera);
        assert.equal(prepareCartoonNormals(u!), true, name);
        assert.deepEqual(readDrawFaults(mesh), [], name);
        g.dispose();
        m.dispose();
      }
    } finally {
      fineGeo.dispose();
      (fineMesh.material as THREE.Material).dispose();
    }
  });
});
