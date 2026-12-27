import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
} from "../contracts";

import { projectRecoveryMapPoint } from "./projectRecoveryMapPoint";

describe("projectRecoveryMapPoint", (): void => {
  const pose: IAutoMovieRecoveryMapPose = {
    rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    translation: [1, -1, 0],
  };
  const intrinsic: number[] = [8, 0, 3, 0, 12, -2, 0, 0, 1];

  test("preserves two view spans under a coupled change in pitch and section dimensions", (): void => {
    // Standing height 1.7 m. The reference cameras are level at 1.25 m.
    // An elliptical section with radii 0.18 and 0.12 m has projected
    // width 2 f a / sqrt(d² - b²) from the tangent triangle in plan.
    // Solve both tangent equations together at a different common height
    // of 1.245 m, keeping the axis anchors fixed in both images.
    const breadth: number = 0.18118447815796535;
    const depth: number = 0.12076793742621754;
    for (const [f, distance, a, b, pitch, height, range, horizontal, axial] of [
      [1200, 3.5, 0.18, 0.12, -0.031101079441980716, 1.1354476654694745, 3.521325038481272, breadth, depth],
      [1350, 4.1, 0.12, 0.18, -0.03642832215027436, 1.0947214603260818, 4.123496515442994, depth, breadth],
    ] as const) {
      const c: number = Math.cos(pitch);
      const s: number = Math.sin(pitch);
      const camera: IAutoMovieRecoveryMapPose = {
        rotation: [1, 0, 0, 0, c, -s, 0, s, c],
        translation: [0, height * c - range * s, height * s + range * c],
      };
      function pixel(x: number, y: number, z: number): [number, number] {
        const projection: IAutoMovieRecoveryMapProjection | null = projectRecoveryMapPoint(camera, [x, -y, z], [f, 0, 0, 0, f, 0, 0, 0, 1]);
        assert.ok(projection);
        return projection.pixel;
      }
      // Allow 64 binary64 roundings at the larger camera's focal scale.
      const tolerance: number = 64 * Number.EPSILON * 1350;
      assert.ok(nclose(pixel(0, 0, 0)[1], (1.25 * f) / distance, tolerance));
      assert.ok(nclose(pixel(0, 1.7, 0)[1], (-0.45 * f) / distance, tolerance));
      assert.ok(nclose(pixel(0, 1.245, 0)[1], 0, tolerance));
      const z: number = (-(axial ** 2) * c) / (range * c + (height - 1.245) * s);
      const x: number = horizontal * Math.sqrt(1 - (z / axial) ** 2);
      const right: [number, number] = pixel(x, 1.245, z);
      const span: number = right[0] - pixel(-x, 1.245, z)[0];
      assert.ok(nclose(span, (2 * f * a) / Math.sqrt(distance ** 2 - b ** 2), tolerance));
      // The held-out tangent row is f tan(pitch) q / (1 - q), where
      // q is the squared ratio of projected axial radius to centre depth.
      const q: number = (axial * c / (range * c + (height - 1.245) * s)) ** 2;
      const tangentRow: number = (f * Math.tan(pitch) * q) / (1 - q);
      assert.ok(nclose(right[1], tangentRow, tolerance));
    }
  });

  test("retains physical breadth sensitivity with an unobservable camera direction", (): void => {
    // At 4 m, a 10 mm increase in full breadth moves two endpoints
    // 1.5 px each. Free focal length absorbs the entire change unless
    // the known 1.6 m height also constrains magnification.
    for (const unit of [1, 1000]) {
      const camera: IAutoMovieRecoveryMapPose = {
        rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
        translation: [0, 0, 4 * unit],
      };
      const rows: number[][] = [];
      const target: number[] = [];
      for (const [x, y, axis] of [[-0.2, 0, 0], [0.2, 0, 0], [0, -0.8, 1], [0, 0.8, 1]] as const) {
        const projection: IAutoMovieRecoveryMapProjection | null = projectRecoveryMapPoint(
          camera, [x * unit, y * unit, 0], [1200, 0, 0, 0, 1200, 0, 0, 0, 1],
        );
        assert.ok(projection);
        // Focal length and distance are redundant on a frontoparallel plane.
        rows.push([projection.pixel[axis] / 1200, projection.cameraJacobian[axis]![5]! * unit]);
        target.push(projection.pointJacobian[axis]![0]! * Math.sign(x) * 0.005 * unit);
      }
      for (const count of [2, 4]) {
        const factors: IAutoMovieSingularDecomposition = AutoMovieGeometryMath.decomposeSingularMatrix(rows.slice(0, count), {
          maxEntries: 8,
          maxSweeps: 32,
        });
        assert.equal(factors.numericalRank, 1);
        const direction: number[] = factors.leftColumns[0]!;
        const along: number = direction.reduce((sum: number, v: number, i: number): number => sum + v * target[i]!, 0);
        const residual: number[] = direction.map((v: number, i: number): number => target[i]! - along * v);
        // The height-to-breadth ratio is 4. The orthogonal component
        // of the width axis has length 4/sqrt(17) in this two-span plane.
        const expected: number = count === 2 ? 0 : 1.5 * Math.SQRT2 * 4 / Math.sqrt(17);
        assert.ok(nclose(Math.hypot(...residual), expected, 128 * Number.EPSILON));
      }
    }
  });

  test("differentiates the pinhole projection through separate rotation and translation coordinates", (): void => {
    // The camera point is (2, 1, 4). Rotation acts only on (1, 2, 4).
    assert.deepEqual(projectRecoveryMapPoint(pose, [1, 2, 4], intrinsic), {
      pixel: [7, 1],
      depth: 4,
      cameraJacobian: [[-2, 9, -4, 2, 0, -1], [-13.5, 0.75, 3, 0, 3, -0.75]],
      pointJacobian: [[2, 0, -1], [0, 3, -0.75]],
    });
  });

  test("returns null for a point on the camera plane", (): void => {
    assert.equal(projectRecoveryMapPoint(pose, [1, 2, 0], intrinsic), null);
  });

  test("projects a point and differentiates camera and world coordinates", (): void => {
    const calibration: number[] = [100, 0, 50, 0, 200, 60, 0, 0, 1];
    const identity: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    // The camera point is (1, 2, 2), so the pixel is (50 + 100/2, 60 + 400/2).
    const projection = projectRecoveryMapPoint({ rotation: identity, translation: [0, 0, 2] }, [1, 2, 0], calibration);
    assert.ok(projection !== null, "a projection exists");
    function close(actual: readonly number[], expected: number[]): boolean {
      return actual.length === expected.length && actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= 1e-12);
    }
    assert.ok(close(projection.pixel, [100, 260]), "the pixel");
    assert.equal(projection.depth, 2, "the depth");
    assert.ok(close(projection.pointJacobian[0]!, [50, 0, -25]) && close(projection.pointJacobian[1]!, [0, 100, -100]), "the point rows");
    assert.ok(
      close(projection.cameraJacobian[0]!, [-50, 25, -100, 50, 0, -25]) &&
        close(projection.cameraJacobian[1]!, [-200, 100, 100, 0, 100, -100]),
      "the camera rows",
    );
    assert.equal(projectRecoveryMapPoint({ rotation: identity, translation: [0, 0, -1] }, [0, 0, 0], calibration), null, "behind the camera");
  });

  test("refuses nonrepresentable derivatives and camera coordinates before publishing results", (): void => {
    const calibration: number[] = [100, 0, 50, 0, 200, 60, 0, 0, 1];
    const identity: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    assert.throws(
      () =>
        projectRecoveryMapPoint(
          { rotation: identity, translation: [0, 0, 2] },
          [1, 2, 0],
          [Number.MAX_VALUE, Number.MAX_VALUE, ...calibration.slice(2)],
        ),
      { termination: "nonfinite", message: "camera-map: nonrepresentable projection derivative" },
    );
    assert.throws(
      () => projectRecoveryMapPoint({ rotation: identity, translation: [Number.MAX_VALUE, 0, 2] }, [Number.MAX_VALUE, 2, 0], calibration),
      { termination: "nonfinite", message: "camera-map: nonrepresentable camera coordinates" },
    );
    assert.equal(projectRecoveryMapPoint({ rotation: identity, translation: [0, 0, 2] }, [Number.NaN, 2, 0], calibration), null);
    assert.equal(projectRecoveryMapPoint({ rotation: identity, translation: [0, 0, 2] }, [1, 2, Number.NaN], calibration), null);
  });
});
