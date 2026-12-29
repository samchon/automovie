import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFluidWave } from "./IFluidWave";
import type { IFluidWavesPlanPoint } from "./IFluidWavesPlanPoint";
import { certifyWaveNormal } from "./certifyWaveNormal";
import { checkedWavePhase } from "./checkedWavePhase";
import { encloseTrigError } from "./encloseTrigError";
import { exactDyadicSum } from "./exactDyadicSum";
import { lowerDiv } from "./lowerDiv";
import { lowerProduct } from "./lowerProduct";
import { upperHypot2 } from "./upperHypot2";

const { writeSineCosine } = AutoMovieGeometryBinary64Operations;

/**
 * Bind admitted waves into the Eulerian, Lagrangian and ground readers.
 *
 * The inverse finds a rest coordinate within `PLACE_RATIO * seaScale`, phase
 * within `PHASE` radians, and height within `SURFACE_RATIO * seaScale`, scaled
 * by the certified packed contraction margin `least <= 1 - Σ ||h_i|| ||k_i||`.
 * Every requested surface normal (flat, inverse, or Lagrangian with a normal buffer)
 * is certified within `0.5°` around the actual delivered vector using a scaled
 * local output cone, falling back to exact dyadic derivative replay only when the
 * O(1) cone check is inconclusive. Height-only, particle, and position-only reads
 * perform zero normal certification work.
 */
