import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Bind an entire patch within a supporting triangle by projecting each point onto the
 * triangle's barycentric coordinates and signed normal offset, then reconstructing it on
 * the deformed triangle frame. Do not extrapolate past the supporting face or choose
 * between tied faces.
 */
export function garmentSurfaceBinding(
  neutral: IAutoMovieModelProducts["wearer"],
  chart: Float64Array,
): ((skin: ArrayLike<number>, output: Float32Array | Float64Array) => boolean) | undefined {
  const vector: typeof AutoMovieGeometryVector3 = AutoMovieGeometryVector3;
  let best: number = Infinity;
  let binding: ((skin: ArrayLike<number>, output: Float32Array | Float64Array) => boolean) | undefined;
  for (let i: number = 0; i < neutral.indices.length; i += 3) {
    const a: number = 3 * neutral.indices[i]!;
    const b: number = 3 * neutral.indices[i + 1]!;
    const c: number = 3 * neutral.indices[i + 2]!;
    const face: IFace | undefined = frame(neutral.positions, a, b, c);
    if (!face) continue;
    const { origin, u, v, normal } = face;
    const dualU: IAutoMovieVector3 = vector.cross(v, normal);
    const dualV: IAutoMovieVector3 = vector.cross(normal, u);
    const scale: number = vector.dot(u, dualU);
    const rows: number[] = [];
    let maximum: number = 0;
    for (let j: number = 0; j < chart.length; j += 3) {
      const displacement: IAutoMovieVector3 = vector.subtract(
        point(chart, j),
        origin,
      );
      const x: number = vector.dot(displacement, dualU) / scale;
      const y: number = vector.dot(displacement, dualV) / scale;
      const h: number = vector.dot(displacement, normal);
      if (x >= 0 && y >= 0 && x + y <= 1 && h > 0 && h <= best) {
        rows.push(x, y, h);
        maximum = Math.max(maximum, h);
      } else break;
    }
    if (rows.length !== chart.length) continue;
    if (maximum === best) {
      binding = undefined;
      continue;
    }
    best = maximum;
    binding = (skin: ArrayLike<number>, output: Float32Array | Float64Array): boolean => {
      const target: IFace | undefined = frame(skin, a, b, c);
      if (!target) return false;
      for (let j: number = 0; j < rows.length; j += 3) {
        let k: number = j;
        for (const axis of ["x", "y", "z"] as const)
          output[k++] = target.origin[axis] + rows[j]! * target.u[axis] +
            rows[j + 1]! * target.v[axis] + rows[j + 2]! * target.normal[axis];
      }
      return true;
    };
  }
  return binding;
}

interface IFace {
  origin: IAutoMovieVector3;
  u: IAutoMovieVector3;
  v: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}

function point(data: ArrayLike<number>, i: number): IAutoMovieVector3 {
  return { x: data[i]!, y: data[i + 1]!, z: data[i + 2]! };
}

function frame(
  data: ArrayLike<number>,
  a: number,
  b: number,
  c: number,
): IFace | undefined {
  const origin: IAutoMovieVector3 = point(data, a);
  const u: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    point(data, b),
    origin,
  );
  const v: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    point(data, c),
    origin,
  );
  const n: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(u, v);
  const length: number = AutoMovieGeometryMath.hypot(n.x, n.y, n.z);
  // Detects arithmetic overflow in triangle normal length.
  if (length <= 0 || length === Infinity) return undefined;
  return {
    origin,
    u,
    v,
    normal: { x: n.x / length, y: n.y / length, z: n.z / length },
  };
}
