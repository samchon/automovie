import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IFreeFlightInertiaSample } from "./IFreeFlightInertiaSample";
import type { IFreeFlightRotationRecord } from "./IFreeFlightRotationRecord";
import type { IFreeFlightRotationResult } from "./IFreeFlightRotationResult";

/**
 * Integrate rigid-body free-flight rotation `R' = R [w]x` with
 * `w = I^-1 (R^T L - h)` and its three exact body-frame sensitivity tangents
 * with respect to constant world angular momentum `L` using classical RK4.
 *
 * Source: `google-deepmind/mujoco@da8449a1` (Apache-2.0),
 * `src/engine/engine_forward.c:2163-2173,2198`,
 * `test/engine/engine_passive_test.cc:5208-5331`.
 */
export function integrateFreeFlightRotation(
  table: readonly { readonly time: number; readonly shape: IFreeFlightInertiaSample }[],
  axes: Rotation,
  directions: readonly Vector[],
  momentum: Vector,
): IFreeFlightRotationResult {
  const back: Rotation = Q.inverse(axes);
  const zero: Vector = { x: 0, y: 0, z: 0 };
  let state: IIntegrationState = {
    q: Q.identity(),
    tangent: directions.map((): Vector => zero),
  };
  const records: IFreeFlightRotationRecord[] = [];
  let pitch: number = 0;
  let tilt: number = 0;
  let twist: number = 0;

  function rate(
    { q, tangent }: IIntegrationState,
    shape: IFreeFlightInertiaSample,
  ) {
    const inverse: Rotation = Q.inverse(q);
    const carried: Vector = Q.rotateVector(inverse, momentum);
    const w: Vector = shape.solve(V.subtract(carried, shape.relative));
    const dq: Rotation = Q.multiply(q, { ...w, w: 0 });
    return {
      q: { x: dq.x / 2, y: dq.y / 2, z: dq.z / 2, w: dq.w / 2 },
      tangent: tangent.map((eta: Vector, i: number): Vector =>
        V.subtract(
          shape.solve(
            V.add(
              V.cross(carried, eta),
              Q.rotateVector(inverse, directions[i]!),
            ),
          ),
          V.cross(w, eta),
        ),
      ),
      spin: Q.rotateVector(q, w),
    };
  }

  function step(
    base: IIntegrationState,
    k: IIntegrationState,
    h: number,
  ): IIntegrationState {
    return {
      q: Q.normalize({
        x: base.q.x + h * k.q.x,
        y: base.q.y + h * k.q.y,
        z: base.q.z + h * k.q.z,
        w: base.q.w + h * k.q.w,
      }),
      tangent: base.tangent.map((v: Vector, i: number): Vector =>
        V.addScaled(v, k.tangent[i]!, h),
      ),
    };
  }

  const x: Vector = { x: 1, y: 0, z: 0 };
  const y: Vector = { x: 0, y: 1, z: 0 };
  const tau: number = 2 * Math.PI;

  for (let i: number = 0; i < table.length; i += 2) {
    const { time, shape } = table[i]!;
    const a = rate(state, shape);
    records.push({
      time,
      q: state.q,
      spin: a.spin,
      centre: shape.centre,
      velocity: shape.velocity,
    });
    if (i + 2 >= table.length) break;
    const mid: IFreeFlightInertiaSample = table[i + 1]!.shape;
    const end = table[i + 2]!;
    const h: number = end.time - time;
    const b = rate(step(state, a, h / 2), mid);
    const c = rate(step(state, b, h / 2), mid);
    const d = rate(step(state, c, h), end.shape);
    const sum = (key: keyof Rotation): number =>
      a.q[key] + 2 * (b.q[key] + c.q[key]) + d.q[key];
    state = step(
      state,
      {
        q: { x: sum("x"), y: sum("y"), z: sum("z"), w: sum("w") },
        tangent: a.tangent.map((v: Vector, j: number): Vector =>
          V.addScaled(
            V.add(v, d.tangent[j]!),
            V.add(b.tangent[j]!, c.tangent[j]!),
            2,
          ),
        ),
      },
      h / 6,
    );
    // Unwrap Yeadon's Rx(pitch) Rz(tilt) Ry(twist) at each accepted step.
    const local: Rotation = Q.multiply(Q.multiply(back, state.q), axes);
    const long: Vector = Q.rotateVector(local, y);
    const phi: number = Math.atan2(long.z, long.y);
    tilt = -Math.asin(Math.max(-1, Math.min(1, long.x)));
    const lateral: Vector = Q.rotateVector(local, x);
    const psi: number = Math.atan2(
      Math.sin(phi) * lateral.y - Math.cos(phi) * lateral.z,
      lateral.x / Math.cos(tilt),
    );
    pitch = phi + tau * Math.round((pitch - phi) / tau);
    twist = psi + tau * Math.round((twist - psi) / tau);
  }

  // Invert the three instantaneous body axes of the same angle chart.
  const jacobian: (readonly [number, number, number])[] = state.tangent.map(
    (eta: Vector): readonly [number, number, number] => {
      const v: Vector = Q.rotateVector(back, eta);
      const first: number =
        (Math.cos(twist) * v.x + Math.sin(twist) * v.z) / Math.cos(tilt);
      return [
        first,
        Math.cos(twist) * v.z - Math.sin(twist) * v.x,
        v.y + Math.sin(tilt) * first,
      ] as const;
    },
  );
  return { records, tangent: state.tangent, jacobian, pitch, tilt, twist };
}

interface IIntegrationState {
  readonly q: Rotation;
  readonly tangent: Vector[];
}
