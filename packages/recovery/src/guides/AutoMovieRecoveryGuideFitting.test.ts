import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieRecoveryGeometry,
  AutoMovieRecoveryGuideFitting,
  type IAutoMovieRecoveryIndexedMesh,
} from "../index";

function cut(stationMm: number, pointsMm: AutoMovieVector2Tuple[]): AutoMovieRecoveryGuideFitting.ISection {
  return { stationMm, pointsMm, closed: true };
}

function diamond(h: number, r: number): AutoMovieRecoveryGuideFitting.ISection {
  return cut(h, [[r, 0], [0, r], [-r, 0], [0, -r]]);
}

function guides(model: AutoMovieRecoveryGuideFitting.IModel): AutoMovieRecoveryGuideFitting.IRay[] {
  return model.rays.filter((ray) => ray.profile !== undefined);
}

test("guide discovery uses no profiles on translated transverse prism cuts", () => {
  const vertices: AutoMovieVector3Tuple[] = [];
  const triangles: AutoMovieVector3Tuple[] = [];
  for (const x of [10, 30])
    for (const [y, z] of [[-4, -1], [4, -1], [4, 1], [-4, 1]] as const)
      vertices.push([x, 80 + y, -20 + z]);
  for (let i: number = 0; i < 4; ++i) {
    const j: number = (i + 1) % 4;
    triangles.push([i, j, i + 4], [j, j + 4, i + 4]);
  }
  const mesh: IAutoMovieRecoveryIndexedMesh = { vertices, triangles, canon: Int32Array.from(vertices.keys()) };
  const slice = AutoMovieRecoveryGeometry.prepareCutExact(mesh, vertices.map(([x]) => x));
  const sections = [12, 20, 28].map((h): AutoMovieRecoveryGuideFitting.ISection => {
    const frame = AutoMovieRecoveryGeometry.planeFrame([h, 80, -20], [1, 0, 0], [0, 0, 1]);
    assert.ok(frame.success);
    const loops = slice(frame.value, h);
    assert.equal(loops.length, 1);
    assert.ok(loops[0]!.closed);
    return cut(h, loops[0]!.pts.map(({ p }) => AutoMovieRecoveryGeometry.to2(frame.value, p)));
  });
  const result = AutoMovieRecoveryGuideFitting.discover({ sections, toleranceMm: 0.01 });
  assert.ok(result.success);
  assert.equal(result.type, "complete");
  assert.equal(guides(result.value.model).length, 0);
  assert.equal(result.value.profileChecks, 0);
  assert.ok(result.value.errorMm <= 0.01);
  assert.equal(result.warnings, undefined);
  const read = AutoMovieRecoveryGuideFitting.section(result.value.model, 25);
  assert.ok(read.success);
  for (const [u, v] of read.value.pointsMm)
    assert.ok(Math.abs(Math.max(Math.abs(u) / 4, Math.abs(v)) - 1) <= 0.01);
});

test("guide discovery reduces a taper to one editable profile and counts the skipped fits", () => {
  for (const n of [8, 16]) {
    const sections = Array.from({ length: n }, (_, i) => diamond(i, 8 + i + (i === 2 ? 0.01 : 0)));
    const result = AutoMovieRecoveryGuideFitting.discover({ sections, toleranceMm: 0.05 });
    assert.ok(result.success);
    const { model, profileChecks, boundaryChecks, errorMm } = result.value;
    const controls = guides(model);
    assert.equal(controls.length, 1);
    assert.equal(controls[0]!.profile!.length, 2);
    assert.ok(errorMm > 0 && errorMm <= 0.05);
    assert.ok(boundaryChecks <= 2 * 4 * n);
    assert.ok(profileChecks <= n - 2);
    // Independently fitting every direction inspects all four interiors.
    let dense: number = 0;
    for (let i: number = 0; i < 4; ++i)
      for (const row of sections.slice(1, -1)) {
        const [x, y] = row.pointsMm[i]!;
        assert.ok(Math.abs(Math.abs(x) + Math.abs(y) - 8 - row.stationMm) < 0.05);
        ++dense;
      }
    assert.ok(dense > n - 2);
    controls[0]!.profile = [[0, 4], [n - 1, 4]];
    const edited = AutoMovieRecoveryGuideFitting.section(model, 2.5);
    assert.ok(edited.success);
    for (const [x, y] of edited.value.pointsMm) assert.ok(Math.abs(Math.abs(x) + Math.abs(y) - 4) <= 0.05);
    assert.equal(AutoMovieRecoveryGuideFitting.section(model, n).type, "refused");
  }
});

