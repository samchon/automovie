import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { evaluateInstancedTrackPose } from "./evaluateInstancedTrackPose";
import type { IInstancedPolygonTrack } from "./IInstancedPolygonTrack";

describe("evaluateInstancedTrackPose", (): void => {
  test("interpolates translation linearly and quaternion along the shortest arc without shear", (): void => {
    // 2 frames, 1 part + 1 root = 2 rows per frame, 8 floats per row.
    // Frame 0: part at (0,0,0), identity q = (0,0,0,1); root at (1,0,0), compression 0.
    // Frame 1: part at (2,4,6), negated 90-deg Y rotation q = -(0, sin45, 0, cos45);
    //          root at (3,0,0), compression 0.04.
    const s45: number = Math.SQRT1_2;
    const values: Float64Array = new Float64Array([
      // frame 0: part 0, root
      0, 0, 0, 0, 0, 0, 0, 1,
      1, 0, 0, 0, 0, 0, 0, 1,
      // frame 1: part 0 (antipodal sign to test hemisphere flip), root
      2, 4, 6, 0, 0, -s45, 0, -s45,
      3, 0, 0, 0.04, 0, 0, 0, 1,
    ]);
    const track: IInstancedPolygonTrack = {
      rate: 1,
      start: 0,
      frames: 2,
      offsets: [0],
      order: ["chest"],
      values,
    };
    const mid = evaluateInstancedTrackPose(track, 0.5);
    assert.deepEqual(mid.parts[0]!.position, [1, 2, 3]);
    assert.deepEqual(mid.root.position, [2, 0, 0]);
    assert.ok(Math.abs(mid.root.compression - 0.02) < 1e-12);
    // Shortest-arc nlerp between 0 deg and +90 deg around Y gives 45 deg:
    // q = (0, sin(22.5 deg), 0, cos(22.5 deg)), unit length = 1.
    const [qx, qy, qz, qw] = mid.parts[0]!.rotation;
    assert.ok(Math.abs(Math.hypot(qx, qy, qz, qw) - 1) < 1e-12);
    assert.ok(Math.abs(qx) < 1e-12);
    assert.ok(Math.abs(qy - Math.sin(Math.PI / 8)) < 1e-12);
    assert.ok(Math.abs(qz) < 1e-12);
    assert.ok(Math.abs(qw - Math.cos(Math.PI / 8)) < 1e-12);
  });

  test("preserves bit-exact Float32/Float64 boundary frames, clamps out-of-range seconds, and selects sub-samples", (): void => {
    // 2 frames, 2 sub-samples per frame, 1 part + 1 root = 2 rows/sample -> 32 floats/frame.
    const raw: number[] = [
      // frame 0, sample 0: part (-0, 1.5, -2.25), root (0.5, 0, -0.5, comp=0.01)
      -0, 1.5, -2.25, 0, 0, 0, 0, 1,
      0.5, 0, -0.5, 0.01, 0, 0, 0, 1,
      // frame 0, sample 1: part (10, 20, 30), root (1, 2, 3, comp=0.02)
      10, 20, 30, 0, 0, 0, 0, 1,
      1, 2, 3, 0.02, 0, 0, 0, 1,
      // frame 1, sample 0: part (4, 5.5, 6.25), root (2.5, 0, 1.5, comp=0.03)
      4, 5.5, 6.25, 0, 0, 0, 0, 1,
      2.5, 0, 1.5, 0.03, 0, 0, 0, 1,
      // frame 1, sample 1: part (14, 24, 34), root (5, 6, 7, comp=0.04)
      14, 24, 34, 0, 0, 0, 0, 1,
      5, 6, 7, 0.04, 0, 0, 0, 1,
    ];
    const trackF32: IInstancedPolygonTrack = {
      rate: 2,
      start: 1,
      frames: 2,
      offsets: [-0.01, 0.01],
      order: ["chest"],
      values: new Float32Array(raw),
    };
    const trackF64: IInstancedPolygonTrack = {
      ...trackF32,
      values: new Float64Array(new Float32Array(raw)),
    };

    // Exact start/end and out-of-range clamping match bit-exactly between Float32 and Float64 storage.
    for (const [seconds, sampleIndex] of [
      [-10, 0],
      [1, 0],
      [1.25, 0],
      [1.5, 0],
      [99, 0],
      [1, 1],
      [1.25, 1],
      [1.5, 1],
    ] as const) {
      const a = evaluateInstancedTrackPose(trackF32, seconds, sampleIndex);
      const b = evaluateInstancedTrackPose(trackF64, seconds, sampleIndex);
      for (let k: number = 0; k < 3; ++k) {
        assert.ok(Object.is(a.parts[0]!.position[k], b.parts[0]!.position[k]));
        assert.ok(Object.is(a.root.position[k], b.root.position[k]));
      }
      for (let k: number = 0; k < 4; ++k) {
        assert.ok(Object.is(a.parts[0]!.rotation[k], b.parts[0]!.rotation[k]));
        assert.ok(Object.is(a.root.rotation[k], b.root.rotation[k]));
      }
      assert.ok(Object.is(a.root.compression, b.root.compression));
    }

    // Sub-sample 1 at midpoint 1.25 interpolates strictly within sample 1 (never bleeding into sample 0).
    const midSample1 = evaluateInstancedTrackPose(trackF32, 1.25, 1);
    assert.deepEqual(midSample1.parts[0]!.position, [12, 22, 32]);
    assert.deepEqual(midSample1.root.position, [3, 4, 5]);
    assert.ok(Math.abs(midSample1.root.compression - 0.03) < 1e-6);

    // Out-of-range clamp returns exact start/end frame poses.
    assert.deepEqual(
      evaluateInstancedTrackPose(trackF32, -5, 0),
      evaluateInstancedTrackPose(trackF32, 1, 0),
    );
    assert.deepEqual(
      evaluateInstancedTrackPose(trackF32, 50, 1),
      evaluateInstancedTrackPose(trackF32, 1.5, 1),
    );
  });
});
