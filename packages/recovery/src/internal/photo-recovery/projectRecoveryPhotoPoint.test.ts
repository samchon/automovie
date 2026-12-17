import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import type { IRecoveryPhotoProjection } from "./IRecoveryPhotoProjection";
import type { IRecoveryPhotoRow } from "./IRecoveryPhotoRow";
import type { IRecoveryPhotoSensitivity } from "./IRecoveryPhotoSensitivity";
import { measureRecoveryPhotoSensitivity } from "./measureRecoveryPhotoSensitivity";
import { projectRecoveryPhotoPoint } from "./projectRecoveryPhotoPoint";

describe("projectRecoveryPhotoPoint", (): void => {
  const pose: IAutoMovieRecoveryMapPose = {
    rotation: [1, 0, 0, 0, -1, 0, 0, 0, -1],
    translation: [0, 0, 4],
  };
  const square: number[] = [1200, 0, 500, 0, 1200, 300, 0, 0, 1];

  test("matches independent finite changes of focal scales, skew and principal point", (): void => {
    const site: AutoMovieVector3Tuple = [-0.25, 0.125, 0.5];
    const skew: number[] = [1200, 7, 500, 0, 1110, 300, 0, 0, 1];
    for (const [freedom, intrinsic, directions] of [
      ["free", skew, [[0], [4], [1], [2], [5]]],
      ["square", square, [[0, 4], [2], [5]]],
    ] as const) {
      const projection: IRecoveryPhotoProjection | null = projectRecoveryPhotoPoint(pose, site, intrinsic, freedom);
      assert.ok(projection);
      for (const [column, indices] of directions.entries()) {
        function shift(amount: number): IAutoMovieRecoveryMapProjection {
          const changed: number[] = [...intrinsic];
          for (const i of indices) changed[i] = changed[i]! + amount;
          const result: IAutoMovieRecoveryMapProjection | null = projectRecoveryMapPoint(pose, site, changed);
          assert.ok(result);
          return result;
        }
        // Pixel dependence is affine in each tested intrinsic. A 16 px
        // separation bounds cancellation by a few ulps at pixel scale.
        const plus: IAutoMovieRecoveryMapProjection = shift(8);
        const minus: IAutoMovieRecoveryMapProjection = shift(-8);
        for (const axis of [0, 1] as const)
          assert.ok(nclose(
            projection.intrinsicJacobian[axis][column]!,
            (plus.pixel[axis] - minus.pixel[axis]) / 16,
            8 * Number.EPSILON * 500 / 16,
          ));
      }
    }
    for (const [index, value] of [[1, 7], [4, 1110]] as const) {
      const changed: number[] = [...square];
      changed[index] = value;
      assert.throws(() => projectRecoveryPhotoPoint(pose, site, changed, "square"), /tied focal lengths/u);
    }
    assert.throws(() => projectRecoveryPhotoPoint(pose, [0, NaN, 1], square, "fixed"), /finite/u);
    assert.equal(projectRecoveryPhotoPoint(pose, [0, 0, 4], square, "free"), null);
  });

  test("separates a focal or distance bound from complete absorption of a chord", (): void => {
    // Both endpoints move 1.5 px for a 10 mm increase. Changing f by
    // 30 px or distance by 0.1 m cancels the linearized image change.
    for (const freedom of ["fixed", "square", "free"] as const)
      for (const freeDistance of [false, true]) {
        const rows: IRecoveryPhotoRow[] = [];
        for (const sign of [-1, 1]) {
          const p: IRecoveryPhotoProjection | null = projectRecoveryPhotoPoint(pose, [0.2 * sign, 0, 0], square, freedom);
          assert.ok(p);
          for (const axis of [0, 1] as const)
            rows.push({
              source: "measurement",
              target: p.pointJacobian[axis]![0]! * 0.005 * sign,
              nuisance: [...p.intrinsicJacobian[axis], ...(freeDistance ? [p.cameraJacobian[axis]![5]!] : [])],
            });
        }
        const radii: number[] = rows[0]!.nuisance.map((): number => 30);
        if (freeDistance) radii[radii.length - 1] = 0.1;
        for (const fraction of [1, 0.2]) {
          const result: IRecoveryPhotoSensitivity = requireRecoveryValue(
            measureRecoveryPhotoSensitivity(rows, radii.map((r: number): number => r * fraction), 1, {
              maxEntries: 36,
              maxSweeps: 64,
              maxFaceSolves: 16,
              orthogonalityTolerance: 64 * Number.EPSILON,
            }),
          );
          // Each admitted change absorbs its fraction of both displacements.
          const count: number = Number(freedom !== "fixed") + Number(freeDistance);
          const expected: number = 1.5 * Math.SQRT2 * Math.max(0, 1 - count * fraction);
          assert.equal(result.decision, expected > 1 ? "separated" : "within-threshold");
          assert.ok(nclose(result.lowerBound, expected, 1e-12));
          assert.ok(nclose(result.upperBound, expected, 1e-12));
        }
      }
  });
});
