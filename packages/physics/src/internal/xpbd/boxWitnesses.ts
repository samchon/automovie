import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBody } from "./IBody";
import type { IContact } from "./IContact";

// Adapted to world axes and separate local witnesses from Randy Gaul's qu3e
// 1f519c95 src/collision/q3Collide.cpp:34-78,165-391,397-477,480-748.
// The axis bias and clipping band are manifold choices, never clearance bounds.
export function boxWitnesses(a: IBody, b: IBody, contacts: IContact[]): void {
  const displacement: Vector = V.subtract(b.center, a.center);
  function radius(body: IBody, axis: Vector): number {
    const e: Vector = body.halfExtents!;
    return Math.abs(V.dot(axis, body.axes[0]!)) * e.x +
      Math.abs(V.dot(axis, body.axes[1]!)) * e.y + Math.abs(V.dot(axis, body.axes[2]!)) * e.z;
  }
  function gap(axis: Vector): number {
    return Math.abs(V.dot(displacement, axis)) -
      (radius(a, axis) +
      radius(b, axis));
  }
  let faceA: number = -Infinity;
  let faceB: number = -Infinity;
  let ia: number = 0;
  let ib: number = 0;
  let parallel: boolean = false;
  for (let i: number = 0; i < 3; ++i) {
    const da: number = gap(a.axes[i]!);
    const db: number = gap(b.axes[i]!);
    if (da > 0 || db > 0) return;
    if (da > faceA) {
      ia = i;
      faceA = da;
    }
    if (db > faceB) {
      ib = i;
      faceB = db;
    }
    for (const axis of b.axes)
      if (Math.abs(V.dot(a.axes[i]!, axis)) + 1e-6 >= 1) parallel = true;
  }
  let edge: number = -Infinity;
  let edgeA: number = 0;
  let edgeB: number = 0;
  let edgeNormal: Vector | undefined;
  if (!parallel) for (let i: number = 0; i < 3; ++i) for (
    let j: number = 0;
    j < 3;
    ++j
  ) {
    const axis: Vector = V.normalize(V.cross(a.axes[i]!, b.axes[j]!));
    const d: number = gap(axis);
    if (d > 0) return;
    if (d > edge) {
      edge = d;
      edgeA = i;
      edgeB = j;
      edgeNormal = axis; }
  }
  const inverseA = Q.inverse(a.orientation);
  const inverseB = Q.inverse(b.orientation);
  function append(
    p: Vector,
    q: Vector,
    normal: Vector,
    separation: number,
  ): void {
    contacts.push({
      a,
      b,
      normal,
      point: V.prepareLerp(p, q)(0.5),
      separation,
      localA: Q.rotateVector(inverseA, V.subtract(p, a.center)),
      localB: Q.rotateVector(inverseB, V.subtract(q, b.center)),
      impulse: 0,
      impulseA: 0,
      impulseB: 0,
      delta: 0,
    });
  }
  if (edgeNormal && 0.95 * edge > Math.max(faceA, faceB) + 0.01) {
    const n: Vector = V.dot(edgeNormal, displacement) < 0
      ? V.scale(edgeNormal, -1)
      : edgeNormal;
    function support(body: IBody, skip: number, sign: number): Vector {
      let p: Vector = body.center;
      for (let i: number = 0; i < 3; ++i) if (i !== skip) {
        const u: Vector = body.axes[i]!;
        const extent: number = V.component(body.halfExtents!, i);
        p = V.addScaled(p, u, sign * V.dot(u, n) < 0 ? -extent : extent);
      }
      return p;
    }
    const p: Vector = support(a, edgeA, 1);
    const q: Vector = support(b, edgeB, -1);
    const u: Vector = a.axes[edgeA]!;
    const v: Vector = b.axes[edgeB]!;
    const r: Vector = V.subtract(p, q);
    const uv: number = V.dot(u, v);
    const t: number = (uv * V.dot(v, r) - V.dot(u, r)) / (1 - uv * uv);
    append(
      V.addScaled(p, u, t),
      V.addScaled(q, v, uv * t + V.dot(v, r)),
      n,
      edge,
    );
    return;
  }
  const flipped: boolean = 0.95 * faceB > faceA + 0.01;
  const ref: IBody = flipped ? b : a;
  const incident: IBody = flipped ? a : b;
  const index: number = flipped ? ib : ia;
  const axis: Vector = ref.axes[index]!;
  const normal: Vector = V.dot(axis, displacement) < 0
    ? V.scale(axis, -1)
    : axis;
  const n: Vector = flipped ? V.scale(normal, -1) : normal;
  let face: number = 0;
  for (let i: number = 1; i < 3; ++i)
    if (
      Math.abs(V.dot(incident.axes[i]!, n)) >
      Math.abs(V.dot(incident.axes[face]!, n))
    )
      face = i;
  const w: Vector = incident.axes[face]!;
  const center: Vector = V.addScaled(
    incident.center,
    w,
    (V.dot(w, n) < 0 ? 1 : -1) * V.component(incident.halfExtents!, face),
  );
  const extent = (i: number): Vector =>
    V.scale(incident.axes[i]!, V.component(incident.halfExtents!, i));
  const u: Vector = extent((face + 1) % 3);
  const v: Vector = extent((face + 2) % 3);
  let polygon: Vector[] = [
    V.add(V.add(center, u), v),
    V.add(V.subtract(center, u), v),
    V.subtract(V.subtract(center, u), v),
    V.subtract(V.add(center, u), v),
  ];
  for (const sign of [1, -1]) for (
    const side of
    [(index + 1) % 3, (index + 2) % 3]
  ) {
    const distance = (p: Vector): number => sign * V.dot(V.subtract(p, ref.center), ref.axes[side]!) -
      V.component(ref.halfExtents!, side);
    const clipped: Vector[] = [];
    let previous: Vector = polygon[polygon.length - 1]!;
    let before: number = distance(previous);
    for (const point of polygon) {
      const after: number = distance(point);
      if (
        (before < 0 &&
        after < 0) ||
        Math.abs(before) < 0.005 ||
        Math.abs(after) < 0.005
      )
        clipped.push(point);
      else if ((before < 0) !== (after < 0)) {
        clipped.push(V.prepareLerp(previous, point)(before / (before - after)));
        if (after < 0) clipped.push(point);
      }
      previous = point;
      before = after;
    }
    if (!clipped.length) return;
    polygon = clipped;
  }
  for (const point of polygon) {
    const depth: number = V.dot(V.subtract(point, ref.center), n) -
      V.component(ref.halfExtents!, index);
    if (depth > 0) continue;
    const projection: Vector = V.addScaled(point, n, -depth);
    if (flipped) append(point, projection, normal, depth);
    else append(projection, point, normal, depth);
  }
}
