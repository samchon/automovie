import type * as THREE from "three";

/**
 * Exact conservative continuous collision detection for a moving vertex against
 * a moving triangle over `t in [0, 1]` with minimum separation `minSeparation`.
 *
 * Direct port of Tight-Inclusion `ticcd::vertexFaceCCD` (Wang et al., ACM TOG /
 * SIGGRAPH 2021, commit `6f84001a790a`,
 * `src/tight_inclusion/ccd.cpp:76-107,290-335`,
 * `src/tight_inclusion/interval_root_finder.cpp:37-212,695-727`,
 * `src/tight_inclusion/avx.cpp:87-114`, MIT license, Copyright (c) 2020 Bolun
 * Wang, Zachary Ferguson, Teseo Schneider, Xin Jiang, Marco Attene, and Daniele
 * Panozzo).
 *
 * @returns `false` when the vertex and triangle are mathematically proven to
 *   stay strictly farther than `minSeparation` apart for all `t in [0, 1]`;
 *   `true` when a collision or separation within `minSeparation + tolerance`
 *   cannot be ruled out (zero false negatives).
 */
export function tightInclusionVertexFaceCcd(
  vT0: THREE.Vector3,
  f0T0: THREE.Vector3,
  f1T0: THREE.Vector3,
  f2T0: THREE.Vector3,
  vT1: THREE.Vector3,
  f0T1: THREE.Vector3,
  f1T1: THREE.Vector3,
  f2T1: THREE.Vector3,
  minSeparation: number,
  tolerance: number = 1e-6,
  maxIterations: number = 256,
): boolean {
  const filter: number =
    minSeparation > 0 ? VF_FILTER_POS_MS : VF_FILTER_ZERO_MS;
  const dx: number = Math.max(
    1,
    Math.abs(vT0.x),
    Math.abs(f0T0.x),
    Math.abs(f1T0.x),
    Math.abs(f2T0.x),
    Math.abs(vT1.x),
    Math.abs(f0T1.x),
    Math.abs(f1T1.x),
    Math.abs(f2T1.x),
  );
  const dy: number = Math.max(
    1,
    Math.abs(vT0.y),
    Math.abs(f0T0.y),
    Math.abs(f1T0.y),
    Math.abs(f2T0.y),
    Math.abs(vT1.y),
    Math.abs(f0T1.y),
    Math.abs(f1T1.y),
    Math.abs(f2T1.y),
  );
  const dz: number = Math.max(
    1,
    Math.abs(vT0.z),
    Math.abs(f0T0.z),
    Math.abs(f1T0.z),
    Math.abs(f2T0.z),
    Math.abs(vT1.z),
    Math.abs(f0T1.z),
    Math.abs(f1T1.z),
    Math.abs(f2T1.z),
  );
  const epsX: number = filter * dx * dx * dx + minSeparation;
  const epsY: number = filter * dy * dy * dy + minSeparation;
  const epsZ: number = filter * dz * dz * dz + minSeparation;

  const p000x: number = vT0.x - f0T0.x;
  const p000y: number = vT0.y - f0T0.y;
  const p000z: number = vT0.z - f0T0.z;
  const p001x: number = vT0.x - f2T0.x;
  const p001y: number = vT0.y - f2T0.y;
  const p001z: number = vT0.z - f2T0.z;
  const p011x: number = vT0.x - (f1T0.x + f2T0.x - f0T0.x);
  const p011y: number = vT0.y - (f1T0.y + f2T0.y - f0T0.y);
  const p011z: number = vT0.z - (f1T0.z + f2T0.z - f0T0.z);
  const p010x: number = vT0.x - f1T0.x;
  const p010y: number = vT0.y - f1T0.y;
  const p010z: number = vT0.z - f1T0.z;

  const p100x: number = vT1.x - f0T1.x;
  const p100y: number = vT1.y - f0T1.y;
  const p100z: number = vT1.z - f0T1.z;
  const p101x: number = vT1.x - f2T1.x;
  const p101y: number = vT1.y - f2T1.y;
  const p101z: number = vT1.z - f2T1.z;
  const p111x: number = vT1.x - (f1T1.x + f2T1.x - f0T1.x);
  const p111y: number = vT1.y - (f1T1.y + f2T1.y - f0T1.y);
  const p111z: number = vT1.z - (f1T1.z + f2T1.z - f0T1.z);
  const p110x: number = vT1.x - f1T1.x;
  const p110y: number = vT1.y - f1T1.y;
  const p110z: number = vT1.z - f1T1.z;

  const dl: number =
    3 *
    maxLinf4(
      p000x,
      p000y,
      p000z,
      p001x,
      p001y,
      p001z,
      p011x,
      p011y,
      p011z,
      p010x,
      p010y,
      p010z,
      p100x,
      p100y,
      p100z,
      p101x,
      p101y,
      p101z,
      p111x,
      p111y,
      p111z,
      p110x,
      p110y,
      p110z,
    );
  const edge0: number =
    3 *
    maxLinf4(
      p000x,
      p000y,
      p000z,
      p100x,
      p100y,
      p100z,
      p101x,
      p101y,
      p101z,
      p001x,
      p001y,
      p001z,
      p010x,
      p010y,
      p010z,
      p110x,
      p110y,
      p110z,
      p111x,
      p111y,
      p111z,
      p011x,
      p011y,
      p011z,
    );
  const edge1: number =
    3 *
    maxLinf4(
      p000x,
      p000y,
      p000z,
      p100x,
      p100y,
      p100z,
      p110x,
      p110y,
      p110z,
      p010x,
      p010y,
      p010z,
      p001x,
      p001y,
      p001z,
      p101x,
      p101y,
      p101z,
      p111x,
      p111y,
      p111z,
      p011x,
      p011y,
      p011z,
    );
  const tolT: number = dl === 0 ? Infinity : tolerance / dl;
  const tolU: number = edge0 === 0 ? Infinity : tolerance / edge0;
  const tolV: number = edge1 === 0 ? Infinity : tolerance / edge1;

  // Flat stack storing 6 dyadic floats per domain box: [t0, t1, u0, u1, v0, v1].
  const stack: number[] = [0, 1, 0, 1, 0, 1];
  const flags: Int32Array = new Int32Array(1);
  let iterations: number = 0;

  while (stack.length > 0) {
    const vHi: number = stack.pop()!;
    const vLo: number = stack.pop()!;
    const uHi: number = stack.pop()!;
    const uLo: number = stack.pop()!;
    const tHi: number = stack.pop()!;
    const tLo: number = stack.pop()!;

    flags[0] = 1;
    if (
      !evalVfDim(
        vT0.x,
        f0T0.x,
        f1T0.x,
        f2T0.x,
        vT1.x,
        f0T1.x,
        f1T1.x,
        f2T1.x,
        tLo,
        tHi,
        uLo,
        uHi,
        vLo,
        vHi,
        epsX,
        flags,
      ) ||
      !evalVfDim(
        vT0.y,
        f0T0.y,
        f1T0.y,
        f2T0.y,
        vT1.y,
        f0T1.y,
        f1T1.y,
        f2T1.y,
        tLo,
        tHi,
        uLo,
        uHi,
        vLo,
        vHi,
        epsY,
        flags,
      ) ||
      !evalVfDim(
        vT0.z,
        f0T0.z,
        f1T0.z,
        f2T0.z,
        vT1.z,
        f0T1.z,
        f1T1.z,
        f2T1.z,
        tLo,
        tHi,
        uLo,
        uHi,
        vLo,
        vHi,
        epsZ,
        flags,
      )
    )
      continue;

    const wt: number = tHi - tLo;
    const wu: number = uHi - uLo;
    const wv: number = vHi - vLo;
    if (flags[0] === 1 || (wt <= tolT && wu <= tolU && wv <= tolV)) return true;

    ++iterations;
    if (iterations >= maxIterations) return true;

    const rt: number = wt > tolT ? wt / tolT : -Infinity;
    const ru: number = wu > tolU ? wu / tolU : -Infinity;
    const rv: number = wv > tolV ? wv / tolV : -Infinity;
    const splitDim: number = rt >= ru && rt >= rv ? 0 : ru >= rv ? 1 : 2;

    if (splitDim === 0) {
      const mid: number = 0.5 * (tLo + tHi);
      if (mid <= tLo || mid >= tHi) return true;
      stack.push(mid, tHi, uLo, uHi, vLo, vHi);
      stack.push(tLo, mid, uLo, uHi, vLo, vHi);
    } else if (splitDim === 1) {
      const mid: number = 0.5 * (uLo + uHi);
      if (mid <= uLo || mid >= uHi) return true;
      if (mid + vLo <= 1) stack.push(tLo, tHi, mid, uHi, vLo, vHi);
      if (uLo + vLo <= 1) stack.push(tLo, tHi, uLo, mid, vLo, vHi);
    } else {
      const mid: number = 0.5 * (vLo + vHi);
      if (mid <= vLo || mid >= vHi) return true;
      if (uLo + mid <= 1) stack.push(tLo, tHi, uLo, uHi, mid, vHi);
      if (uLo + vLo <= 1) stack.push(tLo, tHi, uLo, uHi, vLo, mid);
    }
  }

  return false;
}
const VF_FILTER_ZERO_MS: number = 6.661338147750939e-15;

