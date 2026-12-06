import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
});
