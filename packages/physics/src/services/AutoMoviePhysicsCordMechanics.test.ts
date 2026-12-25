import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsCordMechanics } from "../index";

describe("Cord catenary curvature bounds, bending length, and chord deviation", (): void => {
  test("bounds catenary vertex curvature and reduces sagitta error quadratically with segment length", (): void => {
    const a: number = 0.5;
    const width: number = 1.2;
    const length: number = 2 * a * Math.sinh(width / (2 * a));
    const curvature: number = AutoMoviePhysicsCordMechanics.catenaryCurvature({
      from: { x: 0, y: 2, z: 0 },
      to: { x: 0, y: 2, z: width },
      length,
    });
    const coarse: number = AutoMoviePhysicsCordMechanics.chordError({
      curvature,
      piece: 0.04,
    });
    const fine: number = AutoMoviePhysicsCordMechanics.chordError({
      curvature,
      piece: 0.02,
    });
    const sagitta: number = (0.04 * 0.04) / (8 * a);
    assert.ok(coarse >= sagitta && coarse < 1.1 * sagitta);
    assert.ok(nclose(coarse / fine, 4, 0.001));

    // Rotating both endpoints and gravity together leaves the curvature bound unchanged.
    const rotated: number = AutoMoviePhysicsCordMechanics.catenaryCurvature({
      from: { x: 2, y: 0, z: 0 },
      to: { x: 2, y: 0, z: width },
      length,
      gravity: { x: -9.80665, y: 0, z: 0 },
    });
    assert.ok(nclose(rotated, curvature, 1e-12));
  });

  test("handles taut, folded, straight, and zero-length edge cases", (): void => {
    const low = { x: 0, y: 0, z: 0 };
    const high = { x: 0.6, y: 0.8, z: 0 };
    const tautCurvature: number = AutoMoviePhysicsCordMechanics.catenaryCurvature({
      from: low,
      to: high,
      length: 1,
    });
    assert.ok(
      AutoMoviePhysicsCordMechanics.chordError({ curvature: tautCurvature, piece: 0.1 }) < 0.001,
    );
    assert.equal(
      AutoMoviePhysicsCordMechanics.chordError({
        curvature: AutoMoviePhysicsCordMechanics.catenaryCurvature({
          from: low,
          to: { x: 0, y: 1, z: 0 },
          length: 1.5,
        }),
        piece: 0.1,
      }),
      0.05,
    );
    assert.equal(
      AutoMoviePhysicsCordMechanics.chordError({ curvature: Infinity, piece: 0 }),
      0,
    );
    for (const curvature of [0.01, 2, 1000, Infinity]) {
      const piece: number = AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
        curvature,
        deviation: 0.001,
      });
      assert.ok(
        nclose(
          AutoMoviePhysicsCordMechanics.chordError({ curvature, piece }),
          0.001,
          1e-6,
        ),
      );
    }
    assert.equal(
      AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
        curvature: 0,
        deviation: 0.001,
      }),
      Infinity,
    );
  });

  test("computes Euler-Bernoulli elastogravitational length and rescales consistently by units", (): void => {
    const sL: number = 2.4;
    const sM: number = 1.6;
    const sT: number = 1.25;
    const baseBend: number = 0.25 * 9.80665 * 0.064;
    const baseLen: number = AutoMoviePhysicsCordMechanics.bendingLength({
      bend: baseBend,
      density: 0.25,
      gravity: 9.80665,
    });
    assert.ok(nclose(baseLen, 0.4, 1e-12));
    assert.ok(
      nclose(
        AutoMoviePhysicsCordMechanics.pieceLengthForBending({
          bend: baseBend,
          density: 0.25,
          gravity: 9.80665,
          whole: 2,
        }),
        0.2,
        1e-12,
      ),
    );
    assert.ok(
      nclose(
        AutoMoviePhysicsCordMechanics.pieceLengthForBending({
          bend: 0,
          density: 0.25,
          gravity: 9.80665,
          whole: 2,
        }),
        2 / 32,
        1e-12,
      ),
    );

    const scaledLen: number = AutoMoviePhysicsCordMechanics.bendingLength({
      bend: baseBend * ((sM * sL * sL * sL) / (sT * sT)),
      density: 0.25 * (sM / sL),
      gravity: 9.80665 * (sL / (sT * sT)),
    });
    assert.ok(nclose(scaledLen / baseLen, sL, 1e-12));

    const baseCurv: number = AutoMoviePhysicsCordMechanics.catenaryCurvature({
      from: { x: 0, y: 1, z: 0 },
      to: { x: 1.2, y: 1.3, z: 0 },
      length: 2,
    });
    const scaledCurv: number = AutoMoviePhysicsCordMechanics.catenaryCurvature({
      from: { x: 0, y: 1 * sL, z: 0 },
      to: { x: 1.2 * sL, y: 1.3 * sL, z: 0 },
      length: 2 * sL,
    });
    assert.ok(nclose(scaledCurv / baseCurv, 1 / sL, 1e-12));
  });

  test("computes area-equivalent circular radius and rectangular in-plane bending rigidity with unit scaling", (): void => {
    const width: number = 0.04;
    const thickness: number = 0.002;
    const bend: number = 0.001;
    const radius: number = AutoMoviePhysicsCordMechanics.equivalentCircularRadius({
      width,
      thickness,
    });
    assert.ok(nclose(Math.PI * radius * radius, width * thickness, 1e-12));

    const inPlane: number = AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({
      bend,
      width,
      thickness,
    });
    assert.ok(
      nclose(inPlane / bend, (width ** 3 * thickness) / (thickness ** 3 * width), 1e-12),
    );

    const sL: number = 3.2;
    const sM: number = 1.5;
    const sT: number = 0.9;
    const scaledRadius: number = AutoMoviePhysicsCordMechanics.equivalentCircularRadius({
      width: width * sL,
      thickness: thickness * sL,
    });
    assert.ok(nclose(scaledRadius / radius, sL, 1e-12));

    const scaledInPlane: number = AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({
      bend: bend * ((sM * sL * sL * sL) / (sT * sT)),
      width: width * sL,
      thickness: thickness * sL,
    });
    assert.ok(
      nclose(scaledInPlane / inPlane, (sM * sL * sL * sL) / (sT * sT), 1e-12),
    );

    assert.equal(
      AutoMoviePhysicsCordMechanics.equivalentCircularRadius({ width: 0, thickness }),
      0,
    );
    assert.equal(
      AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({ bend, width, thickness: -1 }),
      0,
    );
  });
});