const VF_FILTER_POS_MS: number = 7.549516567451064e-15;

function maxLinf4(
  p1x: number,
  p1y: number,
  p1z: number,
  p2x: number,
  p2y: number,
  p2z: number,
  p3x: number,
  p3y: number,
  p3z: number,
  p4x: number,
  p4y: number,
  p4z: number,
  q1x: number,
  q1y: number,
  q1z: number,
  q2x: number,
  q2y: number,
  q2z: number,
  q3x: number,
  q3y: number,
  q3z: number,
  q4x: number,
  q4y: number,
  q4z: number,
): number {
  return Math.max(
    Math.abs(q1x - p1x),
    Math.abs(q1y - p1y),
    Math.abs(q1z - p1z),
    Math.abs(q2x - p2x),
    Math.abs(q2y - p2y),
    Math.abs(q2z - p2z),
    Math.abs(q3x - p3x),
    Math.abs(q3y - p3y),
    Math.abs(q3z - p3z),
    Math.abs(q4x - p4x),
    Math.abs(q4y - p4y),
    Math.abs(q4z - p4z),
  );
}

function evalVfDim(
  v0: number,
  f00: number,
  f10: number,
  f20: number,
  v1: number,
  f01: number,
  f11: number,
  f21: number,
  t0: number,
  t1: number,
  u0: number,
  u1: number,
  vLo: number,
  vHi: number,
  epsAndMs: number,
  outFlags: Int32Array,
): boolean {
  let minv: number = Infinity;
  let maxv: number = -Infinity;
  const dv: number = v1 - v0;
  const df0: number = f01 - f00;
  const df1: number = f11 - f10;
  const df2: number = f21 - f20;
  for (let ti: number = 0; ti < 2; ++ti) {
    const t: number = ti === 0 ? t0 : t1;
    const vt: number = dv * t + v0;
    const a: number = df0 * t + f00;
    const b: number = df1 * t + f10;
    const c: number = df2 * t + f20;
    const ab: number = b - a;
    const ac: number = c - a;
    for (let ui: number = 0; ui < 2; ++ui) {
      const u: number = ui === 0 ? u0 : u1;
      const base: number = ab * u + a;
      const r0: number = vt - (ac * vLo + base);
      const r1: number = vt - (ac * vHi + base);
      if (r0 < minv) minv = r0;
      if (r0 > maxv) maxv = r0;
      if (r1 < minv) minv = r1;
      if (r1 > maxv) maxv = r1;
    }
  }
  if (minv > epsAndMs || maxv < -epsAndMs) return false;
  if (minv < -epsAndMs || maxv > epsAndMs) outFlags[0] = 0;
  return true;
}
