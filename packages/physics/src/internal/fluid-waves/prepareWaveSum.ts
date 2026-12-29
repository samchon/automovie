import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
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
  let crestHi: number = 0;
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
    crestHi = upperSum(crestHi, Math.abs(amp));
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
  let scaledSlopeHi: number = 0;
  let scaledHxSumHi: number = 0;
  let scaledHzSumHi: number = 0;
  let scaledHxMismatchHi: number = 0;
  let scaledHzMismatchHi: number = 0;
  let scaledGKHi: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const amp: number = ampArr[i]!;
    const kx: number = kxArr[i]!;
    const kz: number = kzArr[i]!;
    const sSX: number = slopeXArr[i]! * gradInvScale;
    const sSZ: number = slopeZArr[i]! * gradInvScale;
    const kNormHi: number = upperHypot2(kx, kz);
    scaledSlopeHi = upperSum(scaledSlopeHi, upperHypot2(sSX, sSZ));
    const akxHi: number = scaleProductHi(Math.abs(amp), Math.abs(kx), gradInvScale);
    const akzHi: number = scaleProductHi(Math.abs(amp), Math.abs(kz), gradInvScale);
    scaledHxSumHi = upperSum(scaledHxSumHi, Math.max(Math.abs(sSX), akxHi));
    scaledHzSumHi = upperSum(scaledHzSumHi, Math.max(Math.abs(sSZ), akzHi));
    // Enclose difference between stored `slope = (a * k) * d` and exact `a * (k * d)`
    // without pre-underflowing small amplitudes paired with large wavenumbers.
    if (amp !== 0) {
      const exactAkx: number = scaleProduct(amp, kx, gradInvScale);
      const exactAkz: number = scaleProduct(amp, kz, gradInvScale);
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
      upperProduct(
        Math.max(
          upperHypot2(sSX, sSZ),
          scaleProductHi(Math.abs(amp), kNormHi, gradInvScale),
        ),
        kNormHi,
      ),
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
  const dispAllowance: number = lowerProduct(DISP_RATIO, seaScale);
  const heightAllowance: number = lowerProduct(SURFACE_RATIO, seaScale);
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
  const posScratch = new Float64Array(3);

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
    checkNormal?: (
      offset: IFluidWavesPlanPoint,
      state: IPackedHorizontal,
    ) => boolean,
  ): IFluidWavesPlanPoint {
    let offset: IFluidWavesPlanPoint = { x: 0, z: 0 };
    if (displacedCount === 0) {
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
    let inverseAccepted: boolean = false;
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
          inverseAccepted = true;
          if (checkNormal === undefined || checkNormal(offset, state))
            return offset;
          // Coordinate uncertainty prevented normal certification; stop if no residual remains.
          if (lastResidualBound === 0 || residual === 0) break;
        } else if (verdict === "unresolved") {
          break;
        }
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
            if (
              error < (1 - scale / 4) * residual ||
              (residual > target && error <= target)
            ) {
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
      inverseAccepted
        ? "The upward fluid surface normal is unrepresentable."
        : "The fluid surface inverse could not resolve the rest coordinates and the wave phase.",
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
    perWaveErrAt: ((i: number) => number) | null,
    targetBuffer: Float64Array | Float32Array | null,
    outNormal: Float64Array,
    restX: number,
    restZ: number,
    queryTime: number,
    exactRestCoords: boolean,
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
    // Only waves whose packed phase is proved exact zero skip phase assembly uncertainty;
    // gradient scaling `-gradExp` is applied AFTER exact dyadic multiplication to prevent underflow.
    let perXXErr: number = invJErr;
    let perXZErr: number = invJErr;
    let perZXErr: number = invJErr;
    let perZZErr: number = invJErr;
    let perSHXErr: number = invGErr;
    let perSHZErr: number = invGErr;
    const normRest: number = upperHypot2(restX, restZ);
    const absT: number = Math.abs(queryTime);
    for (let i: number = 0; i < count; ++i) {
      let wSinErr: number;
      let wCosErr: number;
      const kx: number = kxArr[i]!;
      const kz: number = kzArr[i]!;
      if (perWaveErrAt !== null) {
        const wErr: number = perWaveErrAt(i);
        if (!(wErr < Infinity)) return false;
        wSinErr = wErr;
        wCosErr = wErr;
      } else {
        const ang: number = perWaveAngles !== null ? perWaveAngles[i]! : evalAnglesAt[i]!;
        if (
          exactRestCoords &&
          ang === 0 &&
          isExactZeroPhase(kx, kz, restX, restZ, phaseArr[i]!, freqArr[i]!, queryTime)
        ) {
          wSinErr = Math.abs(sines[i]!);
          wCosErr = Math.abs(cosines[i]! - 1);
        } else {
          if (!encloseTrigError(ang, sines[i]!, cosines[i]!, trigErr))
            return false;
          const wPhaseErr: number = exactRestCoords
            ? wavePhaseError(kx, kz, phaseArr[i]!, freqArr[i]!, normRest, absT)
            : phaseErr;
          wSinErr = upperSum(wPhaseErr, trigErr[0]!);
          wCosErr = upperSum(wPhaseErr, trigErr[1]!);
        }
      }
      if (wCosErr > 0 && (shiftXArr[i] !== 0 || shiftZArr[i] !== 0)) {
        const capCos: number = Math.min(2, wCosErr);
        perXXErr = upperSum(perXXErr, upperProduct(upperProduct(Math.abs(shiftXArr[i]!), Math.abs(kx)), capCos));
        perXZErr = upperSum(perXZErr, upperProduct(upperProduct(Math.abs(shiftXArr[i]!), Math.abs(kz)), capCos));
        perZXErr = upperSum(perZXErr, upperProduct(upperProduct(Math.abs(shiftZArr[i]!), Math.abs(kx)), capCos));
        perZZErr = upperSum(perZZErr, upperProduct(upperProduct(Math.abs(shiftZArr[i]!), Math.abs(kz)), capCos));
      }
      if (wSinErr > 0) {
        const capSin: number = Math.min(2, wSinErr);
        const amp: number = ampArr[i]!;
        const gxMag: number = amp !== 0
          ? scaleProductHi(Math.abs(amp), Math.abs(kx), gradInvScale)
          : Math.abs(slopeXArr[i]! * gradInvScale);
        const gzMag: number = amp !== 0
          ? scaleProductHi(Math.abs(amp), Math.abs(kz), gradInvScale)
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

    if (!exactDyadicSum(0, count, ampArr, kxArr, sines, -1, dyadicOut, -gradExp)) return false;
    const rSHXLo: number = lowerSum(dyadicOut[0]!, -perSHXErr);
    const rSHXHi: number = upperSum(dyadicOut[1]!, perSHXErr);
    const rSHXMid: number = dyadicOut[0]! / 2 + dyadicOut[1]! / 2;

    if (!exactDyadicSum(0, count, ampArr, kzArr, sines, -1, dyadicOut, -gradExp)) return false;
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

  /**
   * Certify forward local displacement `(dx, dy, dz)` and final stored position within
   * `dispAllowance = 0.005 * seaScale`. Uses an O(1) bound first and replays exact dyadic
   * displacement sums only on ambiguity. Writes final `(px, py, pz)` into `outPos[0..2]`
   * without touching caller buffers on failure.
   */
  function certifyForwardDisplacement(
    rx: number,
    rz: number,
    queryTime: number,
    fastPx: number,
    fastPy: number,
    fastPz: number,
    phaseErr: number,
    sinTrigErr: number,
    cosTrigErr: number,
    sines: Float64Array,
    cosines: Float64Array,
    perWaveAngles: Float64Array | null,
    perWaveErrAt: ((i: number) => number) | null,
    targetPos: Float64Array | Float32Array | null,
    outPos: Float64Array,
  ): boolean {
    const checkStored = (
      px: number, py: number, pz: number,
      ex: number, ey: number, ez: number,
    ): boolean => {
      const hx: number = targetPos !== null ? asHeld(targetPos, px) : px;
      const hy: number = targetPos !== null ? asHeld(targetPos, py) : py;
      const hz: number = targetPos !== null ? asHeld(targetPos, pz) : pz;
      if (
        AutoMovieGeometryMath.overflowsBinary64(hx) ||
        AutoMovieGeometryMath.overflowsBinary64(hy) ||
        AutoMovieGeometryMath.overflowsBinary64(hz)
      )
        return false;
      const sx: number = targetPos instanceof Float32Array ? Math.abs(hx - px) : 0;
      const sy: number = targetPos instanceof Float32Array ? Math.abs(hy - py) : 0;
      const sz: number = targetPos instanceof Float32Array ? Math.abs(hz - pz) : 0;
      const totErr: number = upperHypot3(
        upperSum(ex, sx),
        upperSum(ey, sy),
        upperSum(ez, sz),
      );
      if (!(totErr <= dispAllowance)) return false;
      outPos[0] = px;
      outPos[1] = py;
      outPos[2] = pz;
      return true;
    };

    // Higham forward summation bound including world origin/level magnitude so world addition
    // rounding (e.g. x=2^54 or level=1e40) triggers fallback while preserving sequential Object.is
    // bit identity on ordinary coordinates.
    const commonSin: number = Math.min(2, upperSum(phaseErr, sinTrigErr));
    const commonCos: number = Math.min(2, upperSum(phaseErr, cosTrigErr));
    const fastDXErr: number =
      displacedCount === 0
        ? 0
        : upperSum(
            upperSum(
              upperProduct(gammaAllHi, upperSum(Math.abs(rx), reachHi)),
              sumUnderflowAllHi,
            ),
            upperProduct(reachHi, commonSin),
          );
    const fastDZErr: number =
      displacedCount === 0
        ? 0
        : upperSum(
            upperSum(
              upperProduct(gammaAllHi, upperSum(Math.abs(rz), reachHi)),
              sumUnderflowAllHi,
            ),
            upperProduct(reachHi, commonSin),
          );
    const fastDYErr: number =
      crestHi === 0
        ? 0
        : upperSum(
            upperSum(
              upperProduct(gammaAllHi, upperSum(Math.abs(level), crestHi)),
              sumUnderflowAllHi,
            ),
            upperProduct(crestHi, commonCos),
          );
    if (checkStored(fastPx, fastPy, fastPz, fastDXErr, fastDYErr, fastDZErr))
      return true;

    // Fallback: exact dyadic replay of local displacement + Knuth TwoSum world-addition error.
    const normRest: number = upperHypot2(rx, rz);
    const absT: number = Math.abs(queryTime);
    let perDXErr: number = 0;
    let perDYErr: number = 0;
    let perDZErr: number = 0;
    for (let i: number = 0; i < count; ++i) {
      let wSinErr: number;
      let wCosErr: number;
      const kx: number = kxArr[i]!;
      const kz: number = kzArr[i]!;
      if (perWaveErrAt !== null) {
        const wErr: number = perWaveErrAt(i);
        if (!(wErr < Infinity)) return false;
        wSinErr = wErr;
        wCosErr = wErr;
      } else {
        const ang: number = perWaveAngles !== null ? perWaveAngles[i]! : evalAnglesAt[i]!;
        if (
          ang === 0 &&
          isExactZeroPhase(kx, kz, rx, rz, phaseArr[i]!, freqArr[i]!, queryTime)
        ) {
          wSinErr = Math.abs(sines[i]!);
          wCosErr = Math.abs(cosines[i]! - 1);
        } else {
          if (!encloseTrigError(ang, sines[i]!, cosines[i]!, trigErr))
            return false;
          const wPhaseErr: number = wavePhaseError(
            kx, kz, phaseArr[i]!, freqArr[i]!, normRest, absT,
          );
          wSinErr = upperSum(wPhaseErr, trigErr[0]!);
          wCosErr = upperSum(wPhaseErr, trigErr[1]!);
        }
      }
      if (wSinErr > 0) {
        const capSin: number = Math.min(2, wSinErr);
        perDXErr = upperSum(perDXErr, upperProduct(Math.abs(shiftXArr[i]!), capSin));
        perDZErr = upperSum(perDZErr, upperProduct(Math.abs(shiftZArr[i]!), capSin));
      }
      if (wCosErr > 0) {
        const capCos: number = Math.min(2, wCosErr);
        perDYErr = upperSum(perDYErr, upperProduct(Math.abs(ampArr[i]!), capCos));
      }
    }
    if (!exactDyadicSum(0, count, shiftXArr, null, sines, -1, dyadicOut)) return false;
    const rDXMid: number = dyadicOut[0]! / 2 + dyadicOut[1]! / 2;
    const rDXErr: number = upperSum(
      upperSum(perDXErr, upperSum(dyadicOut[1]!, -dyadicOut[0]!) / 2),
      twoSumError(rx, rDXMid),
    );

    if (!exactDyadicSum(0, count, shiftZArr, null, sines, -1, dyadicOut)) return false;
    const rDZMid: number = dyadicOut[0]! / 2 + dyadicOut[1]! / 2;
    const rDZErr: number = upperSum(
      upperSum(perDZErr, upperSum(dyadicOut[1]!, -dyadicOut[0]!) / 2),
      twoSumError(rz, rDZMid),
    );

    if (!exactDyadicSum(0, count, ampArr, null, cosines, 1, dyadicOut)) return false;
    const rDYMid: number = dyadicOut[0]! / 2 + dyadicOut[1]! / 2;
    const rDYErr: number = upperSum(
      upperSum(perDYErr, upperSum(dyadicOut[1]!, -dyadicOut[0]!) / 2),
      twoSumError(level, rDYMid),
    );

    return checkStored(
      rx + rDXMid,
      level + rDYMid,
      rz + rDZMid,
      rDXErr,
      rDYErr,
      rDZErr,
    );
  }

  /**
   * Certify Eulerian surface height against `heightAllowance` (phase assembly, trig,
   * summation, and `level + dy` binary64 addition error), falling back to exact dyadic
   * height replay only when the O(1) check is inconclusive. Returns `NaN` when uncertifiable.
   */
  function certifyEulerianHeight(
    fastHeight: number,
    phaseErr: number,
    maxCosErr: number,
    rx: number,
    rz: number,
    queryTime: number,
    cosines: Float64Array,
    perWaveAngles: Float64Array,
    exactRestCoords: boolean,
    coordErr: number = 0,
  ): number {
    const commonCos: number = Math.min(2, upperSum(phaseErr, maxCosErr));
    const coordHeightErr: number =
      coordErr === 0
        ? 0
        : upperProduct(crestHi, Math.min(2, upperProduct(kMaxHi, coordErr)));
    const fastErr: number =
      crestHi === 0
        ? 0
        : upperSum(
            upperSum(
              upperSum(
                upperProduct(gammaAllHi, upperSum(Math.abs(level), crestHi)),
                sumUnderflowAllHi,
              ),
              upperProduct(crestHi, commonCos),
            ),
            coordHeightErr,
          );
    if (
      !AutoMovieGeometryMath.overflowsBinary64(fastHeight) &&
      fastErr <= heightAllowance
    )
      return fastHeight;

    // Fallback: exact dyadic height sum + per-wave cosine uncertainties + TwoSum level addition.
    const normRest: number = upperHypot2(rx, rz);
    const absT: number = Math.abs(queryTime);
    let perDYErr: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const ang: number = perWaveAngles[i]!;
      const kx: number = kxArr[i]!;
      const kz: number = kzArr[i]!;
      let wCosErr: number;
      if (
        exactRestCoords &&
        coordErr === 0 &&
        ang === 0 &&
        isExactZeroPhase(kx, kz, rx, rz, phaseArr[i]!, freqArr[i]!, queryTime)
      ) {
        wCosErr = Math.abs(cosines[i]! - 1);
      } else {
        if (!encloseTrigError(ang, null, cosines[i]!, trigErr)) return NaN;
        const wPhaseErr: number = exactRestCoords
          ? wavePhaseError(kx, kz, phaseArr[i]!, freqArr[i]!, normRest, absT)
          : phaseErr;
        const wCoordPhase: number =
          coordErr === 0 ? 0 : upperProduct(upperHypot2(kx, kz), coordErr);
        wCosErr = upperSum(upperSum(wPhaseErr, wCoordPhase), trigErr[1]!);
      }
      if (wCosErr > 0) {
        perDYErr = upperSum(perDYErr, upperProduct(Math.abs(ampArr[i]!), Math.min(2, wCosErr)));
      }
    }
    if (!exactDyadicSum(0, count, ampArr, null, cosines, 1, dyadicOut)) return NaN;
    const rDYMid: number = dyadicOut[0]! / 2 + dyadicOut[1]! / 2;
    const rDYErr: number = upperSum(perDYErr, upperSum(dyadicOut[1]!, -dyadicOut[0]!) / 2);
    const py: number = level + rDYMid;
    if (
      AutoMovieGeometryMath.overflowsBinary64(py) ||
      !(upperSum(rDYErr, twoSumError(level, rDYMid)) <= heightAllowance)
    )
      return NaN;
    return py;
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
    let maxCosErr: number = 0;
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
      if (
        angle !== 0 ||
        !isExactZeroPhase(kxArr[i]!, kzArr[i]!, x, z, phaseArr[i]!, freqArr[i]!, t)
      ) {
        allExactZero = false;
        if (!encloseTrigError(angle, sine, withHeight ? cosine : null, trigErr))
          throw new RangeError("The upward fluid surface normal is unrepresentable.");
        if (trigErr[0]! > maxSinErr) maxSinErr = trigErr[0]!;
        if (withHeight && trigErr[1]! > maxCosErr) maxCosErr = trigErr[1]!;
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
    if (withHeight) {
      height = certifyEulerianHeight(
        height, phaseErr, maxCosErr, x, z, t, cosineAt, evalAnglesAt, true,
      );
      if (!(Math.abs(height) < Infinity))
        throw new RangeError("The fluid wave phase is unrepresentable.");
    }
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
        x,
        z,
        t,
        true,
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
    const normX: number = upperHypot2(x, z);
    let acceptedPhaseErr: number = 0;
    let acceptedCosErr: number = 0;
    let acceptedZeroOffset: boolean = false;
    const acceptedOffset: IFluidWavesPlanPoint = invert(
      phases,
      x,
      z,
      t,
      true,
      (offset, state): boolean => {
        let shx: number = 0;
        let shz: number = 0;
        let maxSinErr: number = lastDispTrigSinErr;
        let maxCosErr: number = lastDispTrigCosErr;
        let allFlatZero: boolean = true;
        const zeroOffset: boolean = offset.x === 0 && offset.z === 0;
        if (displacedCount === count) {
          for (let i: number = 0; i < count; ++i) {
            const sine: number = sineAt[i]!;
            shx -= (slopeXArr[i]! * gradInvScale) * sine;
            shz -= (slopeZArr[i]! * gradInvScale) * sine;
          }
        } else {
          for (let i: number = 0; i < count; ++i) {
            let sine: number;
            if (shiftXArr[i] === 0 && shiftZArr[i] === 0) {
              const angle: number = checkedWavePhase(
                phases[i]! + kxArr[i]! * offset.x + kzArr[i]! * offset.z,
              );
              evalAnglesAt[i] = angle;
              writeSineCosine(angle, trig, 0);
              sine = trig[0]!;
              const cosine: number = trig[1]!;
              sineAt[i] = sine;
              cosineAt[i] = cosine;
              if (
                angle !== 0 ||
                !zeroOffset ||
                !isExactZeroPhase(kxArr[i]!, kzArr[i]!, x, z, phaseArr[i]!, freqArr[i]!, t)
              ) {
                allFlatZero = false;
                if (!encloseTrigError(angle, sine, withHeight ? cosine : null, trigErr))
                  return false;
                if (trigErr[0]! > maxSinErr) maxSinErr = trigErr[0]!;
                if (withHeight && trigErr[1]! > maxCosErr) maxCosErr = trigErr[1]!;
              }
            } else {
              sine = sineAt[i]!;
            }
            shx -= (slopeXArr[i]! * gradInvScale) * sine;
            shz -= (slopeZArr[i]! * gradInvScale) * sine;
          }
        }
        const exactAllZero: boolean = lastExactZeroOrigin && allFlatZero;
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
        const ok: boolean = resolveCertifiedNormal(
          state.xx, state.xz, state.zx, state.zz,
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
          x + offset.x,
          z + offset.z,
          t,
          zeroOffset,
        );
        if (ok) {
          acceptedPhaseErr = phaseErr;
          acceptedCosErr = maxCosErr;
          acceptedZeroOffset = zeroOffset;
        }
        return ok;
      },
    );
    let height: number = level;
    let vx: number = 0;
    let vy: number = 0;
    let vz: number = 0;
    if (withHeight || withVelocity) {
      for (let i: number = 0; i < count; ++i) {
        const sine: number = sineAt[i]!;
        const cosine: number = cosineAt[i]!;
        if (withHeight) height += ampArr[i]! * cosine;
        if (withVelocity) {
          vx += travelXArr[i]! * cosine;
          vy += riseRateArr[i]! * sine;
          vz += travelZArr[i]! * cosine;
        }
      }
    }
    if (withHeight) {
      const acceptedCoordErr: number =
        lastResidualBound === 0 ? 0 : upperDiv(lastResidualBound, least);
      height = certifyEulerianHeight(
        height,
        acceptedPhaseErr,
        acceptedCosErr,
        x + acceptedOffset.x,
        z + acceptedOffset.z,
        t,
        cosineAt,
        evalAnglesAt,
        acceptedZeroOffset,
        acceptedCoordErr,
      );
      if (!(Math.abs(height) < Infinity))
        throw new RangeError("The fluid wave phase is unrepresentable.");
    }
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
      let maxRestTrigErr: number = 0;
      for (let place: number = 0; place < places; ++place)
        for (let i: number = 0; i < count; ++i) {
          const angle: number = checkedWavePhase(
            kxArr[i]! * rest[2 * place]! + kzArr[i]! * rest[2 * place + 1]! +
              phaseArr[i]!,
          );
          writeSineCosine(angle, trig, 0);
          const s: number = trig[0]!;
          const c: number = trig[1]!;
          restSine[place * count + i] = s;
          restCosine[place * count + i] = c;
          if (maxRestTrigErr < Infinity) {
            if (!encloseTrigError(angle, s, c, trigErr))
              maxRestTrigErr = Infinity;
            else {
              const e: number = Math.max(trigErr[0]!, trigErr[1]!);
              if (e > maxRestTrigErr) maxRestTrigErr = e;
            }
          }
        }

      return (t) => {
        const timeSine = new Float64Array(count);
        const timeCosine = new Float64Array(count);
        let maxTimeTrigErr: number = 0;
        for (let i: number = 0; i < count; ++i) {
          const angle: number = checkedWavePhase(freqArr[i]! * t);
          writeSineCosine(angle, trig, 0);
          const s: number = trig[0]!;
          const c: number = trig[1]!;
          timeSine[i] = s;
          timeCosine[i] = c;
          if (maxTimeTrigErr < Infinity) {
            if (!encloseTrigError(angle, s, c, trigErr))
              maxTimeTrigErr = Infinity;
            else {
              const e: number = Math.max(trigErr[0]!, trigErr[1]!);
              if (e > maxTimeTrigErr) maxTimeTrigErr = e;
            }
          }
        }

        return {
          sampleInto: (
            place: number,
            position: Float64Array | Float32Array,
            positionOffset: number = 0,
            normal: Float64Array | Float32Array | null = null,
            normalOffset: number = 0,
          ): void => {
            const rx: number = rest[2 * place]!;
            const rz: number = rest[2 * place + 1]!;
            const base: number = place * count;
            const normRest: number = upperHypot2(rx, rz);
            const absT: number = Math.abs(t);
            const lagPhaseErr: number = upperSum(
              upperProduct(
                GAMMA_10_HI,
                upperSum(
                  upperSum(allPhaseMax, upperProduct(allOmegaMax, absT)),
                  upperProduct(kMaxHi, normRest),
                ),
              ),
              PHASE_UNDERFLOW_HI,
            );
            const bUniform: number = Math.max(maxRestTrigErr, maxTimeTrigErr);
            const combUniform: number =
              bUniform < Infinity ? combineTrigError(bUniform) : Infinity;

            // Invoked ONLY on rare fallback (never on ordinary fast-path calls) with zero allocations.
            const lagWaveErrAt = (i: number): number => {
              const kx: number = kxArr[i]!;
              const kz: number = kzArr[i]!;
              const rAngle: number = kx * rx + kz * rz + phaseArr[i]!;
              const tAngle: number = freqArr[i]! * t;
              if (
                rAngle === 0 &&
                tAngle === 0 &&
                isExactZeroPhase(kx, kz, rx, rz, phaseArr[i]!, freqArr[i]!, t)
              )
                return 0;
              if (!encloseTrigError(rAngle, restSine[base + i]!, restCosine[base + i]!, trigErr))
                return Infinity;
              const eR: number = Math.max(trigErr[0]!, trigErr[1]!);
              if (!encloseTrigError(tAngle, timeSine[i]!, timeCosine[i]!, trigErr))
                return Infinity;
              const eT: number = Math.max(trigErr[0]!, trigErr[1]!);
              const wPhaseErr: number = wavePhaseError(
                kx, kz, phaseArr[i]!, freqArr[i]!, normRest, absT,
              );
              return upperSum(wPhaseErr, combineTrigError(Math.max(eR, eT)));
            };

            if (normal === null) {
              let px: number = rx;
              let py: number = level;
              let pz: number = rz;
              for (let i: number = 0; i < count; ++i) {
                const s: number = restSine[base + i]!;
                const c: number = restCosine[base + i]!;
                const ts: number = timeSine[i]!;
                const tc: number = timeCosine[i]!;
                const sine: number = s * tc - c * ts;
                const cosine: number = c * tc + s * ts;
                sineAt[i] = sine;
                cosineAt[i] = cosine;
                px -= shiftXArr[i]! * sine;
                py += ampArr[i]! * cosine;
                pz -= shiftZArr[i]! * sine;
              }
              if (
                !certifyForwardDisplacement(
                  rx, rz, t,
                  px, py, pz,
                  lagPhaseErr,
                  combUniform,
                  combUniform,
                  sineAt,
                  cosineAt,
                  null,
                  lagWaveErrAt,
                  position,
                  posScratch,
                )
              )
                throw new RangeError(
                  "The fluid particle position is unrepresentable.",
                );
              position[positionOffset] = posScratch[0]!;
              position[positionOffset + 1] = posScratch[1]!;
              position[positionOffset + 2] = posScratch[2]!;
              return;
            }
            let px: number = rx;
            let py: number = level;
            let pz: number = rz;
            let shx: number = 0;
            let shz: number = 0;
            let xx: number = 1;
            let xz: number = 0;
            let zx: number = 0;
            let zz: number = 1;
            let allExactZero: boolean = true;
            for (let i: number = 0; i < count; ++i) {
              const s: number = restSine[base + i]!;
              const c: number = restCosine[base + i]!;
              const ts: number = timeSine[i]!;
              const tc: number = timeCosine[i]!;
              const sine: number = s * tc - c * ts;
              const cosine: number = c * tc + s * ts;
              sineAt[i] = sine;
              cosineAt[i] = cosine;
              px -= shiftXArr[i]! * sine;
              py += ampArr[i]! * cosine;
              pz -= shiftZArr[i]! * sine;
              shx -= (slopeXArr[i]! * gradInvScale) * sine;
              shz -= (slopeZArr[i]! * gradInvScale) * sine;
              xx -= jxxArr[i]! * cosine;
              xz -= jxzArr[i]! * cosine;
              zx -= jzxArr[i]! * cosine;
              zz -= jzzArr[i]! * cosine;
              if (
                allExactZero &&
                (s !== 0 ||
                  ts !== 0 ||
                  !isExactZeroPhase(kxArr[i]!, kzArr[i]!, rx, rz, phaseArr[i]!, freqArr[i]!, t))
              )
                allExactZero = false;
            }
            const effPhaseErr: number = allExactZero ? 0 : lagPhaseErr;
            const effCombErr: number = allExactZero ? 0 : combUniform;
            if (
              !certifyForwardDisplacement(
                rx, rz, t,
                px, py, pz,
                effPhaseErr,
                effCombErr,
                effCombErr,
                sineAt,
                cosineAt,
                null,
                lagWaveErrAt,
                position,
                posScratch,
              )
            )
              throw new RangeError(
                "The fluid particle position is unrepresentable.",
              );
            if (
              !resolveCertifiedNormal(
                xx, xz, zx, zz,
                shx, shz,
                effPhaseErr,
                0,
                effCombErr,
                effCombErr,
                sineAt,
                cosineAt,
                null,
                lagWaveErrAt,
                normal,
                normalScratch,
                rx,
                rz,
                t,
                true,
              )
            )
              throw new RangeError(
                "The upward fluid surface normal is unrepresentable.",
              );
            position[positionOffset] = posScratch[0]!;
            position[positionOffset + 1] = posScratch[1]!;
            position[positionOffset + 2] = posScratch[2]!;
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
      let maxSinErr: number = 0;
      let maxCosErr: number = 0;
      let allExactZero: boolean = true;
      for (let i: number = 0; i < count; ++i) {
        const angle: number = phases[i]!;
        evalAnglesAt[i] = angle;
        writeSineCosine(angle, trig, 0);
        const sine: number = trig[0]!;
        const cosine: number = trig[1]!;
        sineAt[i] = sine;
        cosineAt[i] = cosine;
        px -= shiftXArr[i]! * sine;
        py += ampArr[i]! * cosine;
        pz -= shiftZArr[i]! * sine;
        if (
          angle !== 0 ||
          !isExactZeroPhase(kxArr[i]!, kzArr[i]!, x, z, phaseArr[i]!, freqArr[i]!, t)
        ) {
          allExactZero = false;
          if (!encloseTrigError(angle, sine, cosine, trigErr)) {
            maxSinErr = Infinity;
            maxCosErr = Infinity;
          } else {
            if (trigErr[0]! > maxSinErr) maxSinErr = trigErr[0]!;
            if (trigErr[1]! > maxCosErr) maxCosErr = trigErr[1]!;
          }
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
        !certifyForwardDisplacement(
          x, z, t,
          px, py, pz,
          phaseErr,
          maxSinErr,
          maxCosErr,
          sineAt,
          cosineAt,
          evalAnglesAt,
          null,
          null,
          posScratch,
        )
      )
        throw new RangeError("The fluid particle position is unrepresentable.");
      return { x: posScratch[0]!, y: posScratch[1]!, z: posScratch[2]! };
    },
    ground: (t) => {
      const phases: Float64Array = phasesAt(t);
      return {
        height: (x, z) => {
          const normX: number = upperHypot2(x, z);
          const absT: number = Math.abs(t);
          if (displacedCount === 0) {
            let height: number = level;
            let maxCosErr: number = 0;
            let allExactZero: boolean = true;
            for (let i: number = 0; i < count; ++i) {
              const angle: number = checkedWavePhase(
                kxArr[i]! * x + kzArr[i]! * z + phases[i]!,
              );
              evalAnglesAt[i] = angle;
              const cosine: number = AutoMovieGeometryMath.cos(angle);
              cosineAt[i] = cosine;
              height += ampArr[i]! * cosine;
              if (
                angle !== 0 ||
                !isExactZeroPhase(kxArr[i]!, kzArr[i]!, x, z, phaseArr[i]!, freqArr[i]!, t)
              ) {
                allExactZero = false;
                if (!encloseTrigError(angle, null, cosine, trigErr))
                  throw new RangeError("The fluid wave phase is unrepresentable.");
                if (trigErr[1]! > maxCosErr) maxCosErr = trigErr[1]!;
              }
            }
            const phaseErr: number = allExactZero
              ? 0
              : upperSum(
                  upperProduct(
                    GAMMA_10_HI,
                    upperSum(
                      upperSum(allPhaseMax, upperProduct(allOmegaMax, absT)),
                      upperProduct(kMaxHi, normX),
                    ),
                  ),
                  PHASE_UNDERFLOW_HI,
                );
            const certified: number = certifyEulerianHeight(
              height, phaseErr, maxCosErr, x, z, t, cosineAt, evalAnglesAt, true,
            );
            if (!(Math.abs(certified) < Infinity))
              throw new RangeError("The fluid wave phase is unrepresentable.");
            return certified;
          }
          const angles: Float64Array = phasesOver(x, z, phases);
          const offset: IFluidWavesPlanPoint = invert(angles, x, z, t, true);
          let height: number = level;
          let maxCosErr: number = lastDispTrigCosErr;
          let allFlatZero: boolean = true;
          const zeroOffset: boolean = offset.x === 0 && offset.z === 0;
          for (let i: number = 0; i < count; ++i) {
            let cosine: number;
            if (shiftXArr[i] === 0 && shiftZArr[i] === 0) {
              const angle: number = checkedWavePhase(
                angles[i]! + kxArr[i]! * offset.x + kzArr[i]! * offset.z,
              );
              evalAnglesAt[i] = angle;
              cosine = AutoMovieGeometryMath.cos(angle);
              cosineAt[i] = cosine;
              if (
                angle !== 0 ||
                !zeroOffset ||
                !isExactZeroPhase(kxArr[i]!, kzArr[i]!, x, z, phaseArr[i]!, freqArr[i]!, t)
              ) {
                allFlatZero = false;
                if (!encloseTrigError(angle, null, cosine, trigErr))
                  throw new RangeError("The fluid wave phase is unrepresentable.");
                if (trigErr[1]! > maxCosErr) maxCosErr = trigErr[1]!;
              }
            } else {
              cosine = cosineAt[i]!;
            }
            height += ampArr[i]! * cosine;
          }
          const exactAllZero: boolean = lastExactZeroOrigin && allFlatZero;
          const normO: number = upperHypot2(offset.x, offset.z);
          const phaseErr: number = exactAllZero
            ? 0
            : upperSum(
                upperProduct(
                  GAMMA_10_HI,
                  upperSum(
                    upperSum(allPhaseMax, upperProduct(allOmegaMax, absT)),
                    upperProduct(kMaxHi, upperSum(normX, normO)),
                  ),
                ),
                PHASE_UNDERFLOW_HI,
              );
          const heightCoordErr: number =
            lastResidualBound === 0 ? 0 : upperDiv(lastResidualBound, least);
          const certified: number = certifyEulerianHeight(
            height,
            phaseErr,
            maxCosErr,
            x + offset.x,
            z + offset.z,
            t,
            cosineAt,
            evalAnglesAt,
            zeroOffset,
            heightCoordErr,
          );
          if (!(Math.abs(certified) < Infinity))
            throw new RangeError("The fluid wave phase is unrepresentable.");
          return certified;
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

/** Exact magnitude of binary64 rounding error in `a + b` (Knuth TwoSum). */
function twoSumError(a: number, b: number): number {
  const s: number = a + b;
  const bp: number = s - a;
  const ap: number = s - bp;
  return Math.abs((a - ap) + (b - bp));
}

function combineTrigError(b: number): number {
  const onePlusB: number = upperSum(1, b);
  return upperSum(
    upperSum(upperProduct(4, b), upperProduct(2, upperProduct(b, b))),
    upperProduct(2 * GAMMA_2_HI, upperProduct(onePlusB, onePlusB)),
  );
}

function scaleProduct(a: number, b: number, invScale: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(a) >= Math.abs(b)
    ? (a * invScale) * b
    : a * (b * invScale);
}

function scaleProductHi(absA: number, absB: number, invScale: number): number {
  if (absA === 0 || absB === 0) return 0;
  return absA >= absB
    ? upperProduct(upperProduct(absA, invScale), absB)
    : upperProduct(absA, upperProduct(absB, invScale));
}

function wavePhaseError(
  kx: number,
  kz: number,
  phase: number,
  freq: number,
  normRest: number,
  absT: number,
): number {
  return upperSum(
    upperProduct(
      GAMMA_10_HI,
      upperSum(
        upperSum(Math.abs(phase), upperProduct(Math.abs(freq), absT)),
        upperProduct(upperHypot2(kx, kz), normRest),
      ),
    ),
    PHASE_UNDERFLOW_HI,
  );
}

function isExactZeroPhase(
  kx: number,
  kz: number,
  rx: number,
  rz: number,
  phase: number,
  freq: number,
  t: number,
): boolean {
  if (
    (kx === 0 || rx === 0) &&
    (kz === 0 || rz === 0) &&
    phase === 0 &&
    (freq === 0 || t === 0)
  )
    return true;
  const sign = AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
    [kx, rx],
    [kz, rz],
    [phase, 1],
    [-freq, t],
  ]);
  return sign === 0;
}

const PLACE_RATIO: number = 1e-3;
const PHASE: number = Math.PI / 360;
const SURFACE_RATIO: number = 5e-5;
const DISP_RATIO: number = 0.005;
