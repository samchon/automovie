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

test("held-out cuts are scored independently without changing the fit or its counters", () => {
  const plain = (h: number): AutoMovieRecoveryGuideFitting.ISection => cut(h, [[-4, -2], [4, -2], [4, 2], [-4, 2]]);
  const notch = (h: number): AutoMovieRecoveryGuideFitting.ISection => cut(h, [[-3, 0], [-4, 2], [4, 2], [4, -2], [-4, -2]]);
  const sections = [notch(0), plain(1), notch(2)];
  const base = AutoMovieRecoveryGuideFitting.discover({ sections, toleranceMm: 0.1 });
  const reserved = AutoMovieRecoveryGuideFitting.discover({ sections, toleranceMm: 0.1, heldOut: [notch(1.5)] });
  assert.ok(base.success && reserved.value);
  assert.equal(reserved.value.model.rays.length, base.value.model.rays.length);
  assert.deepEqual(reserved.value.model, base.value.model);
  assert.equal(reserved.value.templateMm, base.value.templateMm);
  assert.equal(reserved.value.errorMm, base.value.errorMm);
  assert.equal(reserved.value.boundaryChecks, base.value.boundaryChecks);
  assert.equal(reserved.value.profileChecks, base.value.profileChecks);
  assert.equal(reserved.value.heldOutErrorsMm.length, 1);
  assert.equal(reserved.value.heldOutErrorsMm[0]!.stationMm, 1.5);
  assert.ok(reserved.value.heldOutErrorMm !== null);

  let reads = 0;
  function counted(section: AutoMovieRecoveryGuideFitting.ISection): AutoMovieRecoveryGuideFitting.ISection {
    const points = new Proxy(section.pointsMm, {
      get(target, key, receiver): unknown {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    return { ...section, pointsMm: points };
  }
  const without = AutoMovieRecoveryGuideFitting.discover({
    sections: sections.map(counted), toleranceMm: 0.1,
  });
  const withoutReads = reads;
  reads = 0;
  const withReserved = AutoMovieRecoveryGuideFitting.discover({
    sections: sections.map(counted), toleranceMm: 0.1, heldOut: [notch(1.5)],
  });
  const reservedReads = reads;
  reads = 0;
  AutoMovieRecoveryGuideFitting.discover({ sections: sections.map(counted), toleranceMm: 0.1 });
  AutoMovieRecoveryGuideFitting.discover({ sections: sections.map(counted), toleranceMm: 0.1 });
  assert.ok(without.success);
  assert.equal(withReserved.type, "partial");
  assert.deepEqual(withReserved.value!.model, without.value!.model);
  assert.equal(reservedReads, withoutReads);
  assert.ok(reads > reservedReads, `${reads} control reads must exceed ${reservedReads}`);
});

test("fitting error and held-out reconstruction error stay separate", () => {
  const sections = [diamond(0, 8), diamond(1, 8), diamond(2, 8)];
  const heldOut = diamond(0.5, 8.5);
  const result = AutoMovieRecoveryGuideFitting.discover({ sections, toleranceMm: 0.01, heldOut: [heldOut] });
  assert.equal(result.success, false);
  assert.equal(result.type, "partial");
  assert.ok(result.value);
  assert.ok(result.value.errorMm <= 0.01);
  assert.ok(Math.abs(result.value.heldOutErrorMm! - 0.5) <= 1e-12);
  assert.deepEqual(result.errors.map(({ path }) => path), ["$input.heldOut[0]"]);
  const read = AutoMovieRecoveryGuideFitting.section(result.value.model, 0.5);
  assert.ok(read.success);
  assert.equal(read.value.pointsMm.length, 4);
  for (const [x, y] of heldOut.pointsMm) {
    const radius = Math.hypot(x, y);
    const angle = Math.atan2(y, x);
    let best = Infinity;
    for (const [u, w] of read.value.pointsMm) {
      const candidate = Math.hypot(u, w);
      if (Math.abs(Math.atan2(w, u) - angle) <= 1e-12) best = Math.abs(radius - candidate);
    }
    assert.ok(Math.abs(best - 0.5) <= 1e-12, `reconstruction differs by ${best}`);
  }
});

test("revalidates both windings against a thin chord and preserves the exact vertical ray", () => {
  for (const scale of [1, 1024]) for (const reverse of [false, true]) {
    const long = scale * 1152921504606846976;
    function polygon(h: number, diagonal?: number): AutoMovieRecoveryGuideFitting.ISection {
      const points: AutoMovieVector2Tuple[] = [[long, 0], [0, scale], [-scale, 0], [0, -scale]];
      if (diagonal !== undefined) points.splice(1, 0, [diagonal, diagonal]);
      return cut(h, reverse ? points.reverse() : points);
    }
    const fit = AutoMovieRecoveryGuideFitting.discover({ sections: [polygon(0), polygon(2)], toleranceMm: 0.01 });
    assert.ok(fit.success);
    const snapshot = structuredClone(fit.value);
    // x / long + y / scale = 1, intersected with x = y.
    const at = scale / (1 + scale / long);
    const bad = AutoMovieRecoveryGuideFitting.validate(fit.value, [polygon(1, scale / 2)], 0.01);
    assert.ok(!bad.success && bad.value);
    assert.deepEqual(bad.errors.map(({ path }) => path), ["$input.heldOut[0]"]);
    assert.ok(Math.abs(bad.value.errorMm! - Math.SQRT2 * (at - scale / 2)) <= 8 * Number.EPSILON * scale);
    const exact = AutoMovieRecoveryGuideFitting.validate(fit.value, [polygon(1, at)], 0.01);
    assert.ok(exact.success && exact.value.errorMm! <= 0.01);
    assert.deepEqual(fit.value, snapshot);
    const vertical = AutoMovieRecoveryGuideFitting.discover({
      sections: [0, 2].map((h) => cut(h, [[scale, 0], [0, long], [-scale, 0], [0, -scale]])),
      toleranceMm: 0.01,
    });
    assert.ok(vertical.success);
    const section = AutoMovieRecoveryGuideFitting.section(vertical.value.model, 1);
    assert.ok(section.success && section.value.pointsMm.some(([x, y]) => x === 0 && y === long));
  }
});

test("rejects unordered training and invalid edits even with unbounded validation tolerance", () => {
  const fit = AutoMovieRecoveryGuideFitting.discover({ sections: [diamond(0, 8), diamond(2, 8)], toleranceMm: 1 });
  assert.ok(fit.success);
  const held = [diamond(1, 9)];
  const validate = AutoMovieRecoveryGuideFitting.validate;
  assert.ok(validate(fit.value, held, Infinity).success);
  const invalid = validate({ ...fit.value, trainingStationsMm: [0, 2, 1] }, held, Infinity);
  assert.ok(!invalid.success && invalid.value === null);
  assert.equal(invalid.errors[0]!.path, "$fit.trainingStationsMm");
  const ray = fit.value.model.rays[0]!;
  const old = ray.radiusMm;
  ray.radiusMm = Number.NaN;
  const edited = validate(fit.value, held, Infinity);
  assert.ok(!edited.success);
  assert.deepEqual(edited.errors.map(({ path }) => path), ["$model.rays[0].radiusMm"]);
  ray.radiusMm = old;
  assert.ok(validate(fit.value, held, Infinity).success);
});

test("held-out tolerance is inclusive at the boundary and refuses only above it", () => {
  for (const [delta, success] of [[0.25 - 2 ** -20, true], [0.25, true], [0.25 + 2 ** -20, false]] as const) {
    const result = AutoMovieRecoveryGuideFitting.discover({
      sections: [diamond(0, 8), diamond(2, 8)],
      toleranceMm: 0.25,
      heldOut: [diamond(1, 8 + delta)],
    });
    assert.equal(result.success, success);
    assert.ok(result.value);
    assert.ok(Math.abs(result.value.heldOutErrorMm! - delta) <= 1e-12);
    if (result.success) assert.equal(success, true);
    else {
      assert.equal(success, false);
      assert.deepEqual(result.errors.map(({ path }) => path), ["$input.heldOut[0]"]);
    }
  }
  const absent = AutoMovieRecoveryGuideFitting.discover({ sections: [diamond(0, 8), diamond(1, 8)], toleranceMm: 0.25 });
  assert.ok(absent.success);
  assert.equal(absent.value.heldOutErrorMm, null);
  assert.deepEqual(absent.value.heldOutErrorsMm, []);
  assert.equal(absent.warnings, undefined);
});

test("held-out admission reports ordered faults without running a fit", () => {
  const sections = [diamond(0, 8), diamond(2, 8)];
  const nonstar = cut(0.4, [[1, 1], [2, 1], [2, 2], [1, 2]]);
  const invalid = AutoMovieRecoveryGuideFitting.discover({
    sections,
    toleranceMm: 0.25,
    heldOut: [
      { ...diamond(0.5, 8), closed: false },
      nonstar,
      diamond(3, 8),
    ],
  });
  assert.equal(invalid.type, "refused");
  assert.equal(invalid.value, null);
  assert.deepEqual(invalid.errors.map(({ path }) => path), [
    "$input.heldOut[0].closed",
    "$input.heldOut[1].stationMm",
    "$input.heldOut[1].pointsMm",
    "$input.heldOut[2].stationMm",
  ]);
  const trainingStation = AutoMovieRecoveryGuideFitting.discover({
    sections, toleranceMm: 0.25, heldOut: [diamond(2, 8)],
  });
  assert.equal(trainingStation.type, "refused");
  assert.equal(trainingStation.value, null);
  assert.deepEqual(trainingStation.errors.map(({ path }) => path), ["$input.heldOut[0].stationMm"]);
});

test("edited models revalidate without refitting and keep reduced training knots reserved", () => {
  const sections = [diamond(0, 8), diamond(1, 9), diamond(2, 10)];
  const fit = AutoMovieRecoveryGuideFitting.discover({ sections, toleranceMm: 0.01 });
  assert.ok(fit.success);
  const heldOut = diamond(0.5, 9);
  const original = AutoMovieRecoveryGuideFitting.validate(fit.value, [heldOut], 1);
  assert.ok(original.success && original.value);
  assert.ok(Math.abs(original.value.errorMm! - 0.5) <= 1e-12);
  const ray = guides(fit.value.model)[0]!;
  const saved = ray.profile!.map(([h, r]) => [h, r] as const);
  ray.profile = [[0, 10], [2, 12]];
  const edited = AutoMovieRecoveryGuideFitting.validate(fit.value, [heldOut], 1);
  assert.equal(edited.success, false);
  assert.equal(edited.type, "partial");
  assert.ok(edited.value);
  assert.ok(Math.abs(edited.value.errorMm! - 1.5) <= 1e-12);
  ray.profile = saved.map(([h, r]) => [h, r] as const);
  const restored = AutoMovieRecoveryGuideFitting.validate(fit.value, [heldOut], 1);
  assert.ok(restored.success && restored.value);
  assert.ok(Math.abs(restored.value.errorMm! - 0.5) <= 1e-12);

  const many = Array.from({ length: 8 }, (_, i) => diamond(i, 8 + i));
  const reduced = AutoMovieRecoveryGuideFitting.discover({ sections: many, toleranceMm: 0.05 });
  assert.ok(reduced.success);
  assert.ok(reduced.value.model.rays.some((r) => r.profile !== undefined && r.profile.length === 2));
  const leaked = AutoMovieRecoveryGuideFitting.validate(reduced.value, [diamond(2, 10)], 0.05);
  assert.equal(leaked.type, "refused");
  assert.equal(leaked.value, null);
  assert.deepEqual(leaked.errors.map(({ path }) => path), ["$input.heldOut[0].stationMm"]);
});

test("edited model validation retains scored cuts and ordered findings beside model faults", () => {
  const sections = [diamond(0, 8), diamond(2, 8)];
  const fit = AutoMovieRecoveryGuideFitting.discover({ sections, toleranceMm: 0.01 });
  assert.ok(fit.success);
  const edited = { ...fit.value, model: { ...fit.value.model, intervalMm: [0, 1] as const } };
  const validated = AutoMovieRecoveryGuideFitting.validate(
    edited,
    [diamond(0.5, 8.5), diamond(1.5, 8.5)],
    0.25,
  );
  assert.equal(validated.success, false);
  assert.equal(validated.type, "partial");
  assert.ok(validated.value);
  assert.deepEqual(validated.value.errorsMm.map(({ stationMm }) => stationMm), [0.5]);
  assert.ok(Math.abs(validated.value.errorsMm[0]!.errorMm - 0.5) <= 1e-12);
  assert.ok(Math.abs(validated.value.errorMm! - 0.5) <= 1e-12);
  assert.deepEqual(validated.errors.map(({ path }) => path), [
    "$input.heldOut[0]",
    "$input.heldOut[1].stationMm",
  ]);
  const broken = { ...fit.value, model: { ...fit.value.model, intervalMm: [1, 0] as const } };
  const shared = AutoMovieRecoveryGuideFitting.validate(broken, [diamond(0.5, 8.5), diamond(1.5, 8.5)], 0.25);
  assert.equal(shared.success, false);
  assert.equal(shared.type, "partial");
  assert.deepEqual(shared.errors.map(({ path }) => path), ["$model.intervalMm"]);
  assert.deepEqual(shared.value?.errorsMm, []);
  assert.equal(shared.value?.errorMm, null);
});

test("held-out admission checks shapes without a training band and requires representable values", () => {
  const one = cut(0, [[8, 0], [0, 8], [-8, 0], [0, -8]]);
  const combined = AutoMovieRecoveryGuideFitting.discover({
    sections: [one], toleranceMm: 0.25,
    heldOut: [{ ...diamond(0.5, 8), closed: false }],
  });
  assert.equal(combined.type, "refused");
  assert.deepEqual(combined.errors.map(({ path }) => path), [
    "$input.sections",
    "$input.heldOut[0].closed",
  ]);
  const unordered = AutoMovieRecoveryGuideFitting.discover({
    sections: [diamond(0, 8), diamond(2, 8)], toleranceMm: 0.25,
    heldOut: [{ ...diamond(0.5, 8), stationMm: Number.NaN }],
  });
  assert.equal(unordered.type, "refused");
  assert.deepEqual(unordered.errors.map(({ path }) => path), ["$input.heldOut[0].stationMm"]);
  const fit = AutoMovieRecoveryGuideFitting.discover({ sections: [diamond(0, 8), diamond(2, 8)], toleranceMm: 0.25 });
  assert.ok(fit.success);
  const badTolerance = AutoMovieRecoveryGuideFitting.validate(fit.value, [diamond(1, 8.5)], Number.NaN);
  assert.equal(badTolerance.type, "refused");
  assert.deepEqual(badTolerance.errors.map(({ path }) => path), ["$input.toleranceMm"]);
});

test("a budget-stopped fit preserves training termination beside two held-out misses", () => {
  const plain = (h: number): AutoMovieRecoveryGuideFitting.ISection => cut(h, [[-4, -2], [4, -2], [4, 2], [-4, 2]]);
  const notch = (h: number): AutoMovieRecoveryGuideFitting.ISection => cut(h, [[-3, 0], [-4, 2], [4, 2], [4, -2], [-4, -2]]);
  const sections = [notch(0), plain(1), notch(2)];
  const result = AutoMovieRecoveryGuideFitting.discover({
    sections, toleranceMm: 0.1, maxGuides: 0, heldOut: [notch(0.5), notch(1.5)],
  });
  assert.equal(result.type, "undecided");
  assert.ok(result.value);
  assert.equal(result.value.heldOutErrorsMm.length, 2);
  assert.ok(result.value.heldOutErrorMm !== null);
  assert.deepEqual(result.errors.map(({ path }) => path), [
    "$input.sections", "$input.heldOut[0]", "$input.heldOut[1]",
  ]);
  assert.deepEqual(result.undecided.map(({ path }) => path), ["$input.sections"]);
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
