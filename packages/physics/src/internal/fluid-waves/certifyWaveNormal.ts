import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { lowerProduct } from "./lowerProduct";

/**
 * Certify that every normal vector `C = (Jzx·hz - Jzz·hx, Jxx·Jzz - Jxz·Jzx, Jxz·hx - Jxx·hz)`
 * enclosed by the six derivative intervals stays strictly upward (`C_y > 0`) and lies within
 * `0.5°` of the actual delivered normal vector `(px, py, pz)` (after any Float32 conversion).
 *
 * Scales both the height gradient and the Jacobian determinant by the same exact power of two
 * `invScale` to prevent overflow on steep finite-slope waves (e.g. `amplitude = 5e306, k = 32`),
 * and proves `||C - λp||_hi <= sin(0.5°)_lo · λ · ||p||_lo` with `λ > 0`.
 */
export function certifyWaveNormal(
  xxLo: number, xxHi: number,
  xzLo: number, xzHi: number,
  zxLo: number, zxHi: number,
  zzLo: number, zzHi: number,
  shxLo: number, shxHi: number,
  shzLo: number, shzHi: number,
  invScale: number,
  px: number,
  py: number,
  pz: number,
): boolean {
  if (!(py > 0) || !Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz))
    return false;

  // Enclose scaled C_x = zx * shz - zz * shx
  const cxLo: number = lowerSum(
    mulIntervalLo(zxLo, zxHi, shzLo, shzHi),
    -mulIntervalHi(zzLo, zzHi, shxLo, shxHi),
  );
  const cxHi: number = upperSum(
    mulIntervalHi(zxLo, zxHi, shzLo, shzHi),
    -mulIntervalLo(zzLo, zzHi, shxLo, shxHi),
  );

  // Enclose scaled C_y = (xx * zz - xz * zx) * invScale
  const detLo: number = lowerSum(
    mulIntervalLo(xxLo, xxHi, zzLo, zzHi),
    -mulIntervalHi(xzLo, xzHi, zxLo, zxHi),
  );
  const detHi: number = upperSum(
    mulIntervalHi(xxLo, xxHi, zzLo, zzHi),
    -mulIntervalLo(xzLo, xzHi, zxLo, zxHi),
  );
  const cyLo: number = scaleLo(detLo, invScale);
  const cyHi: number = scaleHi(detHi, invScale);
  if (!(cyLo > 0) || !Number.isFinite(cyHi)) return false;

  // Enclose scaled C_z = xz * shx - xx * shz
  const czLo: number = lowerSum(
    mulIntervalLo(xzLo, xzHi, shxLo, shxHi),
    -mulIntervalHi(xxLo, xxHi, shzLo, shzHi),
  );
  const czHi: number = upperSum(
    mulIntervalHi(xzLo, xzHi, shxLo, shxHi),
    -mulIntervalLo(xxLo, xxHi, shzLo, shzHi),
  );
  if (
    !Number.isFinite(cxLo) || !Number.isFinite(cxHi) ||
    !Number.isFinite(czLo) || !Number.isFinite(czHi)
  )
    return false;

  const midX: number = cxLo / 2 + cxHi / 2;
  const midY: number = cyLo / 2 + cyHi / 2;
  const midZ: number = czLo / 2 + czHi / 2;
  const lambda: number = AutoMovieGeometryMath.hypot(midX, midY, midZ);
  if (!(lambda > 0) || lambda === Infinity) return false;

  const pNormRaw: number = AutoMovieGeometryMath.hypot(px, py, pz);
  const pNormLo: number = lowerSum(
    pNormRaw,
    -(4 * (Number.EPSILON * pNormRaw + Number.MIN_VALUE)),
  );
  if (!(pNormLo > 0)) return false;

  const dxLo: number = lowerSum(cxLo, -signedProdHi(lambda, px));
  const dxHi: number = upperSum(cxHi, -signedProdLo(lambda, px));
  const dyLo: number = lowerSum(cyLo, -signedProdHi(lambda, py));
  const dyHi: number = upperSum(cyHi, -signedProdLo(lambda, py));
  const dzLo: number = lowerSum(czLo, -signedProdHi(lambda, pz));
  const dzHi: number = upperSum(czHi, -signedProdLo(lambda, pz));

  const diffHi: number = upperHypot3(
    Math.max(Math.abs(dxLo), Math.abs(dxHi)),
    Math.max(Math.abs(dyLo), Math.abs(dyHi)),
    Math.max(Math.abs(dzLo), Math.abs(dzHi)),
  );
  const coneRadiusLo: number = lowerProduct(
    SIN_HALF_DEG_LO,
    lowerProduct(lambda, pNormLo),
  );
  return diffHi <= coneRadiusLo;
}

/** Downward-rounded `sin(0.5°)` (`sin(π / 360) = 0.00872653549837393496...`). */
const SIN_HALF_DEG_LO: number = 0.008726535498373933;

function scaleLo(v: number, s: number): number {
  if (v === 0) return 0;
  return v > 0 ? lowerProduct(v, s) : -upperProduct(-v, s);
}

function scaleHi(v: number, s: number): number {
  if (v === 0) return 0;
  return v > 0 ? upperProduct(v, s) : -lowerProduct(-v, s);
}

function signedProdLo(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return (a > 0) === (b > 0)
    ? lowerProduct(Math.abs(a), Math.abs(b))
    : -upperProduct(Math.abs(a), Math.abs(b));
}

function signedProdHi(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return (a > 0) === (b > 0)
    ? upperProduct(Math.abs(a), Math.abs(b))
    : -lowerProduct(Math.abs(a), Math.abs(b));
}

function mulIntervalLo(aLo: number, aHi: number, bLo: number, bHi: number): number {
  return Math.min(
    signedProdLo(aLo, bLo),
    signedProdLo(aLo, bHi),
    signedProdLo(aHi, bLo),
    signedProdLo(aHi, bHi),
  );
}

function mulIntervalHi(aLo: number, aHi: number, bLo: number, bHi: number): number {
  return Math.max(
    signedProdHi(aLo, bLo),
    signedProdHi(aLo, bHi),
    signedProdHi(aHi, bLo),
    signedProdHi(aHi, bHi),
  );
}
