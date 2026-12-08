import type * as THREE from "three";

const EE_FILTER_ZERO_MS: number = 6.217248937900877e-15;
const EE_FILTER_POS_MS: number = 7.105427357601002e-15;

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

function evalEeDim(
  a00: number,
  a10: number,
  b00: number,
  b10: number,
  a01: number,
  a11: number,
  b01: number,
  b11: number,
  t0: number,
  t1: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  epsAndMs: number,
  outFlags: Int32Array,
): boolean {
  let minv: number = Infinity;
  let maxv: number = -Infinity;
  const da0: number = a01 - a00;
  const da1: number = a11 - a10;
  const db0: number = b01 - b00;
  const db1: number = b11 - b10;
  for (let ti: number = 0; ti < 2; ++ti) {
    const t: number = ti === 0 ? t0 : t1;
    const ea0: number = da0 * t + a00;
    const ea1: number = da1 * t + a10;
    const eb0: number = db0 * t + b00;
    const eb1: number = db1 * t + b10;
    const dea: number = ea1 - ea0;
    const deb: number = eb1 - eb0;
    const vb0: number = deb * v0 + eb0;
    const vb1: number = deb * v1 + eb0;
    for (let ui: number = 0; ui < 2; ++ui) {
      const va: number = dea * (ui === 0 ? u0 : u1) + ea0;
      const r0: number = va - vb0;
      const r1: number = va - vb1;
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

/**
 * Exact conservative continuous collision detection for two moving edges over
 * `t in [0, 1]` with minimum separation `minSeparation`.
 *
 * Direct port of Tight-Inclusion `ticcd::edgeEdgeCCD` (Wang et al., ACM TOG /
 * SIGGRAPH 2021, commit `6f84001a790a`,
 * `src/tight_inclusion/ccd.cpp:109-141,265-288`,
 * `src/tight_inclusion/interval_root_finder.cpp:37-212,695-727`,
 * `src/tight_inclusion/avx.cpp:57-85`, MIT license, Copyright (c) 2020 Bolun
 * Wang, Zachary Ferguson, Teseo Schneider, Xin Jiang, Marco Attene, and Daniele
 * Panozzo).
 *
 * @returns `false` when the two edges are mathematically proven to stay
 *   strictly farther than `minSeparation` apart for all `t in [0, 1]`; `true`
 *   when a collision or separation within `minSeparation + tolerance` cannot be
 *   ruled out (zero false negatives).
 */
export function tightInclusionEdgeEdgeCcd(
  ea0T0: THREE.Vector3,
  ea1T0: THREE.Vector3,
  eb0T0: THREE.Vector3,
  eb1T0: THREE.Vector3,
  ea0T1: THREE.Vector3,
  ea1T1: THREE.Vector3,
  eb0T1: THREE.Vector3,
  eb1T1: THREE.Vector3,
  minSeparation: number,
  tolerance: number = 1e-6,
  maxIterations: number = 256,
): boolean {
  const filter: number =
    minSeparation > 0 ? EE_FILTER_POS_MS : EE_FILTER_ZERO_MS;
  const dx: number = Math.max(
    1,
    Math.abs(ea0T0.x),
    Math.abs(ea1T0.x),
    Math.abs(eb0T0.x),
    Math.abs(eb1T0.x),
    Math.abs(ea0T1.x),
    Math.abs(ea1T1.x),
    Math.abs(eb0T1.x),
    Math.abs(eb1T1.x),
  );
  const dy: number = Math.max(
    1,
    Math.abs(ea0T0.y),
    Math.abs(ea1T0.y),
    Math.abs(eb0T0.y),
    Math.abs(eb1T0.y),
    Math.abs(ea0T1.y),
    Math.abs(ea1T1.y),
    Math.abs(eb0T1.y),
    Math.abs(eb1T1.y),
  );
  const dz: number = Math.max(
    1,
    Math.abs(ea0T0.z),
    Math.abs(ea1T0.z),
    Math.abs(eb0T0.z),
    Math.abs(eb1T0.z),
    Math.abs(ea0T1.z),
    Math.abs(ea1T1.z),
    Math.abs(eb0T1.z),
    Math.abs(eb1T1.z),
  );
  const epsX: number = filter * dx * dx * dx + minSeparation;
  const epsY: number = filter * dy * dy * dy + minSeparation;
  const epsZ: number = filter * dz * dz * dz + minSeparation;

  const p000x: number = ea0T0.x - eb0T0.x;
  const p000y: number = ea0T0.y - eb0T0.y;
  const p000z: number = ea0T0.z - eb0T0.z;
  const p001x: number = ea0T0.x - eb1T0.x;
  const p001y: number = ea0T0.y - eb1T0.y;
  const p001z: number = ea0T0.z - eb1T0.z;
  const p010x: number = ea1T0.x - eb0T0.x;
  const p010y: number = ea1T0.y - eb0T0.y;
  const p010z: number = ea1T0.z - eb0T0.z;
  const p011x: number = ea1T0.x - eb1T0.x;
  const p011y: number = ea1T0.y - eb1T0.y;
  const p011z: number = ea1T0.z - eb1T0.z;

  const p100x: number = ea0T1.x - eb0T1.x;
  const p100y: number = ea0T1.y - eb0T1.y;
  const p100z: number = ea0T1.z - eb0T1.z;
  const p101x: number = ea0T1.x - eb1T1.x;
  const p101y: number = ea0T1.y - eb1T1.y;
  const p101z: number = ea0T1.z - eb1T1.z;
  const p110x: number = ea1T1.x - eb0T1.x;
  const p110y: number = ea1T1.y - eb0T1.y;
  const p110z: number = ea1T1.z - eb0T1.z;
  const p111x: number = ea1T1.x - eb1T1.x;
  const p111y: number = ea1T1.y - eb1T1.y;
  const p111z: number = ea1T1.z - eb1T1.z;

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
      !evalEeDim(
        ea0T0.x,
        ea1T0.x,
        eb0T0.x,
        eb1T0.x,
        ea0T1.x,
        ea1T1.x,
        eb0T1.x,
        eb1T1.x,
        tLo,
        tHi,
        uLo,
        uHi,
        vLo,
        vHi,
        epsX,
        flags,
      ) ||
      !evalEeDim(
        ea0T0.y,
        ea1T0.y,
        eb0T0.y,
        eb1T0.y,
        ea0T1.y,
        ea1T1.y,
        eb0T1.y,
        eb1T1.y,
        tLo,
        tHi,
        uLo,
        uHi,
        vLo,
        vHi,
        epsY,
        flags,
      ) ||
      !evalEeDim(
        ea0T0.z,
        ea1T0.z,
        eb0T0.z,
        eb1T0.z,
        ea0T1.z,
        ea1T1.z,
        eb0T1.z,
        eb1T1.z,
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
      stack.push(tLo, tHi, mid, uHi, vLo, vHi);
      stack.push(tLo, tHi, uLo, mid, vLo, vHi);
    } else {
      const mid: number = 0.5 * (vLo + vHi);
      if (mid <= vLo || mid >= vHi) return true;
      stack.push(tLo, tHi, uLo, uHi, mid, vHi);
      stack.push(tLo, tHi, uLo, uHi, vLo, mid);
    }
  }

  return false;
}