test("guide discovery measures an intervening notch and preserves changing extrema across the seam", () => {
  const plain = (h: number): AutoMovieRecoveryGuideFitting.ISection => cut(h, [[-4, -2], [4, -2], [4, 2], [-4, 2]]);
  const notch = (h: number): AutoMovieRecoveryGuideFitting.ISection => cut(h, [[-3, 0], [-4, 2], [4, 2], [4, -2], [-4, -2]]);
  const sections = [notch(0), plain(1), notch(2)];
  const limited = AutoMovieRecoveryGuideFitting.discover({ sections, toleranceMm: 0.1, maxGuides: 0 });
  assert.equal(limited.type, "undecided");
  assert.ok(limited.value);
  assert.equal(limited.undecided[0]!.value.termination, "exhausted");
  assert.ok(Math.abs(limited.value.errorMm - 1) <= 0.1);
  // Scaling every corner to pull the seam inward would move each corner by
  // sqrt(20) / 4 mm and lose the better unmodified checkpoint.
  const one = AutoMovieRecoveryGuideFitting.discover({ sections, toleranceMm: 0.1, maxGuides: 1 });
  assert.equal(one.type, "undecided");
  assert.ok(one.value);
  assert.deepEqual(one.value.model, limited.value.model);
  assert.ok(Math.abs(one.value.errorMm - 1) <= 0.1);
  assert.ok(one.value.profileChecks > 0);
  const result = AutoMovieRecoveryGuideFitting.discover({ sections, toleranceMm: 0.1 });
  assert.ok(result.success);
  assert.deepEqual(result, AutoMovieRecoveryGuideFitting.discover({ sections, toleranceMm: 0.1 }));
  assert.ok(guides(result.value.model).some((ray) => ray.profile!.length === 3));
  let width: number | undefined;
  for (const h of [2, 0, 1, 0.5]) {
    const read = AutoMovieRecoveryGuideFitting.section(result.value.model, h);
    assert.ok(read.success);
    const points = read.value.pointsMm;
    width ??= points.length;
    assert.equal(points.length, width);
    const seam = points.find(([x, y]) => x < 0 && Math.abs(y) < 0.01);
    assert.ok(seam && Math.abs(seam[0] + 4 - Math.abs(h - 1)) <= 0.1);
    for (const [x, y] of plain(0).pointsMm)
      assert.ok(points.some(([u, v]) => Math.abs(x - u) <= 0.1 && Math.abs(y - v) <= 0.1));
  }
});

test("guide discovery keeps the inclusive tolerance and reports unresolved cuts without interpolation", () => {
  for (const [delta, count] of [[0.125, 0], [0.25, 0], [0.5, 1]] as const) {
    const r = AutoMovieRecoveryGuideFitting.discover({ sections: [diamond(0, 8 + delta), diamond(1, 8)], toleranceMm: 0.25 });
    assert.ok(r.success);
    assert.equal(guides(r.value.model).length, count);
  }
  const result = AutoMovieRecoveryGuideFitting.discover({
    sections: [diamond(1, 8), { ...diamond(1, 8), closed: false },
      cut(3, [[1, 1], [2, 1], [2, 2], [1, 2]]), cut(4, [[-1, 0], [1, 0], [0, 2]])],
    toleranceMm: 0, maxGuides: -1,
  });
  assert.equal(result.type, "refused");
  assert.equal(result.value, null);
  assert.deepEqual(result.errors.map((e) => e.path), [
    "$input.toleranceMm", "$input.maxGuides", "$input.sections[1].stationMm",
    "$input.sections[1].closed", "$input.sections[2].pointsMm", "$input.sections[3].pointsMm",
  ]);
  const damaged = AutoMovieRecoveryGuideFitting.section({
    intervalMm: [0, 1], clockwise: false, rays: [
      { angle: -2, radiusMm: 3 }, { angle: 0, radiusMm: 4, profile: [[0, 2], [0.5, -1]] },
      { angle: 2, radiusMm: 3 },
    ],
  }, 0.25);
  assert.equal(damaged.type, "refused");
  assert.deepEqual(damaged.errors.map((e) => e.path), ["$model.rays[1].profile", "$model.rays[1].profile[1]"]);
});
