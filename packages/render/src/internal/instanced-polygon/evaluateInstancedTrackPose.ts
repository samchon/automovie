import { INSTANCED_TRACK_ROW_STRIDE } from "./INSTANCED_TRACK_ROW_STRIDE";
import type { IEvaluatedInstancedTrackPart } from "./IEvaluatedInstancedTrackPart";
import type { IEvaluatedInstancedTrackPose } from "./IEvaluatedInstancedTrackPose";
import type { IInstancedPolygonTrack } from "./IInstancedPolygonTrack";
import { evaluateInstancedTrackFrame } from "./evaluateInstancedTrackFrame";

/**
 * Evaluate one rigid part (or the actor root when `partIndex === track.order.length`)
 * from a packed display track at any film second using linear translation
 * interpolation and shortest-arc normalized linear quaternion interpolation
 * (nlerp).
 *
 * Mirrors the GPU vertex shader in `INSTANCED_TRACK_PARS` so CPU checks and
 * vertex/pixel comparisons against `buildHumanPolygon` use the exact same
 * rigid-body formula.
 */
export function evaluateInstancedTrackPose(
  track: IInstancedPolygonTrack,
  seconds: number,
  sampleIndex: number = 0,
): IEvaluatedInstancedTrackPose {
  const { lower, upper, fraction }: ReturnType<typeof evaluateInstancedTrackFrame> =
    evaluateInstancedTrackFrame(track, seconds);
  const rowsPerSample: number = track.order.length + 1;
  const sampleCount: number = track.offsets.length;
  const values: Float64Array | Float32Array = track.values;

  function readRow(row: number): {
    readonly position: [number, number, number];
    readonly rotation: [number, number, number, number];
    readonly scalar: number;
  } {
    const base0: number =
      ((lower * sampleCount + sampleIndex) * rowsPerSample + row) *
      INSTANCED_TRACK_ROW_STRIDE;
    const base1: number =
      ((upper * sampleCount + sampleIndex) * rowsPerSample + row) *
      INSTANCED_TRACK_ROW_STRIDE;
    const tx: number =
      values[base0]! + (values[base1]! - values[base0]!) * fraction;
    const ty: number =
      values[base0 + 1]! +
      (values[base1 + 1]! - values[base0 + 1]!) * fraction;
    const tz: number =
      values[base0 + 2]! +
      (values[base1 + 2]! - values[base0 + 2]!) * fraction;
    const scalar: number =
      values[base0 + 3]! +
      (values[base1 + 3]! - values[base0 + 3]!) * fraction;
    const q0x: number = values[base0 + 4]!;
    const q0y: number = values[base0 + 5]!;
    const q0z: number = values[base0 + 6]!;
    const q0w: number = values[base0 + 7]!;
    let q1x: number = values[base1 + 4]!;
    let q1y: number = values[base1 + 5]!;
    let q1z: number = values[base1 + 6]!;
    let q1w: number = values[base1 + 7]!;
    if (q0x * q1x + q0y * q1y + q0z * q1z + q0w * q1w < 0) {
      q1x = -q1x;
      q1y = -q1y;
      q1z = -q1z;
      q1w = -q1w;
    }
    const qx: number = q0x + (q1x - q0x) * fraction;
    const qy: number = q0y + (q1y - q0y) * fraction;
    const qz: number = q0z + (q1z - q0z) * fraction;
    const qw: number = q0w + (q1w - q0w) * fraction;
    const len: number = Math.hypot(qx, qy, qz, qw) || 1;
    return {
      position: [tx, ty, tz],
      rotation: [qx / len, qy / len, qz / len, qw / len],
      scalar,
    };
  }

  const rootRow: {
    readonly position: [number, number, number];
    readonly rotation: [number, number, number, number];
    readonly scalar: number;
  } = readRow(track.order.length);
  const parts: IEvaluatedInstancedTrackPart[] = track.order.map(
    (bone: string, index: number): IEvaluatedInstancedTrackPart => {
      const partRow = readRow(index);
      return {
        bone,
        position: partRow.position,
        rotation: partRow.rotation,
      };
    },
  );
  return {
    root: {
      position: rootRow.position,
      rotation: rootRow.rotation,
      compression: rootRow.scalar,
    },
    parts,
  };
}