export function prepareWaveSum(
  level: number,
  crest: number,
  steepness: number,
  maximumWavenumber: number,
  waves: readonly IFluidWave[],
  suppliedReach?: number,
  minimumMargin?: number,
): AutoMoviePhysicsFluidWaves.IPrepared {
  const count: number = waves.length;
  const ampArr = new Float64Array(count);
  const kxArr = new Float64Array(count);
  const kzArr = new Float64Array(count);
  const phaseArr = new Float64Array(count);
  const freqArr = new Float64Array(count);
  const shiftXArr = new Float64Array(count);
  const shiftZArr = new Float64Array(count);
  const slopeXArr = new Float64Array(count);
  const slopeZArr = new Float64Array(count);
  const riseRateArr = new Float64Array(count);
  const travelXArr = new Float64Array(count);
  const travelZArr = new Float64Array(count);
  // Actual packed horizontal Jacobian coefficients `h_i k_i^T` (both off-diagonals).
  const jxxArr = new Float64Array(count);
  const jxzArr = new Float64Array(count);
  const jzxArr = new Float64Array(count);
  const jzzArr = new Float64Array(count);
  const displacedList: number[] = [];
  let reach: number = suppliedReach ?? 0;
  let reachHi: number = 0;
  let displacedKMaxHi: number = 0;
  let kMaxHi: number = maximumWavenumber;
  let omegaMax: number = 0;
  let allOmegaMax: number = 0;
  let phaseMax: number = 0;
  let allPhaseMax: number = 0;
  let allDisplacedZeroPhase: boolean = true;
  let rawSlopeMax: number = 1;
  // Precompute outward derivative-coefficient sums for the O(1) normal cone check.
  let jxxSumHi: number = 0;
  let jxzSumHi: number = 0;
  let jzxSumHi: number = 0;
  let jzzSumHi: number = 0;
  let jk2Hi: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const wave: IFluidWave = waves[i]!;
    // Read each wave property strictly once to preserve single-read setup contracts.
    const amp: number = wave.amplitude;
    const kx: number = wave.kx;
    const kz: number = wave.kz;
    const phase: number = wave.phase;
    const freq: number = wave.frequency;
    const dx: number = wave.shiftX;
    const dz: number = wave.shiftZ;
    const sx: number = wave.slopeX;
    const sz: number = wave.slopeZ;
    ampArr[i] = amp;
    kxArr[i] = kx;
    kzArr[i] = kz;
    phaseArr[i] = phase;
    freqArr[i] = freq;
    shiftXArr[i] = dx;
    shiftZArr[i] = dz;
    slopeXArr[i] = sx;
    slopeZArr[i] = sz;
    riseRateArr[i] = wave.riseRate;
    travelXArr[i] = wave.travelX;
    travelZArr[i] = wave.travelZ;
    const kNormHi: number = upperHypot2(kx, kz);
    if (kNormHi > kMaxHi) kMaxHi = kNormHi;
    const absOmega: number = Math.abs(freq);
    if (absOmega > allOmegaMax) allOmegaMax = absOmega;
    const absPhase: number = Math.abs(phase);
    if (absPhase > allPhaseMax) allPhaseMax = absPhase;
    const absSX: number = Math.abs(sx);
    const absSZ: number = Math.abs(sz);
    if (absSX > rawSlopeMax) rawSlopeMax = absSX;
    if (absSZ > rawSlopeMax) rawSlopeMax = absSZ;
    if (dx !== 0 || dz !== 0) {
      displacedList.push(i);
      jxxArr[i] = dx * kx;
      jxzArr[i] = dx * kz;
      jzxArr[i] = dz * kx;
      jzzArr[i] = dz * kz;
      const shiftNormHi: number = upperHypot2(dx, dz);
      reachHi = upperSum(reachHi, shiftNormHi);
      if (kNormHi > displacedKMaxHi) displacedKMaxHi = kNormHi;
      if (absOmega > omegaMax) omegaMax = absOmega;
      if (absPhase > phaseMax) phaseMax = absPhase;
      if (phase !== 0) allDisplacedZeroPhase = false;
      jxxSumHi = upperSum(jxxSumHi, upperProduct(Math.abs(dx), Math.abs(kx)));
      jxzSumHi = upperSum(jxzSumHi, upperProduct(Math.abs(dx), Math.abs(kz)));
      jzxSumHi = upperSum(jzxSumHi, upperProduct(Math.abs(dz), Math.abs(kx)));
      jzzSumHi = upperSum(jzzSumHi, upperProduct(Math.abs(dz), Math.abs(kz)));
      jk2Hi = upperSum(jk2Hi, upperProduct(upperProduct(shiftNormHi, kNormHi), kNormHi));
    }
    if (suppliedReach === undefined) reach += AutoMovieGeometryMath.hypot(dx, dz);
  }

  // Exact power-of-two gradient scaling factor `2^-e` (capped at 2^-1020 so `invScale`
  // remains normal even for amplitude 5e306, k = 32 -> slope 1.6e308).
  const gradExp: number = Math.min(
    1020,
    Math.max(0, Math.floor(Math.log2(rawSlopeMax)) + Math.ceil(Math.log2(Math.max(1, count)))),
  );
  const gradInvScale: number = AutoMovieGeometryMath.pow(2, -gradExp);
  const scaledAmpArr = new Float64Array(count);
  let scaledSlopeHi: number = 0;
  let scaledHxSumHi: number = 0;
  let scaledHzSumHi: number = 0;
  let scaledHxMismatchHi: number = 0;
  let scaledHzMismatchHi: number = 0;
  let scaledGKHi: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const sAmp: number = ampArr[i]! * gradInvScale;
    scaledAmpArr[i] = sAmp;
    const sSX: number = slopeXArr[i]! * gradInvScale;
    const sSZ: number = slopeZArr[i]! * gradInvScale;
    const kNormHi: number = upperHypot2(kxArr[i]!, kzArr[i]!);
    scaledSlopeHi = upperSum(scaledSlopeHi, upperHypot2(sSX, sSZ));
    const akxHi: number = upperProduct(Math.abs(sAmp), Math.abs(kxArr[i]!));
    const akzHi: number = upperProduct(Math.abs(sAmp), Math.abs(kzArr[i]!));
    scaledHxSumHi = upperSum(scaledHxSumHi, Math.max(Math.abs(sSX), akxHi));
    scaledHzSumHi = upperSum(scaledHzSumHi, Math.max(Math.abs(sSZ), akzHi));
    // Enclose difference between stored `slope = (a * k) * d` and exact `a * (k * d)`.
    const exactAkx: number = sAmp * kxArr[i]!;
    const exactAkz: number = sAmp * kzArr[i]!;
    if (sAmp !== 0) {
      scaledHxMismatchHi = upperSum(
        scaledHxMismatchHi,
        upperSum(Math.abs(sSX - exactAkx), upperProduct(4 * UNIT_ROUND_HI, akxHi)),
      );
      scaledHzMismatchHi = upperSum(
        scaledHzMismatchHi,
        upperSum(Math.abs(sSZ - exactAkz), upperProduct(4 * UNIT_ROUND_HI, akzHi)),
      );
    }
    scaledGKHi = upperSum(
      scaledGKHi,
      upperProduct(Math.max(upperHypot2(sSX, sSZ), upperProduct(Math.abs(sAmp), kNormHi)), kNormHi),
    );
  }

  const displacedArr = Int32Array.from(displacedList);
  const displacedCount: number = displacedArr.length;
  // Tessendorf, eqs. 29–30. Scale position and height tolerances with `seaScale`.
  // Replace the overflowing global normal target with the local scaled output cone check.
  const least: number = minimumMargin ?? Math.max(0, lowerSum(1, -steepness));
  const seaScale: number = crest > 0
    ? crest
    : kMaxHi > 0
      ? lowerDiv(1, kMaxHi)
      : 1;
  const tolerance: number = lowerProduct(
    least,
    Math.min(lowerProduct(PLACE_RATIO, seaScale), lowerDiv(PHASE, kMaxHi)),
  );
  const scaledSea: number = seaScale * gradInvScale;
  const heightTarget: number = scaledSlopeHi > 0
    ? lowerDiv(
        lowerProduct(least, lowerProduct(SURFACE_RATIO, scaledSea)),
        scaledSlopeHi,
      )
    : Infinity;
  const target: number = Math.min(tolerance, heightTarget);
  const gammaDispHi: number = gammaOf(displacedCount + 2);
  const gammaAllHi: number = gammaOf(count + 2);
  const sumUnderflowDispHi: number = upperProduct(16 * (displacedCount + 2), Number.MIN_VALUE);
  const sumUnderflowAllHi: number = upperProduct(16 * (count + 2), Number.MIN_VALUE);
  // Synchronous scratch buffers (reused across calls; never retained in results).
  const sineAt = new Float64Array(count);
  const cosineAt = new Float64Array(count);
  const anglesAt = new Float64Array(count);
  const evalAnglesAt = new Float64Array(count);
  const timePhasesAt = new Float64Array(count);
  const trig = new Float64Array(2);
  const trigErr = new Float64Array(2);
  const dyadicOut = new Float64Array(2);

  const fillPhasesAt = (t: number, out: Float64Array): Float64Array => {
    for (let i: number = 0; i < count; ++i)
      out[i] = checkedWavePhase(phaseArr[i]! - freqArr[i]! * t);
    return out;
  };
  const phasesAt = (t: number): Float64Array =>
    fillPhasesAt(t, new Float64Array(count));
  const phasesOver = (
    x: number,
    z: number,
    phases: Float64Array,
  ): Float64Array => {
    for (let i: number = 0; i < count; ++i)
      anglesAt[i] = checkedWavePhase(kxArr[i]! * x + kzArr[i]! * z + phases[i]!);
    return anglesAt;
  };

  interface IPackedHorizontal {
    readonly x: number;
    readonly z: number;
    readonly xx: number;
    readonly xz: number;
    readonly zx: number;
    readonly zz: number;
  }

  function horizontal(
    offset: IFluidWavesPlanPoint,
    phases: Float64Array,
  ): IPackedHorizontal {
    let x: number = 0;
    let z: number = 0;
    let xx: number = 1;
    let xz: number = 0;
    let zx: number = 0;
    let zz: number = 1;
    const ox: number = offset.x;
    const oz: number = offset.z;
    for (let d: number = 0; d < displacedCount; ++d) {
      const i: number = displacedArr[d]!;
      const angle: number = phases[i]! + kxArr[i]! * ox + kzArr[i]! * oz;
      evalAnglesAt[i] = angle;
      writeSineCosine(angle, trig, 0);
      const sine: number = trig[0]!;
      const cosine: number = trig[1]!;
      sineAt[i] = sine;
      cosineAt[i] = cosine;
      x += shiftXArr[i]! * sine;
      z += shiftZArr[i]! * sine;
      xx -= jxxArr[i]! * cosine;
      xz -= jxzArr[i]! * cosine;
      zx -= jzxArr[i]! * cosine;
      zz -= jzzArr[i]! * cosine;
    }
    return { x: ox - x, z: oz - z, xx, xz, zx, zz };
  }

  let invXX: number = 1;
  let invXZ: number = 0;
  let invZX: number = 0;
  let invZZ: number = 1;
  let lastResidualBound: number = 0;
  let lastDispTrigSinErr: number = 0;
  let lastDispTrigCosErr: number = 0;
  let lastExactZeroOrigin: boolean = false;

  function certifyCandidate(
    offset: IFluidWavesPlanPoint,
    state: IPackedHorizontal,
    queryX: number,
    queryZ: number,
    queryTime: number,
    needCosine: boolean,
  ): "accept" | "retry" | "unresolved" {
    if (
      allDisplacedZeroPhase &&
      queryX === 0 &&
      queryZ === 0 &&
      queryTime === 0 &&
      offset.x === 0 &&
      offset.z === 0
    ) {
      lastResidualBound = 0;
      lastDispTrigSinErr = 0;
      lastDispTrigCosErr = 0;
      lastExactZeroOrigin = true;
      return "accept";
    }
    lastExactZeroOrigin = false;
    const normX: number = upperHypot2(queryX, queryZ);
    const normO: number = upperHypot2(offset.x, offset.z);
    const phaseMag: number = upperSum(
      upperSum(phaseMax, upperProduct(omegaMax, Math.abs(queryTime))),
      upperProduct(displacedKMaxHi, upperSum(normX, normO)),
    );
    const phaseErr: number = upperSum(
      upperProduct(GAMMA_10_HI, phaseMag),
      PHASE_UNDERFLOW_HI,
    );
    const baseSumErr: number = upperSum(
      upperProduct(gammaDispHi, upperSum(normO, reachHi)),
      sumUnderflowDispHi,
    );
    const floorErr: number = upperSum(baseSumErr, upperProduct(reachHi, phaseErr));
    if (!(floorErr <= target)) return "unresolved";
    const resHi: number = upperHypot2(state.x, state.z);
    if (!(upperSum(resHi, floorErr) <= target)) return "retry";
    let maxSinErr: number = 0;
    let maxCosErr: number = 0;
    for (let d: number = 0; d < displacedCount; ++d) {
      const i: number = displacedArr[d]!;
      if (
        !encloseTrigError(
          evalAnglesAt[i]!,
          sineAt[i]!,
          needCosine ? cosineAt[i]! : null,
          trigErr,
        )
      )
        return "unresolved";
      if (trigErr[0]! > maxSinErr) maxSinErr = trigErr[0]!;
      if (needCosine && trigErr[1]! > maxCosErr) maxCosErr = trigErr[1]!;
    }
    const trigSumErr: number = upperSum(
      upperProduct(
        gammaDispHi,
        upperSum(normO, upperProduct(reachHi, upperSum(1, maxSinErr))),
      ),
      sumUnderflowDispHi,
    );
    const irreducibleErr: number = upperSum(
      trigSumErr,
      upperProduct(reachHi, upperSum(phaseErr, maxSinErr)),
    );
    if (!(irreducibleErr <= target)) return "unresolved";
    const totalResBound: number = upperSum(resHi, irreducibleErr);
    if (totalResBound <= target) {
      lastResidualBound = totalResBound;
      lastDispTrigSinErr = maxSinErr;
      lastDispTrigCosErr = maxCosErr;
      return "accept";
    }
    return "retry";
  }

  function invert(
    phases: Float64Array,
    queryX: number,
    queryZ: number,
    queryTime: number,
    needCosine: boolean,
  ): IFluidWavesPlanPoint {
    let offset: IFluidWavesPlanPoint = { x: 0, z: 0 };
    if (displacedCount === 0) {
      invXX = 1;
      invXZ = 0;
      invZX = 0;
      invZZ = 1;
      lastResidualBound = 0;
      lastDispTrigSinErr = 0;
      lastDispTrigCosErr = 0;
      lastExactZeroOrigin = false;
      return offset;
    }
    if (!(least > 0) || !(target > 0))
      throw new RangeError(
        "The fluid surface inverse could not resolve the rest coordinates and the wave phase.",
      );
    let state: IPackedHorizontal = horizontal(offset, phases);
    let residual: number = AutoMovieGeometryMath.hypot(state.x, state.z);
    search: for (let iter: number = 0; iter < MAX_NEWTON && residual < Infinity; ++iter) {
      if (residual <= target) {
        const verdict = certifyCandidate(
          offset,
          state,
          queryX,
          queryZ,
          queryTime,
          needCosine,
        );
        if (verdict === "accept") {
          invXX = state.xx;
          invXZ = state.xz;
          invZX = state.zx;
          invZZ = state.zz;
          return offset;
        }
        if (verdict === "unresolved") break;
      }
      const determinant: number = state.xx * state.zz - state.xz * state.zx;
      if (determinant > 0) {
        const stepX: number =
          (state.zz * state.x - state.xz * state.z) / determinant;
        const stepZ: number =
          (state.xx * state.z - state.zx * state.x) / determinant;
        if (Math.abs(stepX) < Infinity && Math.abs(stepZ) < Infinity) {
          for (
            let backtrack: number = 0, scale: number = 1;
            backtrack < MAX_BACKTRACK && scale > 0;
            ++backtrack, scale *= 0.5
          ) {
            const next: IFluidWavesPlanPoint = {
              x: offset.x - scale * stepX,
              z: offset.z - scale * stepZ,
            };
            if (next.x === offset.x && next.z === offset.z) break;
            const candidate: IPackedHorizontal = horizontal(next, phases);
            const error: number = AutoMovieGeometryMath.hypot(
              candidate.x,
              candidate.z,
            );
            if (error < (1 - scale / 4) * residual || error <= target) {
              offset = next;
              state = candidate;
              residual = error;
              continue search;
            }
          }
        }
      }
      break;
    }
    throw new RangeError(
      "The fluid surface inverse could not resolve the rest coordinates and the wave phase.",
    );
  }

  /**
   * Build and certify a delivered normal vector within `0.5°` (after any Float32
   * conversion). Runs an O(1) scaled cone check first; only if inconclusive replays
   * derivatives with exact dyadic sums and per-wave trig uncertainties.
   */
  function resolveCertifiedNormal(
    xx: number, xz: number, zx: number, zz: number,
    shx: number, shz: number,
    phaseErr: number,
    coordErr: number,
    sinTrigErr: number,
    cosTrigErr: number,
    sines: Float64Array,
    cosines: Float64Array,
    perWaveAngles: Float64Array | null,
    perWaveTrigErr: Float64Array | null,
    targetBuffer: Float64Array | Float32Array | null,
    outNormal: Float64Array,
  ): boolean {
    // Compute candidate delivered unit vector using power-of-two scaled gradient `shx, shz`.
    const writeCandidate = (
      cXX: number, cXZ: number, cZX: number, cZZ: number,
      cSHX: number, cSHZ: number,
    ): boolean => {
      const nx: number = cZX * cSHZ - cZZ * cSHX;
      const ny: number = (cXX * cZZ - cXZ * cZX) * gradInvScale;
      const nz: number = cXZ * cSHX - cXX * cSHZ;
      const norm: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
      if (!(norm > 0) || norm === Infinity) return false;
      const ux: number = nx / norm;
      const uy: number = ny / norm;
      const uz: number = nz / norm;
      const px: number = targetBuffer !== null ? asHeld(targetBuffer, ux) : ux;
      const py: number = targetBuffer !== null ? asHeld(targetBuffer, uy) : uy;
      const pz: number = targetBuffer !== null ? asHeld(targetBuffer, uz) : uz;
      if (!(py > 0)) return false;
      outNormal[0] = px;
      outNormal[1] = py;
      outNormal[2] = pz;
      return true;
    };

    // Fast O(1) cone check using precomputed outward coefficient sums.
    const commonCosErr: number = Math.min(2, upperSum(phaseErr, cosTrigErr));
    const commonSinErr: number = Math.min(2, upperSum(phaseErr, sinTrigErr));
    const invJErr: number = coordErr === 0 ? 0 : upperProduct(jk2Hi, coordErr);
    const invGErr: number = coordErr === 0 ? 0 : upperProduct(scaledGKHi, coordErr);
    const jCoeffRound: number = 4 * UNIT_ROUND_HI;
    const jPad = (sumHi: number, initial: number): number =>
      upperSum(
        upperSum(
          upperSum(
            upperProduct(sumHi, upperSum(commonCosErr, jCoeffRound)),
            invJErr,
          ),
          upperProduct(
            gammaDispHi,
            upperSum(initial, upperProduct(sumHi, upperSum(1, commonCosErr))),
          ),
        ),
        sumUnderflowDispHi,
      );
    const gPad = (sumHi: number, mismatchHi: number): number =>
      upperSum(
        upperSum(
          upperSum(upperProduct(sumHi, commonSinErr), invGErr),
          upperSum(
            mismatchHi,
            upperProduct(
              gammaAllHi,
              upperProduct(sumHi, upperSum(1, commonSinErr)),
            ),
          ),
        ),
        sumUnderflowAllHi,
      );
    const eXX: number = displacedCount === 0 ? 0 : jPad(jxxSumHi, 1);
    const eXZ: number = displacedCount === 0 ? 0 : jPad(jxzSumHi, 0);
    const eZX: number = displacedCount === 0 ? 0 : jPad(jzxSumHi, 0);
    const eZZ: number = displacedCount === 0 ? 0 : jPad(jzzSumHi, 1);
    const eSHX: number = gPad(scaledHxSumHi, scaledHxMismatchHi);
    const eSHZ: number = gPad(scaledHzSumHi, scaledHzMismatchHi);

    if (
      writeCandidate(xx, xz, zx, zz, shx, shz) &&
      certifyWaveNormal(
        lowerSum(xx, -eXX), upperSum(xx, eXX),
        lowerSum(xz, -eXZ), upperSum(xz, eXZ),
        lowerSum(zx, -eZX), upperSum(zx, eZX),
        lowerSum(zz, -eZZ), upperSum(zz, eZZ),
        lowerSum(shx, -eSHX), upperSum(shx, eSHX),
        lowerSum(shz, -eSHZ), upperSum(shz, eSHZ),
        gradInvScale,
        outNormal[0]!,
        outNormal[1]!,
        outNormal[2]!,
      )
    )
      return true;

    // Fallback: exact dyadic sum-of-products on original factors + per-wave trig uncertainties.
    // Exact zero-angle waves contribute zero trig error so tiny cancelled derivatives resolve cleanly.
    let perXXErr: number = invJErr;
    let perXZErr: number = invJErr;
    let perZXErr: number = invJErr;
    let perZZErr: number = invJErr;
    let perSHXErr: number = invGErr;
    let perSHZErr: number = invGErr;
    for (let i: number = 0; i < count; ++i) {
      let wSinErr: number;
      let wCosErr: number;
      if (perWaveTrigErr !== null) {
        wSinErr = perWaveTrigErr[i]!;
        wCosErr = perWaveTrigErr[i]!;
      } else {
        const ang: number = perWaveAngles !== null ? perWaveAngles[i]! : evalAnglesAt[i]!;
        if (ang === 0) {
          wSinErr = Math.abs(sines[i]!);
          wCosErr = Math.abs(cosines[i]! - 1);
        } else {
          if (!encloseTrigError(ang, sines[i]!, cosines[i]!, trigErr))
            return false;
          wSinErr = upperSum(phaseErr, trigErr[0]!);
          wCosErr = upperSum(phaseErr, trigErr[1]!);
        }
      }
      if (wCosErr > 0 && (shiftXArr[i] !== 0 || shiftZArr[i] !== 0)) {
        const capCos: number = Math.min(2, wCosErr);
        perXXErr = upperSum(perXXErr, upperProduct(upperProduct(Math.abs(shiftXArr[i]!), Math.abs(kxArr[i]!)), capCos));
        perXZErr = upperSum(perXZErr, upperProduct(upperProduct(Math.abs(shiftXArr[i]!), Math.abs(kzArr[i]!)), capCos));
        perZXErr = upperSum(perZXErr, upperProduct(upperProduct(Math.abs(shiftZArr[i]!), Math.abs(kxArr[i]!)), capCos));
        perZZErr = upperSum(perZZErr, upperProduct(upperProduct(Math.abs(shiftZArr[i]!), Math.abs(kzArr[i]!)), capCos));
      }
      if (wSinErr > 0) {
        const capSin: number = Math.min(2, wSinErr);
        const sAmp: number = scaledAmpArr[i]!;
        const gxMag: number = sAmp !== 0
          ? upperProduct(Math.abs(sAmp), Math.abs(kxArr[i]!))
          : Math.abs(slopeXArr[i]! * gradInvScale);
        const gzMag: number = sAmp !== 0
          ? upperProduct(Math.abs(sAmp), Math.abs(kzArr[i]!))
          : Math.abs(slopeZArr[i]! * gradInvScale);
        perSHXErr = upperSum(perSHXErr, upperProduct(gxMag, capSin));
        perSHZErr = upperSum(perSHZErr, upperProduct(gzMag, capSin));
      }
    }

    if (!exactDyadicSum(1, count, shiftXArr, kxArr, cosines, -1, dyadicOut)) return false;
    const rXXLo: number = lowerSum(dyadicOut[0]!, -perXXErr);
    const rXXHi: number = upperSum(dyadicOut[1]!, perXXErr);
    const rXXMid: number = dyadicOut[0]! / 2 + dyadicOut[1]! / 2;

    if (!exactDyadicSum(0, count, shiftXArr, kzArr, cosines, -1, dyadicOut)) return false;
    const rXZLo: number = lowerSum(dyadicOut[0]!, -perXZErr);
    const rXZHi: number = upperSum(dyadicOut[1]!, perXZErr);
    const rXZMid: number = dyadicOut[0]! / 2 + dyadicOut[1]! / 2;

    if (!exactDyadicSum(0, count, shiftZArr, kxArr, cosines, -1, dyadicOut)) return false;
    const rZXLo: number = lowerSum(dyadicOut[0]!, -perZXErr);
    const rZXHi: number = upperSum(dyadicOut[1]!, perZXErr);
    const rZXMid: number = dyadicOut[0]! / 2 + dyadicOut[1]! / 2;

    if (!exactDyadicSum(1, count, shiftZArr, kzArr, cosines, -1, dyadicOut)) return false;
    const rZZLo: number = lowerSum(dyadicOut[0]!, -perZZErr);
    const rZZHi: number = upperSum(dyadicOut[1]!, perZZErr);
    const rZZMid: number = dyadicOut[0]! / 2 + dyadicOut[1]! / 2;

    if (!exactDyadicSum(0, count, scaledAmpArr, kxArr, sines, -1, dyadicOut)) return false;
    const rSHXLo: number = lowerSum(dyadicOut[0]!, -perSHXErr);
    const rSHXHi: number = upperSum(dyadicOut[1]!, perSHXErr);
    const rSHXMid: number = dyadicOut[0]! / 2 + dyadicOut[1]! / 2;

    if (!exactDyadicSum(0, count, scaledAmpArr, kzArr, sines, -1, dyadicOut)) return false;
    const rSHZLo: number = lowerSum(dyadicOut[0]!, -perSHZErr);
    const rSHZHi: number = upperSum(dyadicOut[1]!, perSHZErr);
    const rSHZMid: number = dyadicOut[0]! / 2 + dyadicOut[1]! / 2;

    return (
      writeCandidate(rXXMid, rXZMid, rZXMid, rZZMid, rSHXMid, rSHZMid) &&
      certifyWaveNormal(
        rXXLo, rXXHi,
        rXZLo, rXZHi,
        rZXLo, rZXHi,
        rZZLo, rZZHi,
        rSHXLo, rSHXHi,
        rSHZLo, rSHZHi,
        gradInvScale,
        outNormal[0]!,
        outNormal[1]!,
        outNormal[2]!,
      )
    );
  }

  const normalScratch = new Float64Array(3);

  function sampleFlat(
    x: number,
    z: number,
    t: number,
    timePhases: Float64Array,
    withVelocity: boolean,
    withHeight: boolean,
  ): AutoMoviePhysicsFluidWaves.ISample {
    let height: number = level;
    let shx: number = 0;
    let shz: number = 0;
    let vx: number = 0;
    let vy: number = 0;
    let vz: number = 0;
    let maxSinErr: number = 0;
    let allExactZero: boolean = true;
    for (let i: number = 0; i < count; ++i) {
      const angle: number = checkedWavePhase(
        kxArr[i]! * x + kzArr[i]! * z + timePhases[i]!,
      );
      evalAnglesAt[i] = angle;
      writeSineCosine(angle, trig, 0);
      const sine: number = trig[0]!;
      const cosine: number = trig[1]!;
      sineAt[i] = sine;
      cosineAt[i] = cosine;
      if (angle !== 0) {
        allExactZero = false;
        if (!encloseTrigError(angle, sine, null, trigErr))
          throw new RangeError("The upward fluid surface normal is unrepresentable.");
        if (trigErr[0]! > maxSinErr) maxSinErr = trigErr[0]!;
      }
      if (withHeight) height += ampArr[i]! * cosine;
      shx -= (slopeXArr[i]! * gradInvScale) * sine;
      shz -= (slopeZArr[i]! * gradInvScale) * sine;
      if (withVelocity) {
        vx += travelXArr[i]! * cosine;
        vy += riseRateArr[i]! * sine;
        vz += travelZArr[i]! * cosine;
      }
    }
    const normX: number = upperHypot2(x, z);
    const phaseErr: number = allExactZero
      ? 0
      : upperSum(
          upperProduct(
            GAMMA_10_HI,
            upperSum(
              upperSum(allPhaseMax, upperProduct(allOmegaMax, Math.abs(t))),
              upperProduct(kMaxHi, normX),
            ),
          ),
          PHASE_UNDERFLOW_HI,
        );
    if (
      !resolveCertifiedNormal(
        1, 0, 0, 1,
        shx, shz,
        phaseErr,
        0,
        maxSinErr,
        0,
        sineAt,
        cosineAt,
        evalAnglesAt,
        null,
        null,
        normalScratch,
      )
    )
      throw new RangeError("The upward fluid surface normal is unrepresentable.");
    return {
      height,
      normal: { x: normalScratch[0]!, y: normalScratch[1]!, z: normalScratch[2]! },
      velocity: withVelocity ? { x: vx, y: vy, z: vz } : ZERO_VELOCITY,
    };
  }

  function sample(
    x: number,
    z: number,
    t: number,
    timePhases: Float64Array,
    withVelocity: boolean = true,
    withHeight: boolean = true,
  ): AutoMoviePhysicsFluidWaves.ISample {
    if (displacedCount === 0)
      return sampleFlat(x, z, t, timePhases, withVelocity, withHeight);
    const phases: Float64Array = phasesOver(x, z, timePhases);
    const offset: IFluidWavesPlanPoint = invert(phases, x, z, t, true);
    let height: number = level;
    let shx: number = 0;
    let shz: number = 0;
    const xx: number = invXX;
    const xz: number = invXZ;
    const zx: number = invZX;
    const zz: number = invZZ;
    let vx: number = 0;
    let vy: number = 0;
    let vz: number = 0;
    let maxSinErr: number = lastDispTrigSinErr;
    let allFlatZero: boolean = true;
    if (displacedCount === count) {
      for (let i: number = 0; i < count; ++i) {
        const sine: number = sineAt[i]!;
        const cosine: number = cosineAt[i]!;
        if (withHeight) height += ampArr[i]! * cosine;
        shx -= (slopeXArr[i]! * gradInvScale) * sine;
        shz -= (slopeZArr[i]! * gradInvScale) * sine;
        if (withVelocity) {
          vx += travelXArr[i]! * cosine;
          vy += riseRateArr[i]! * sine;
          vz += travelZArr[i]! * cosine;
        }
      }
    } else {
      for (let i: number = 0; i < count; ++i) {
        let sine: number;
        let cosine: number;
        if (shiftXArr[i] === 0 && shiftZArr[i] === 0) {
          const angle: number = checkedWavePhase(
            phases[i]! + kxArr[i]! * offset.x + kzArr[i]! * offset.z,
          );
          evalAnglesAt[i] = angle;
          writeSineCosine(angle, trig, 0);
          sine = trig[0]!;
          cosine = trig[1]!;
          sineAt[i] = sine;
          cosineAt[i] = cosine;
          if (angle !== 0) {
            allFlatZero = false;
            if (!encloseTrigError(angle, sine, null, trigErr))
              throw new RangeError("The upward fluid surface normal is unrepresentable.");
            if (trigErr[0]! > maxSinErr) maxSinErr = trigErr[0]!;
          }
        } else {
          sine = sineAt[i]!;
          cosine = cosineAt[i]!;
        }
        if (withHeight) height += ampArr[i]! * cosine;
        shx -= (slopeXArr[i]! * gradInvScale) * sine;
        shz -= (slopeZArr[i]! * gradInvScale) * sine;
        if (withVelocity) {
          vx += travelXArr[i]! * cosine;
          vy += riseRateArr[i]! * sine;
          vz += travelZArr[i]! * cosine;
        }
      }
    }
    const exactAllZero: boolean = lastExactZeroOrigin && allFlatZero;
    const normX: number = upperHypot2(x, z);
    const normO: number = upperHypot2(offset.x, offset.z);
    const phaseErr: number = exactAllZero
      ? 0
      : upperSum(
          upperProduct(
            GAMMA_10_HI,
            upperSum(
              upperSum(allPhaseMax, upperProduct(allOmegaMax, Math.abs(t))),
              upperProduct(kMaxHi, upperSum(normX, normO)),
            ),
          ),
          PHASE_UNDERFLOW_HI,
        );
    const coordErr: number =
      lastResidualBound === 0 ? 0 : upperDiv(lastResidualBound, least);
    if (
      !resolveCertifiedNormal(
        xx, xz, zx, zz,
        shx, shz,
        phaseErr,
        coordErr,
        maxSinErr,
        lastDispTrigCosErr,
        sineAt,
        cosineAt,
        evalAnglesAt,
        null,
        null,
        normalScratch,
      )
    )
      throw new RangeError("The upward fluid surface normal is unrepresentable.");
    return {
      height,
      normal: { x: normalScratch[0]!, y: normalScratch[1]!, z: normalScratch[2]! },
      velocity: withVelocity ? { x: vx, y: vy, z: vz } : ZERO_VELOCITY,
    };
  }

  return {
    crest,
    reach,
    at: (x, z, t) => sample(x, z, t, fillPhasesAt(t, timePhasesAt)),
    frame: (t) => {
      const phases = phasesAt(t);
      return (x, z) => sample(x, z, t, phases);
    },
    lagrangian: (plan) => {
      const rest: Float64Array = Float64Array.from(plan);
      const places: number = Math.floor(rest.length / 2);
      const restSine = new Float64Array(places * count);
      const restCosine = new Float64Array(places * count);
      for (let place: number = 0; place < places; ++place)
        for (let i: number = 0; i < count; ++i) {
          const angle: number = checkedWavePhase(
            kxArr[i]! * rest[2 * place]! + kzArr[i]! * rest[2 * place + 1]! +
              phaseArr[i]!,
          );
          writeSineCosine(angle, trig, 0);
          restSine[place * count + i] = trig[0]!;
          restCosine[place * count + i] = trig[1]!;
        }
      // Lazily certified per-place rest trig errors (allocated only when normal !== null).
      let restErrCache: Float64Array | null = null;
      let restAngleCache: Float64Array | null = null;
      const ensureRestErr = (): void => {
        if (restErrCache !== null) return;
        restErrCache = new Float64Array(places * count);
        restAngleCache = new Float64Array(places * count);
        for (let place: number = 0; place < places; ++place)
          for (let i: number = 0; i < count; ++i) {
            const idx: number = place * count + i;
            const angle: number = checkedWavePhase(
              kxArr[i]! * rest[2 * place]! + kzArr[i]! * rest[2 * place + 1]! +
                phaseArr[i]!,
            );
            restAngleCache[idx] = angle;
            restErrCache[idx] = encloseTrigError(
              angle,
              restSine[idx]!,
              restCosine[idx]!,
              trigErr,
            )
              ? Math.max(trigErr[0]!, trigErr[1]!)
              : Infinity;
          }
      };

      return (t) => {
        const timeSine = new Float64Array(count);
        const timeCosine = new Float64Array(count);
        for (let i: number = 0; i < count; ++i) {
          const angle: number = checkedWavePhase(freqArr[i]! * t);
          writeSineCosine(angle, trig, 0);
          timeSine[i] = trig[0]!;
          timeCosine[i] = trig[1]!;
        }
        // Lazily certified per-frame time trig errors (allocated only when normal !== null).
        let timeErrCache: Float64Array | null = null;
        let timeAngleCache: Float64Array | null = null;
        let lagSineScratch: Float64Array | null = null;
        let lagCosineScratch: Float64Array | null = null;
        let lagWaveErrScratch: Float64Array | null = null;
        const ensureTimeErr = (): void => {
          if (timeErrCache !== null) return;
          timeErrCache = new Float64Array(count);
          timeAngleCache = new Float64Array(count);
          lagSineScratch = new Float64Array(count);
          lagCosineScratch = new Float64Array(count);
          lagWaveErrScratch = new Float64Array(count);
          for (let i: number = 0; i < count; ++i) {
            const angle: number = checkedWavePhase(freqArr[i]! * t);
            timeAngleCache[i] = angle;
            timeErrCache[i] = encloseTrigError(
              angle,
              timeSine[i]!,
              timeCosine[i]!,
              trigErr,
            )
              ? Math.max(trigErr[0]!, trigErr[1]!)
              : Infinity;
          }
        };

        return {
          sampleInto: (
            place: number,
            position: Float64Array | Float32Array,
            positionOffset: number = 0,
            normal: Float64Array | Float32Array | null = null,
            normalOffset: number = 0,
          ): void => {
            let px: number = rest[2 * place]!;
            let py: number = level;
            let pz: number = rest[2 * place + 1]!;
            const base: number = place * count;
            if (normal === null) {
              for (let i: number = 0; i < count; ++i) {
                const s: number = restSine[base + i]!;
                const c: number = restCosine[base + i]!;
                const sine: number = s * timeCosine[i]! - c * timeSine[i]!;
                px -= shiftXArr[i]! * sine;
                py += ampArr[i]! * (c * timeCosine[i]! + s * timeSine[i]!);
                pz -= shiftZArr[i]! * sine;
              }
              writePosition(position, positionOffset, px, py, pz);
              return;
            }
            ensureRestErr();
            ensureTimeErr();
            let shx: number = 0;
            let shz: number = 0;
            let xx: number = 1;
            let xz: number = 0;
            let zx: number = 0;
            let zz: number = 1;
            let maxCombErr: number = 0;
            const normRest: number = upperHypot2(rest[2 * place]!, rest[2 * place + 1]!);
            const lagPhaseErr: number = upperSum(
              upperProduct(
                GAMMA_10_HI,
                upperSum(
                  upperSum(allPhaseMax, upperProduct(allOmegaMax, Math.abs(t))),
                  upperProduct(kMaxHi, normRest),
                ),
              ),
              PHASE_UNDERFLOW_HI,
            );
            let allExactZero: boolean = true;
            for (let i: number = 0; i < count; ++i) {
              const s: number = restSine[base + i]!;
              const c: number = restCosine[base + i]!;
              const ts: number = timeSine[i]!;
              const tc: number = timeCosine[i]!;
              const sine: number = s * tc - c * ts;
              const cosine: number = c * tc + s * ts;
              lagSineScratch![i] = sine;
              lagCosineScratch![i] = cosine;
              px -= shiftXArr[i]! * sine;
              py += ampArr[i]! * cosine;
              pz -= shiftZArr[i]! * sine;
              shx -= (slopeXArr[i]! * gradInvScale) * sine;
              shz -= (slopeZArr[i]! * gradInvScale) * sine;
              xx -= jxxArr[i]! * cosine;
              xz -= jxzArr[i]! * cosine;
              zx -= jzxArr[i]! * cosine;
              zz -= jzzArr[i]! * cosine;
              if (restAngleCache![base + i] === 0 && timeAngleCache![i] === 0) {
                lagWaveErrScratch![i] = 0;
              } else {
                allExactZero = false;
                const b: number = Math.max(restErrCache![base + i]!, timeErrCache![i]!);
                const onePlusB: number = upperSum(1, b);
                const combErr: number = upperSum(
                  upperSum(upperProduct(4, b), upperProduct(2, upperProduct(b, b))),
                  upperProduct(2 * GAMMA_2_HI, upperProduct(onePlusB, onePlusB)),
                );
                const waveErr: number = upperSum(lagPhaseErr, combErr);
                lagWaveErrScratch![i] = waveErr;
                if (combErr > maxCombErr) maxCombErr = combErr;
              }
            }
            if (
              !(maxCombErr < Infinity) ||
              !resolveCertifiedNormal(
                xx, xz, zx, zz,
                shx, shz,
                allExactZero ? 0 : lagPhaseErr,
                0,
                maxCombErr,
                maxCombErr,
                lagSineScratch!,
                lagCosineScratch!,
                null,
                lagWaveErrScratch!,
                normal,
                normalScratch,
              )
            )
              throw new RangeError(
                "The upward fluid surface normal is unrepresentable.",
              );
            writePosition(position, positionOffset, px, py, pz);
            normal[normalOffset] = normalScratch[0]!;
            normal[normalOffset + 1] = normalScratch[1]!;
            normal[normalOffset + 2] = normalScratch[2]!;
          },
        };
      };
    },
    particle: (x, z, t) => {
      const phases: Float64Array = phasesOver(
        x,
        z,
        fillPhasesAt(t, timePhasesAt),
      );
      let px: number = x;
      let py: number = level;
      let pz: number = z;
      for (let i: number = 0; i < count; ++i) {
        writeSineCosine(phases[i]!, trig, 0);
        const sine: number = trig[0]!;
        px -= shiftXArr[i]! * sine;
        py += ampArr[i]! * trig[1]!;
        pz -= shiftZArr[i]! * sine;
      }
      if (
        AutoMovieGeometryMath.overflowsBinary64(px) ||
        AutoMovieGeometryMath.overflowsBinary64(pz)
      )
        throw new RangeError("The fluid particle position is unrepresentable.");
      return { x: px, y: py, z: pz };
    },
    ground: (t) => {
      const phases: Float64Array = phasesAt(t);
      return {
        height: (x, z) => {
          if (displacedCount === 0) {
            let height: number = level;
            for (let i: number = 0; i < count; ++i)
              height += ampArr[i]! * AutoMovieGeometryMath.cos(
                checkedWavePhase(kxArr[i]! * x + kzArr[i]! * z + phases[i]!),
              );
            return height;
          }
          const angles: Float64Array = phasesOver(x, z, phases);
          const offset: IFluidWavesPlanPoint = invert(angles, x, z, t, false);
          let height: number = level;
          for (let i: number = 0; i < count; ++i) {
            const cosine: number = shiftXArr[i] === 0 && shiftZArr[i] === 0
              ? AutoMovieGeometryMath.cos(
                  checkedWavePhase(angles[i]! + kxArr[i]! * offset.x + kzArr[i]! * offset.z),
                )
              : cosineAt[i]!;
            height += ampArr[i]! * cosine;
          }
          return height;
        },
        normal: (x, z) => sample(x, z, t, phases, false, false).normal,
        sample: (x, z) => {
          const { height, normal } = sample(x, z, t, phases, false, true);
          return { height, normal };
        },
      };
    },
  };
}

