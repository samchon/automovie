import { nclose } from "@automovie/config";
import type { IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsCordMechanics } from "../index";
import { acceptedProperty } from "../internal/test/acceptedProperty";

const vertical = { x: 0, y: -1, z: 0 };

function refused(result: IAutoMovieStagingResult<unknown>,...values: (number | null)[]): void {
  assert.equal(result.success, false);
  assert.equal(result.value, null);
  assert.deepEqual(
    result.errors.map(({ kind, severity, value }) => [kind, severity, value]),
    values.map((value) => ["range", "error", value]),
  );
}

describe("Cord catenary curvature bounds, bending length, and chord deviation", (): void => {
  test("restores span, division, density and each material result after edits", () => {
    const cord = AutoMoviePhysicsCordMechanics;
    function check<T extends object, R>(calculate: (props: T) => R, input: T, change: Partial<T>): void {
      const saved = structuredClone(input);
      const first = calculate(input);
      Object.assign(input, change);
      const edited = calculate(input);
      assert.notDeepEqual(edited, first);
      assert.deepEqual(edited, calculate(structuredClone(input)));
      Object.assign(input, saved);
      assert.deepEqual(calculate(input), calculate(structuredClone(saved)));
      assert.deepEqual(calculate(input), first);
    }
    check(cord.fitLength, { length: 5, before: 1, after: 1, apart: 2, stretchable: false }, { apart: 4 });
    check(cord.density, { mass: 2, spread: 1, length: 3 }, { spread: 4 });
    check(cord.divide, { type: "open", lengths: [1, 2], limit: 1, bending: 1 }, { lengths: [3, 2] });
    check(cord.catenaryCurvature, {
      from: { x: 0, y: 0, z: 0 }, to: { x: 1, y: 0, z: 0 }, length: 2,
    }, { length: 0.5 });
    const bending = { bend: 8, density: 1, gravity: 1 };
    check(cord.bendingLength, bending, { density: 8 });
    check(cord.pieceLengthForBending, { ...bending, whole: 4 }, { density: -1, whole: -2 });
    check(cord.chordError, { curvature: 1, piece: 1 }, { curvature: 0 });
    check(cord.pieceLengthForDeviation, { curvature: 1, deviation: 0.1 }, { deviation: 0.2 });
    const section = { width: 2, thickness: 1 };
    check(cord.equivalentCircularRadius, section, { thickness: 4 });
    check(cord.bendingFromMoments, { bend: 2, ratio: 4 }, { ratio: 0 });
    check(cord.inPlaneBendingRigidity, { ...section, bend: 2 }, { width: -1, thickness: -2 });
  });

  test("rejects an empty path or a nonpositive division length", () => {
    const divide = AutoMoviePhysicsCordMechanics.divide;
    for (const limit of [0, -1])
      refused(divide({ type: "open", lengths: [1], bending: 1, limit }), limit);
    refused(divide({ type: "closed", lengths: [], bending: 1, limit: 1 }), 0);
    assert.deepEqual(divide({ type: "closed", lengths: [1, 2], bending: 1, limit: 1 }),
      { success: true, value: { counts: [2, 2], points: 4 } });
  });

  test("keeps directions, slack and material scales when intermediate values lose range", (): void => {
    const span = { from: { x: 0, y: 0, z: 0 }, to: { x: 1, y: 0, z: 0 }, length: 2 };
    const bound = (g: number): number => acceptedProperty(
      AutoMoviePhysicsCordMechanics.catenaryCurvature({ ...span, gravity: { x: 0, y: g, z: g } }),
    );
    for (const g of [Number.MIN_VALUE, Number.MAX_VALUE]) assert.equal(bound(g), bound(1));
    const wide = acceptedProperty(AutoMoviePhysicsCordMechanics.catenaryCurvature({
      ...span, to: { ...span.to, x: 1e-50 }, length: 1e300, gravity: vertical,
    }));
    // A level catenary satisfies sinh(u) = r u with r = length / span = 1e350 and has the curvature
    // 2 u / span at its vertex. The excess is ln(sinh(u) / (r u)), where sinh(u) = exp(u) / 2 here.
    // It is negative for any curvature below the true one. The root lies between ln r and 2 ln r,
    // so u = ln(2 r (2 ln r)) is an upper bound whose excess ln(2 ln r / u) stays below ln 2.
    const u = wide * 1e-50 / 2;
    const excess = u - Math.log(2 * u) - 350 * Math.LN10;
    assert.ok(excess >= 0 && excess <= Math.LN2, `excess ${excess} at u = ${u}`);
    refused(AutoMoviePhysicsCordMechanics.catenaryCurvature({
      ...span, to: { ...span.to, x: Number.MIN_VALUE }, gravity: vertical,
    }), null);
    refused(AutoMoviePhysicsCordMechanics.catenaryCurvature({
      ...span, from: { ...span.from, x: -Number.MAX_VALUE },
      to: { ...span.to, x: Number.MAX_VALUE }, gravity: vertical,
    }), null);
    const length = acceptedProperty(AutoMoviePhysicsCordMechanics.bendingLength({
      bend: 1e-300, density: 1e-160, gravity: 1e-163,
    }));
    assert.ok(nclose(length * length * length * 1e-23, 1, 1e-12));
    const hard = acceptedProperty(AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({
      bend: 1e-320, width: 1e300, thickness: 1e-10,
    }));
    assert.ok(nclose(hard / 1e300, (1e-320 * 1e300) * 1e20, 1e-12));
    const tinyRatio = acceptedProperty(AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({
      bend: 1e300, width: 1e-100, thickness: 1e100,
    }));
    assert.ok(nclose(tinyRatio, 1e-100, 1e-12));
    refused(AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({
      bend: 1e300, width: 1e-200, thickness: 1e200,
    }), null);
    refused(AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({
      bend: 1e-200, width: 1e-100, thickness: 1,
    }), null);
    refused(AutoMoviePhysicsCordMechanics.chordError({ piece: 1e-200, curvature: 1 }), null);
    const small = AutoMoviePhysicsCordMechanics.pieceLengthForBending({
      bend: 0, density: 1, gravity: 1, whole: Number.MIN_VALUE,
    });
    refused(small, null);
    assert.deepEqual(small.warnings?.map(({ value }) => value), [2, 32]);
    // Every positive representable length meets this subnormal lower bound.
    const stiff = acceptedProperty(AutoMoviePhysicsCordMechanics.pieceLengthForBending({
      bend: 1, density: 1, gravity: 1, whole: Number.MIN_VALUE, piecesPerBend: 2, maxPieces: 32,
    }));
    assert.equal(stiff, 0.5);
  });

  test("distinguishes missing gravity, impossible spans and taut or folded limits", (): void => {
    const from = { x: 0, y: 0, z: 0 };
    const to = { x: 1, y: 0, z: 0 };
    const span = { from, to, length: 2 };
    const assumed = AutoMoviePhysicsCordMechanics.catenaryCurvature(span);
    assert.equal(assumed.success, true);
    assert.deepEqual(assumed.warnings?.map(({ kind, severity }) => [kind, severity]), [["missing", "warning"]]);
    assert.match(assumed.warnings![0]!.reason, /Y/);
    assert.equal(assumed.value, acceptedProperty(AutoMoviePhysicsCordMechanics.catenaryCurvature({ ...span, gravity: vertical })));
    refused(AutoMoviePhysicsCordMechanics.catenaryCurvature({ ...span, length: -1, gravity: from }), -1, 0);
    // An unbounded pull or length is a stated input, and the bound that it gives lies outside the range.
    refused(AutoMoviePhysicsCordMechanics.catenaryCurvature({ ...span, gravity: { ...from, y: Infinity } }), null);
    refused(AutoMoviePhysicsCordMechanics.catenaryCurvature({ ...span, length: Infinity, gravity: vertical }), null);
    for (const length of [0, 0.5]) {
      const short = AutoMoviePhysicsCordMechanics.catenaryCurvature({ ...span, length, gravity: vertical });
      assert.equal(short.success, false);
      assert.equal(short.value, null);
      assert.deepEqual(short.errors.map(({ kind, value }) => [kind, value]), [["conflict", length]]);
    }
    assert.equal(acceptedProperty(AutoMoviePhysicsCordMechanics.catenaryCurvature({ ...span, length: 1, gravity: vertical })), 0);
    assert.equal(acceptedProperty(AutoMoviePhysicsCordMechanics.catenaryCurvature({ ...span, to: from, length: 0, gravity: vertical })), 0);
    assert.equal(acceptedProperty(AutoMoviePhysicsCordMechanics.catenaryCurvature({ ...span, gravity: to })), Infinity);
  });

  test("reports independent property errors and keeps zero rigidity distinct", (): void => {
    const limp = { bend: 0, density: 1, gravity: 1 };
    const bad = { bend: -1, density: 0, gravity: -2 };
    refused(AutoMoviePhysicsCordMechanics.bendingLength(bad), -1, 0, -2);
    refused(AutoMoviePhysicsCordMechanics.pieceLengthForBending({
      ...bad, whole: -3, piecesPerBend: 0, maxPieces: -4,
    }), -1, 0, -2, -3, 0, -4);
    refused(AutoMoviePhysicsCordMechanics.equivalentCircularRadius({ width: 0, thickness: 0.002 }), 0);
    refused(AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({ bend: 0.001, width: 0.04, thickness: -1 }), -1);
    refused(AutoMoviePhysicsCordMechanics.equivalentCircularRadius({ width: 0, thickness: -1 }), 0, -1);
    refused(AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({ bend: -1, width: 0, thickness: -2 }), -1, 0, -2);
    refused(AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({ bend: Number.MAX_VALUE, width: 2, thickness: 1 }), null);
    refused(AutoMoviePhysicsCordMechanics.chordError({ curvature: -1, piece: -2 }), -1, -2);
    refused(AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({ curvature: -1, deviation: 0 }), -1, 0);
    refused(AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({ curvature: 0, deviation: -1 }), -1);
    refused(AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({ curvature: Infinity, deviation: Number.MAX_VALUE }), null);
    assert.equal(acceptedProperty(AutoMoviePhysicsCordMechanics.bendingLength(limp)), 0);
    assert.equal(acceptedProperty(AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({ bend: 0, width: 2, thickness: 1 })), 0);
    assert.equal(acceptedProperty(AutoMoviePhysicsCordMechanics.chordError({ curvature: 0, piece: 3 })), 0);
    for (const scale of [1e200, 1e-200]) {
      const radius = acceptedProperty(AutoMoviePhysicsCordMechanics.equivalentCircularRadius({ width: scale, thickness: scale }));
      assert.ok(nclose(radius / scale, 1 / Math.sqrt(Math.PI), 1e-12));
      const length = acceptedProperty(AutoMoviePhysicsCordMechanics.bendingLength({ bend: scale, density: scale, gravity: scale }));
      assert.ok(nclose(length * length * length * scale, 1, 1e-12));
    }
  });

  test("transfers rigidity between axes using a measured ratio of moments", (): void => {
    const transfer = AutoMoviePhysicsCordMechanics.bendingFromMoments;
    for (const [l, m, t] of [[1, 1, 1], [2.4, 1.2, 3]] as const) {
      const scale: number = (m * l * l * l) / (t * t);
      for (const ratio of [0.125, 1, 400]) {
        const measured = acceptedProperty(transfer({ bend: 0.02 * scale, ratio }));
        assert.ok(nclose(measured / scale, 0.02 * ratio, 1e-12));
        assert.ok(nclose(acceptedProperty(transfer({ bend: measured, ratio: 1 / ratio })), 0.02 * scale, 1e-12));
      }
    }
    assert.equal(acceptedProperty(transfer({ bend: 0, ratio: 3 })), 0);
    refused(transfer({ bend: -1, ratio: 0 }), -1, 0);
    refused(transfer({ bend: 1, ratio: Infinity }), null);
    refused(transfer({ bend: Number.MAX_VALUE, ratio: 2 }), null);
    refused(transfer({ bend: Number.MIN_VALUE, ratio: 0.1 }), null);
  });

  test("reports each default count and rescales explicit bending pieces", (): void => {
    const cord = { bend: 0, density: 1, gravity: 1, whole: 2 };
    const assumed = AutoMoviePhysicsCordMechanics.pieceLengthForBending(cord);
    assert.equal(assumed.success, true);
    assert.ok(nclose(assumed.value, 2 / 32, 1e-12));
    assert.deepEqual(assumed.warnings?.map(({ kind, value }) => [kind, value]), [["missing", 2], ["missing", 32]]);
    const one = AutoMoviePhysicsCordMechanics.pieceLengthForBending({ ...cord, maxPieces: 4 });
    assert.deepEqual(one.warnings?.map(({ value }) => value), [2]);
    assert.equal(one.value, 0.5);
    for (const [l, m, t] of [[1, 1, 1], [3, 5, 2]] as const) {
      const piece = acceptedProperty(AutoMoviePhysicsCordMechanics.pieceLengthForBending({
        bend: m * l * l * l / (t * t), density: m / l, gravity: l / (t * t),
        whole: 2 * l, piecesPerBend: 4, maxPieces: 16,
      }));
      assert.ok(nclose(piece / l, 0.25, 1e-12));
    }
  });

  test("bounds catenary vertex curvature and reduces sagitta error quadratically with segment length", (): void => {
    const a: number = 0.5;
    const width: number = 1.2;
    // 2 a sinh(width / (2 a)) at a = 0.5 m and width = 1.2 m.
    const length: number = 1.5094613554121725;
    const curvature: number = acceptedProperty(AutoMoviePhysicsCordMechanics.catenaryCurvature({
      gravity: vertical,
      from: { x: 0, y: 2, z: 0 },
      to: { x: 0, y: 2, z: width },
      length,
    }));
    const coarse: number = acceptedProperty(AutoMoviePhysicsCordMechanics.chordError({
      curvature,
      piece: 0.04,
    }));
    const fine: number = acceptedProperty(AutoMoviePhysicsCordMechanics.chordError({
      curvature,
      piece: 0.02,
    }));
    const sagitta: number = (0.04 * 0.04) / (8 * a);
    const radius: number = 1 / curvature;
    const exactCoarse: number = radius - Math.sqrt(radius * radius - 0.02 * 0.02);
    const exactFine: number = radius - Math.sqrt(radius * radius - 0.01 * 0.01);
    assert.ok(coarse >= sagitta && coarse < 1.1 * sagitta);
    assert.ok(nclose(coarse, exactCoarse, 1e-12));
    assert.ok(nclose(fine, exactFine, 1e-12));
    // In the small-chord regime (p * kappa << 1), halving the chord quarters the sagitta.
    const smallCoarse: number = acceptedProperty(AutoMoviePhysicsCordMechanics.chordError({
      curvature,
      piece: 0.004,
    }));
    const smallFine: number = acceptedProperty(AutoMoviePhysicsCordMechanics.chordError({
      curvature,
      piece: 0.002,
    }));
    assert.ok(nclose(smallCoarse / smallFine, 4, 1e-4));

    // Rotating both endpoints and gravity together leaves the curvature bound unchanged.
    const rotated: number = acceptedProperty(AutoMoviePhysicsCordMechanics.catenaryCurvature({
      from: { x: 2, y: 0, z: 0 },
      to: { x: 2, y: 0, z: width },
      length,
      gravity: { x: -9.80665, y: 0, z: 0 },
    }));
    assert.ok(nclose(rotated, curvature, 1e-12));
  });

  test("handles taut, folded, straight, and zero-length edge cases", (): void => {
    const low = { x: 0, y: 0, z: 0 };
    const high = { x: 0.6, y: 0.8, z: 0 };
    const tautCurvature: number = acceptedProperty(AutoMoviePhysicsCordMechanics.catenaryCurvature({
      gravity: vertical,
      from: low,
      to: high,
      length: 1,
    }));
    assert.ok(
      acceptedProperty(AutoMoviePhysicsCordMechanics.chordError({ curvature: tautCurvature, piece: 0.1 })) < 0.001,
    );
    assert.equal(
      acceptedProperty(AutoMoviePhysicsCordMechanics.chordError({
        curvature: acceptedProperty(AutoMoviePhysicsCordMechanics.catenaryCurvature({
          gravity: vertical,
          from: low,
          to: { x: 0, y: 1, z: 0 },
          length: 1.5,
        })),
        piece: 0.1,
      })),
      0.05,
    );
    assert.equal(
      acceptedProperty(AutoMoviePhysicsCordMechanics.chordError({ curvature: Infinity, piece: 0 })),
      0,
    );
    for (const curvature of [0.01, 2, 1000, Infinity]) {
      const piece: number = acceptedProperty(AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
        curvature,
        deviation: 0.001,
      }));
      assert.ok(
        nclose(
          acceptedProperty(AutoMoviePhysicsCordMechanics.chordError({ curvature, piece })),
          0.001,
          1e-6,
        ),
      );
    }
    assert.equal(
      acceptedProperty(AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
        curvature: 0,
        deviation: 0.001,
      })),
      Infinity,
    );
    for (const curvature of [0, 2, Infinity])
      assert.equal(
        acceptedProperty(AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({ curvature, deviation: Infinity })),
        Infinity,
      );
    refused(AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({ curvature: -1, deviation: Infinity }), -1);
  });

  test("computes Euler-Bernoulli elastogravitational length and rescales consistently by units", (): void => {
    const sL: number = 2.4;
    const sM: number = 1.6;
    const sT: number = 1.25;
    const baseBend: number = 0.25 * 9.80665 * 0.064;
    const baseLen: number = acceptedProperty(AutoMoviePhysicsCordMechanics.bendingLength({
      bend: baseBend,
      density: 0.25,
      gravity: 9.80665,
    }));
    assert.ok(nclose(baseLen, 0.4, 1e-12));
    assert.ok(
      nclose(
        acceptedProperty(AutoMoviePhysicsCordMechanics.pieceLengthForBending({
          piecesPerBend: 2,
          maxPieces: 32,
          bend: baseBend,
          density: 0.25,
          gravity: 9.80665,
          whole: 2,
        })),
        0.2,
        1e-12,
      ),
    );
    assert.ok(
      nclose(
        acceptedProperty(AutoMoviePhysicsCordMechanics.pieceLengthForBending({
          piecesPerBend: 2,
          maxPieces: 32,
          bend: 0,
          density: 0.25,
          gravity: 9.80665,
          whole: 2,
        })),
        2 / 32,
        1e-12,
      ),
    );

    const scaledLen: number = acceptedProperty(AutoMoviePhysicsCordMechanics.bendingLength({
      bend: baseBend * ((sM * sL * sL * sL) / (sT * sT)),
      density: 0.25 * (sM / sL),
      gravity: 9.80665 * (sL / (sT * sT)),
    }));
    assert.ok(nclose(scaledLen / baseLen, sL, 1e-12));

    const baseCurv: number = acceptedProperty(AutoMoviePhysicsCordMechanics.catenaryCurvature({
      gravity: vertical,
      from: { x: 0, y: 1, z: 0 },
      to: { x: 1.2, y: 1.3, z: 0 },
      length: 2,
    }));
    const scaledCurv: number = acceptedProperty(AutoMoviePhysicsCordMechanics.catenaryCurvature({
      gravity: vertical,
      from: { x: 0, y: 1 * sL, z: 0 },
      to: { x: 1.2 * sL, y: 1.3 * sL, z: 0 },
      length: 2 * sL,
    }));
    assert.ok(nclose(scaledCurv / baseCurv, 1 / sL, 1e-12));
  });

  test("computes area-equivalent circular radius and rectangular in-plane bending rigidity with unit scaling", (): void => {
    const width: number = 0.04;
    const thickness: number = 0.002;
    const bend: number = 0.001;
    const radius: number = acceptedProperty(AutoMoviePhysicsCordMechanics.equivalentCircularRadius({
      width,
      thickness,
    }));
    assert.ok(nclose(Math.PI * radius * radius, width * thickness, 1e-12));

    const inPlane: number = acceptedProperty(AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({
      bend,
      width,
      thickness,
    }));
    assert.ok(
      nclose(inPlane / bend, (width * width * width * thickness) / (thickness * thickness * thickness * width), 1e-12),
    );

    const sL: number = 3.2;
    const sM: number = 1.5;
    const sT: number = 0.9;
    const scaledRadius: number = acceptedProperty(AutoMoviePhysicsCordMechanics.equivalentCircularRadius({
      width: width * sL,
      thickness: thickness * sL,
    }));
    assert.ok(nclose(scaledRadius / radius, sL, 1e-12));

    const scaledInPlane: number = acceptedProperty(AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({
      bend: bend * ((sM * sL * sL * sL) / (sT * sT)),
      width: width * sL,
      thickness: thickness * sL,
    }));
    assert.ok(
      nclose(scaledInPlane / inPlane, (sM * sL * sL * sL) / (sT * sT), 1e-12),
    );
  });

  test("matches exact circular-arc sagitta and exact inverse chord length at large p*kappa", (): void => {
    // Semicircle: R = 0.5 (kappa = 2), chord p = 1.0 -> exact sagitta is R = 0.5 (not p^2*k/8 = 0.25).
    assert.ok(
      nclose(
        acceptedProperty(AutoMoviePhysicsCordMechanics.chordError({ curvature: 2, piece: 1 })),
        0.5,
        1e-12,
      ),
    );
    // Chord p = 0.8 on R = 0.5 (kappa = 2): exact sagitta is 0.5 - sqrt(0.25 - 0.16) = 0.2.
    assert.ok(
      nclose(
        acceptedProperty(AutoMoviePhysicsCordMechanics.chordError({ curvature: 2, piece: 0.8 })),
        0.2,
        1e-12,
      ),
    );
    // Inverse at delta = 0.25 * R (R = 0.5, kappa = 2, delta = 0.125):
    // exact chord p = 2 * sqrt(0.125 * (1 - 0.125)) = sqrt(0.4375).
    const radius: number = 0.5;
    const delta: number = 0.25 * radius;
    const chord: number = acceptedProperty(AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
      curvature: 1 / radius,
      deviation: delta,
    }));
    const exactChord: number = 2 * Math.sqrt(delta * (2 * radius - delta));
    assert.ok(nclose(chord, exactChord, 1e-12));
    // Verify true circle sagitta of returned chord never exceeds delta.
    const trueSagitta: number =
      radius - Math.sqrt(radius * radius - (chord * chord) / 4);
    assert.ok(nclose(trueSagitta, delta, 1e-12));

    // Dimensional rescaling of chordError and pieceLengthForDeviation.
    const sL: number = 3.7;
    assert.ok(
      nclose(
        acceptedProperty(AutoMoviePhysicsCordMechanics.chordError({
          curvature: 2 / sL,
          piece: 0.8 * sL,
        })) / 0.2,
        sL,
        1e-12,
      ),
    );
    assert.ok(
      nclose(
        acceptedProperty(AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
          curvature: 1 / (radius * sL),
          deviation: delta * sL,
        })) / chord,
        sL,
        1e-12,
      ),
    );

    // Extreme-scale overflow and underflow regression (delta = 1e200, kappa = 1e-201).
    const hugeChord: number = acceptedProperty(AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
      deviation: 1e200,
      curvature: 1e-201,
    }));
    const expectedHuge: number = 2 * Math.sqrt(19) * 1e200;
    assert.ok(hugeChord < Infinity, `expected finite chord, got ${hugeChord}`);
    assert.ok(Math.abs(hugeChord - expectedHuge) <= 1e-12 * expectedHuge);

    const tinyChord: number = acceptedProperty(AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
      deviation: 1e-200,
      curvature: 1e-200,
    }));
    assert.ok(nclose(tinyChord, 2 * Math.SQRT2, 1e-12));

    // Extreme-scale catenaryCurvature invariance: span = s, length = 2*s must preserve
    // dimensionless curvature * span at unit scale, 1e-200 m, and 1e200 m without underflow/overflow.
    const unitCurvature: number = acceptedProperty(AutoMoviePhysicsCordMechanics.catenaryCurvature({
      gravity: vertical,
      from: { x: 0, y: 0, z: 0 },
      to: { x: 1, y: 0, z: 0 },
      length: 2,
    }));
    assert.ok(unitCurvature > 0 && unitCurvature < Infinity);
    for (const span of [1e-200, 1e200] as const) {
      const k: number = acceptedProperty(AutoMoviePhysicsCordMechanics.catenaryCurvature({
        gravity: vertical,
        from: { x: 0, y: 0, z: 0 },
        to: { x: span, y: 0, z: 0 },
        length: 2 * span,
      }));
      assert.ok(k > 0 && k < Infinity, `span=${span}: got curvature ${k}`);
      assert.ok(
        Math.abs(k * span - unitCurvature) <= 1e-12 * unitCurvature,
        `span=${span}: dimensionless k*span=${k * span} vs ${unitCurvature}`,
      );
      const piece: number = acceptedProperty(AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
        curvature: k,
        deviation: 0.05 * span,
      }));
      assert.ok(piece > 0 && piece < Infinity, `span=${span}: piece=${piece}`);
    }
  });
});