/** Shared placeholder velocity never returned to ground() callers. */
const ZERO_VELOCITY: AutoMoviePhysicsFluidWaves.ISample["velocity"] = Object.freeze({ x: 0, y: 0, z: 0 });

/** Unit roundoff `u = 2^-53` for binary64 error bounds. */
const UNIT_ROUND_HI: number = Number.EPSILON / 2;

function gammaOf(n: number): number {
  const nu: number = upperProduct(n, UNIT_ROUND_HI);
  return nu < 1 ? upperDiv(nu, lowerSum(1, -nu)) : Infinity;
}

const GAMMA_2_HI: number = gammaOf(2);
const GAMMA_10_HI: number = gammaOf(10);
const PHASE_UNDERFLOW_HI: number = 16 * Number.MIN_VALUE;

const MAX_NEWTON: number = 64;
const MAX_BACKTRACK: number = 32;

function asHeld(buffer: Float64Array | Float32Array, value: number): number {
  return buffer instanceof Float32Array ? Math.fround(value) : value;
}

function writePosition(
  position: Float64Array | Float32Array,
  offset: number,
  x: number,
  y: number,
  z: number,
): void {
  if (
    AutoMovieGeometryMath.overflowsBinary64(asHeld(position, x)) ||
    AutoMovieGeometryMath.overflowsBinary64(asHeld(position, y)) ||
    AutoMovieGeometryMath.overflowsBinary64(asHeld(position, z))
  )
    throw new RangeError("The fluid particle position is unrepresentable.");
  position[offset] = x;
  position[offset + 1] = y;
  position[offset + 2] = z;
}

const PLACE_RATIO: number = 1e-3;
const PHASE: number = Math.PI / 360;
const SURFACE_RATIO: number = 5e-5;
