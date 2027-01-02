import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBearing } from "./IBearing";
import type { ILoadOutcome } from "./ILoadOutcome";
import type { ILoadWarmBasis } from "./ILoadWarmBasis";
import { SUPPORT_RESOLUTION } from "./SUPPORT_RESOLUTION";
import { SupportLoadSolver4x4 } from "./SupportLoadSolver4x4";

/** Total force, and the moment about it. */
const ROWS: number = 4;

/** Rounding of a few hundred four-term updates, below which a share is zero. */
const ROUNDING: number = 256 * Number.EPSILON;

const { factor4x4, factorLastColumn, solve4x4 } = SupportLoadSolver4x4;

/**
 * Prepare the search over the loads that contacts put on a body.
 *
 * It is the revised simplex method over every force of the round friction
 * cones. The force that enters is the best one of all cones in closed form, so
 * nothing is sampled, and four forces at most carry any balanced load. Seen from
 * the other side it is Kelley's method of cutting planes, which may drop the
 * planes that no longer touch (Eaves and Zangwill, Generalized Cutting Plane
 * Algorithms, SIAM J. Control 9, 1971). A lexicographic order breaks ties, so
 * that loads of zero cannot make the search turn in a circle (Dantzig, Orden and
 * Wolfe, Pacific J. Math. 5, 1955).
 *
 * @param push The demanded total force, whose vertical part is one.
 * @param demand Total force and, over the extent, moment about it.
 * @param extent Farthest contact from the mean of all, metres.
 * @param warm Optional feasible 4-column basis from a prior `carry()` on the same bearings.
 */
export function prepareLoadSearch(
  bearings: readonly IBearing[],
  push: IAutoMovieVector3,
  demand: Float64Array,
  extent: number,
  warm?: ILoadWarmBasis,
) {
  /** Contact of each basic force, -1 where the demand is still missing. */
  const owners: Int32Array = new Int32Array(ROWS).fill(-1);
  const forces: Float64Array = new Float64Array(3 * ROWS);
  /** Place that a unit of each basic force gives the total force, metres. */
  const places: Float64Array = new Float64Array(2 * ROWS);
  const shares: Float64Array = new Float64Array(ROWS);
  /** The basis in terms of an earlier one, which orders equal shares. */
  const order: Float64Array = new Float64Array(ROWS * ROWS);
  /** Flat row-major 4x4 basis matrix (row * 4 + col) and its LU factor + row pivot. */
  const basis: Float64Array = new Float64Array(16);
  let lu: Float64Array = new Float64Array(16);
  let trialLu: Float64Array = new Float64Array(16);
  let piv: Int32Array = new Int32Array(4);
  let trialPiv: Int32Array = new Int32Array(4);
  let warmFeasible: boolean = false;
  if (warm !== undefined && warm.valid) {
    let ok: boolean = true;
    for (let col: number = 0; col < ROWS; ++col) {
      const owner: number = warm.owners[col]!;
      if (owner < 0 || owner >= bearings.length) {
        ok = false;
        break;
      }
      const bearing: IBearing = bearings[owner]!;
      const { arm } = bearing;
      const fx: number = warm.forces[3 * col]!;
      const fy: number = warm.forces[3 * col + 1]!;
      const fz: number = warm.forces[3 * col + 2]!;
      if (!inBearingCone(bearing, fx, fy, fz)) {
        ok = false;
        break;
      }
      const mx: number = arm.y * fz - arm.z * fy;
      const my: number = arm.z * fx - arm.x * fz;
      const mz: number = arm.x * fy - arm.y * fx;
      basis[col] = fx;
      basis[4 + col] = fy;
      basis[8 + col] = fz;
      basis[12 + col] = (mx * push.x + my * push.y + mz * push.z) / extent;
      places[2 * col] = mz;
      places[2 * col + 1] = -mx;
    }
    if (ok && factor4x4(basis, trialLu, trialPiv)) {
      const sameQuery: boolean =
        warm.push[0] === push.x &&
        warm.push[1] === push.y &&
        warm.push[2] === push.z &&
        warm.demand[0] === demand[0] &&
        warm.demand[1] === demand[1] &&
        warm.demand[2] === demand[2] &&
        warm.demand[3] === demand[3];
      if (sameQuery) {
        shares.set(warm.shares);
      } else {
        solve4x4(trialLu, trialPiv, demand, shares);
      }
      const wholeDemand: number =
        Math.abs(demand[0]!) +
        Math.abs(demand[1]!) +
        Math.abs(demand[2]!) +
        Math.abs(demand[3]!);
      let feasible: boolean = true;
      for (let row: number = 0; row < ROWS; ++row) {
        const s: number = shares[row]!;
        if (s < -ROUNDING) {
          feasible = false;
          break;
        }
        if (Math.abs(s) <= ROUNDING) shares[row] = 0;
      }
      if (feasible) {
        let res: number = 0;
        for (let r: number = 0; r < ROWS; ++r) {
          const sum: number =
            basis[r * 4]! * shares[0]! +
            basis[r * 4 + 1]! * shares[1]! +
            basis[r * 4 + 2]! * shares[2]! +
            basis[r * 4 + 3]! * shares[3]!;
          res += Math.abs(sum - demand[r]!);
        }
        if (res > ROUNDING * Math.max(1, wholeDemand)) feasible = false;
      }
      if (feasible) {
        for (let i: number = 0; i < 16; ++i) lu[i] = trialLu[i]!;
        for (let row: number = 0; row < ROWS; ++row) {
          piv[row] = trialPiv[row]!;
          owners[row] = warm.owners[row]!;
          order[row * ROWS + row] = 1;
        }
        forces.set(warm.forces);
        warmFeasible = true;
      }
    }
  }
  if (!warmFeasible) {
    // A rejected warm start may have filled only part of the basis.
    if (warm !== undefined) basis.fill(0);
    places.fill(0);
    for (let row: number = 0; row < ROWS; ++row) {
      const sign: number = demand[row]! < 0 ? -1 : 1;
      shares[row] = Math.abs(demand[row]!);
      order[row * ROWS + row] = 1;
      basis[row * 4 + row] = sign;
      lu[row * 4 + row] = sign;
      piv[row] = row;
    }
  }

  // A cold signed diagonal has not undergone elimination, including its signed zeros.
  let prefixValid: boolean = warmFeasible;

  // The entering force: its contact, its column, its place and its trade against the basis.
  let entering: number = -1;
  const force: Float64Array = new Float64Array(3);
  const column: Float64Array = new Float64Array(ROWS);
  const trade: Float64Array = new Float64Array(ROWS);
  const prices: Float64Array = new Float64Array(ROWS);
  // Refining the same direction changes the stopping limit, not the dual system.
  let pricedX: number | undefined;
  let pricedZ: number | undefined;
  const place: Float64Array = new Float64Array(2);
  const pushX: number = push.x;
  const pushY: number = push.y;
  const pushZ: number = push.z;
  const invExtent: number = 1 / extent;
  const bearingCount: number = bearings.length;

  /** Find the contact force that a plane values most, constructing only the winning unit vector. */
  function seek(
    mx: number,
    my: number,
    mz: number,
    x: number,
    y: number,
    z: number,
  ): number {
    let best: number = -Infinity;
    let bestIdx: number = -1;
    let bestDx: number = 0;
    let bestDy: number = 0;
    let bestDz: number = 0;
    let bestAlong: number = 0;
    let bestNx: number = 0;
    let bestNy: number = 0;
    let bestNz: number = 0;
    let bestMode: number = 0;
    let bestAux: number = 0;
    for (let index: number = 0; index < bearingCount; ++index) {
      const bearing: IBearing = bearings[index]!;
      const { arm, normal, cosine, sine } = bearing;
      let dx: number = my * arm.z - mz * arm.y - x;
      let dy: number = mz * arm.x - mx * arm.z - y;
      let dz: number = mx * arm.y - my * arm.x - z;
      const nx: number = normal.x;
      const ny: number = normal.y;
      const nz: number = normal.z;
      const along: number = dx * nx + dy * ny + dz * nz;
      const kind: number =
        bearing.reachKind !== undefined
          ? bearing.reachKind
          : bearing.reach === "cone"
            ? 0
            : bearing.reach === "line"
              ? 1
              : 2;
      let value: number;
      let mode: number;
      let aux: number;
      if (kind === 1) {
        value = Math.abs(along);
        mode = 0;
        aux = 0;
      } else {
        const lenSq: number =
          kind === 2 || along >= 0 ? dx * dx + dy * dy + dz * dz : 0;
        let insideCone: boolean = false;
        let len: number = 0;
        if (lenSq > 0) {
          if (kind === 2) {
            len = Math.sqrt(lenSq);
            insideCone = true;
          } else {
            if (lenSq < 1e290 && lenSq > 1e-290) {
              const cosSq: number =
                bearing.cosineSq !== undefined
                  ? bearing.cosineSq
                  : cosine * cosine;
              if (along * along >= cosSq * lenSq) {
                len = Math.sqrt(lenSq);
                insideCone = true;
              }
            } else {
              len = Math.sqrt(lenSq);
              if (along >= cosine * len) insideCone = true;
            }
          }
        }
        if (insideCone) {
          value = len;
          mode = 1;
          aux = len;
        } else if (nx === 0 && ny === 1 && nz === 0 && dy - along === 0) {
          // The horizontal components can change only in the sign of zero.
          const side: number = Math.sqrt(dx * dx + dz * dz);
          value = cosine * along + sine * side;
          mode = 3;
          aux = side;
        } else {
          // A winning cone side needs this same tangential direction.
          dx -= along * nx;
          dy -= along * ny;
          dz -= along * nz;
          const side: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
          value = cosine * along + sine * side;
          mode = 2;
          aux = side;
        }
      }
      if (value > best) {
        best = value;
        bestIdx = index;
        bestDx = dx;
        bestDy = dy;
        bestDz = dz;
        bestAlong = along;
        bestNx = nx;
        bestNy = ny;
        bestNz = nz;
        bestMode = mode;
        bestAux = aux;
      }
    }
    entering = bestIdx;
    if (bestIdx >= 0) {
      if (bestMode === 0) {
        const sign: number = bestAlong < 0 ? -1 : 1;
        force[0] = sign * bestNx;
        force[1] = sign * bestNy;
        force[2] = sign * bestNz;
      } else if (bestMode === 1) {
        force[0] = bestDx / bestAux;
        force[1] = bestDy / bestAux;
        force[2] = bestDz / bestAux;
      } else {
        if (bestMode === 3) {
          // Restore the winning tangent with the original signed zeros.
          bestDx -= bestAlong * bestNx;
          bestDy -= bestAlong * bestNy;
          bestDz -= bestAlong * bestNz;
        }
        const { tangent, cosine, sine } = bearings[bestIdx]!;
        const share: number = bestAux > 0 ? sine / bestAux : 0;
        const rest: number = bestAux > 0 ? 0 : sine;
        force[0] = cosine * bestNx + share * bestDx + rest * tangent.x;
        force[1] = cosine * bestNy + share * bestDy + rest * tangent.y;
        force[2] = cosine * bestNz + share * bestDz + rest * tangent.z;
      }
    }
    return best;
  }

  /** Express the entering force in the basis. */
  function weigh(): void {
    const { arm } = bearings[entering]!;
    const x: number = force[0]!;
    const y: number = force[1]!;
    const z: number = force[2]!;
    const momentX: number = arm.y * z - arm.z * y;
    const momentY: number = arm.z * x - arm.x * z;
    const momentZ: number = arm.x * y - arm.y * x;
    column[0] = x;
    column[1] = y;
    column[2] = z;
    column[3] = (momentX * pushX + momentY * pushY + momentZ * pushZ) / extent;
    place[0] = momentZ;
    place[1] = -momentX;
    const b0: number = column[piv[0]!]!;
    const b1: number = column[piv[1]!]!;
    const b2: number = column[piv[2]!]!;
    const b3: number = column[piv[3]!]!;
    const y0: number = b0;
    const y1: number = b1 - lu[4]! * y0;
    const y2: number = b2 - lu[8]! * y0 - lu[9]! * y1;
    const y3: number = b3 - lu[12]! * y0 - lu[13]! * y1 - lu[14]! * y2;
    const x3: number = y3 / lu[15]!;
    const x2: number = (y2 - lu[11]! * x3) / lu[10]!;
    const x1: number = (y1 - lu[6]! * x2 - lu[7]! * x3) / lu[5]!;
    const x0: number = (y0 - lu[1]! * x1 - lu[2]! * x2 - lu[3]! * x3) / lu[0]!;
    trade[0] = x0;
    trade[1] = x1;
    trade[2] = x2;
    trade[3] = x3;
  }

  /** Whether one basic force runs out before another as the entering one grows. */
  function precedes(row: number, other: number, gap: number): boolean {
    if (Math.abs(gap) > ROUNDING) return gap < 0;
    const trRow: number = trade[row]!;
    const trOther: number = trade[other]!;
    const rowOff: number = row * ROWS;
    const otherOff: number = other * ROWS;
    for (let i: number = 0; i < ROWS; ++i) {
      const step: number =
        order[rowOff + i]! / trRow - order[otherOff + i]! / trOther;
      if (Math.abs(step) > ROUNDING) return step < 0;
    }
    return false;
  }

  /**
   * Put the entering force into the basis in the place of another.
   *
   * @returns False where the forces would be too parallel to be told apart, and
   *   the basis stays as it is.
   */
  function exchange(leaving: number, leavingRatio?: number): boolean {
    pricedX = undefined;
    if (leaving === 3 && prefixValid) {
      // The last pivot can be tested before touching the accepted basis.
      if (!factorLastColumn(column, lu, piv)) return false;
      basis[3] = column[0]!;
      basis[7] = column[1]!;
      basis[11] = column[2]!;
      basis[15] = column[3]!;
    } else {
      // A rejected exchange must leave the next trial all four old entries.
      const old0: number = basis[leaving]!;
      const old1: number = basis[4 + leaving]!;
      const old2: number = basis[8 + leaving]!;
      const old3: number = basis[12 + leaving]!;
      let accepted: boolean = false;
      try {
        basis[leaving] = column[0]!;
        basis[4 + leaving] = column[1]!;
        basis[8 + leaving] = column[2]!;
        basis[12 + leaving] = column[3]!;
        accepted = factor4x4(basis, trialLu, trialPiv);
      } finally {
        if (!accepted) {
          basis[leaving] = old0;
          basis[4 + leaving] = old1;
          basis[8 + leaving] = old2;
          basis[12 + leaving] = old3;
        }
      }
      if (!accepted) return false;
      const tmpF: Float64Array = lu;
      lu = trialLu;
      trialLu = tmpF;
      const tmpP: Int32Array = piv;
      piv = trialPiv;
      trialPiv = tmpP;
      prefixValid = true;
    }
    const pivot: number = trade[leaving]!;
    const leaveShare: number = leavingRatio ?? shares[leaving]! / pivot;
    shares[leaving] = leaveShare;
    const leaveOff: number = leaving * ROWS;
    const lo0: number = order[leaveOff]! / pivot;
    const lo1: number = order[leaveOff + 1]! / pivot;
    const lo2: number = order[leaveOff + 2]! / pivot;
    const lo3: number = order[leaveOff + 3]! / pivot;
    order[leaveOff] = lo0;
    order[leaveOff + 1] = lo1;
    order[leaveOff + 2] = lo2;
    order[leaveOff + 3] = lo3;
    for (let row: number = 0; row < ROWS; ++row) {
      if (row === leaving) continue;
      const part: number = trade[row]!;
      const share: number = shares[row]! - part * leaveShare;
      shares[row] = Math.abs(share) > ROUNDING ? share : 0;
      const rowOff: number = row * ROWS;
      order[rowOff] = order[rowOff]! - part * lo0;
      order[rowOff + 1] = order[rowOff + 1]! - part * lo1;
      order[rowOff + 2] = order[rowOff + 2]! - part * lo2;
      order[rowOff + 3] = order[rowOff + 3]! - part * lo3;
    }
    owners[leaving] = entering;
    forces[3 * leaving] = force[0]!;
    forces[3 * leaving + 1] = force[1]!;
    forces[3 * leaving + 2] = force[2]!;
    places[2 * leaving] = place[0]!;
    places[2 * leaving + 1] = place[1]!;
    return true;
  }

  // A nested climb can replace other columns even if its caller catches a throw.
  let generation: number = 0;

  /**
   * Raise a goal until it is as good as asked for, or has no end.
   *
   * @param toX Weight of the place of the total force along x.
   * @param toZ Weight of that place along z.
   * @param missing Weight of the part of the demand that no contact carries.
   * @param stopLimit For reach (`missing === 0`), maximum allowed `excess * max(1, held)`;
   *   for carry (`missing !== 0`), total demand norm `whole`.
   */
  function climb(
    toX: number,
    toZ: number,
    missing: number,
    stopLimit: number,
  ): ILoadOutcome {
    if (generation < Number.MAX_SAFE_INTEGER) ++generation;
    const id: number = generation;
    const eligible: boolean =
      warm === undefined && typeof toX === "number" && typeof toZ === "number" &&
      id < Number.MAX_SAFE_INTEGER;
    let reusePrices: boolean = eligible && missing === 0 &&
      Object.is(pricedX, toX) && Object.is(pricedZ, toZ);
    pricedX = undefined;
    let mask: number = 15;
    let w0: number = 0;
    let w1: number = 0;
    let w2: number = 0;
    let w3: number = 0;
    // Each exchange writes only the leaving column. Reload its two coordinates
    // with its weight. A nested climb invalidates the whole snapshot.
    let p0x: number = 0;
    let p0z: number = 0;
    let p1x: number = 0;
    let p1z: number = 0;
    let p2x: number = 0;
    let p2z: number = 0;
    let p3x: number = 0;
    let p3z: number = 0;
    const isReach: boolean = missing === 0;
    const maxExcessOpen: number = SUPPORT_RESOLUTION * extent;
    for (let left: number = DIGITS * (bearingCount + ROWS);; --left) {
      const s0: number = shares[0]!;
      const s1: number = shares[1]!;
      const s2: number = shares[2]!;
      const s3: number = shares[3]!;
      if (mask & 1) {
        p0x = places[0]!;
        p0z = places[1]!;
        w0 = owners[0]! < 0 ? missing : toX * p0x + toZ * p0z;
      }
      if (mask & 2) {
        p1x = places[2]!;
        p1z = places[3]!;
        w1 = owners[1]! < 0 ? missing : toX * p1x + toZ * p1z;
      }
      if (mask & 4) {
        p2x = places[4]!;
        p2z = places[5]!;
        w2 = owners[2]! < 0 ? missing : toX * p2x + toZ * p2z;
      }
      if (mask & 8) {
        p3x = places[6]!;
        p3z = places[7]!;
        w3 = owners[3]! < 0 ? missing : toX * p3x + toZ * p3z;
      }
      const value: number = isReach ? 0 : w0 * s0 + w1 * s1 + w2 * s2 + w3 * s3;
      const held: number = s0 + s1 + s2 + s3;
      if (reusePrices) reusePrices = false;
      else {
        const c0: number = w0 / lu[0]!;
        const c1: number = (w1 - lu[1]! * c0) / lu[5]!;
        const c2: number = (w2 - lu[2]! * c0 - lu[6]! * c1) / lu[10]!;
        const c3: number =
          (w3 - lu[3]! * c0 - lu[7]! * c1 - lu[11]! * c2) / lu[15]!;
        const t3: number = c3;
        const t2: number = c2 - lu[14]! * t3;
        const t1: number = c1 - lu[13]! * t3 - lu[9]! * t2;
        const t0: number = c0 - lu[12]! * t3 - lu[8]! * t2 - lu[4]! * t1;
        prices[piv[0]!] = t0;
        prices[piv[1]!] = t1;
        prices[piv[2]!] = t2;
        prices[piv[3]!] = t3;
      }
      const forceX: number = prices[0]!;
      const forceY: number = prices[1]!;
      const forceZ: number = prices[2]!;
      const turn: number = prices[3]! * invExtent;
      const mmx: number = -toZ - turn * pushX;
      const mmy: number = -turn * pushY;
      const mmz: number = toX - turn * pushZ;
      const excess: number = seek(mmx, mmy, mmz, forceX, forceY, forceZ);
      const enough: boolean = isReach
        ? excess * Math.max(1, held) <= stopLimit
        : -value <= ROUNDING * stopLimit ||
          excess <= Math.max(ROUNDING, -SUPPORT_RESOLUTION * value);
      let closed: boolean = entering < 0 || left === 0 || enough;
      if (!closed) {
        weigh();
        let leaving: number = -1;
        let leavingRatio: number | undefined;
        for (let row: number = 0; row < ROWS; ++row)
          if (trade[row]! > SUPPORT_RESOLUTION) {
            if (leaving < 0) {
              leaving = row;
              continue;
            }
            const candidate: number = shares[row]! / trade[row]!;
            leavingRatio ??= shares[leaving]! / trade[leaving]!;
            if (precedes(row, leaving, candidate - leavingRatio)) {
              leaving = row;
              leavingRatio = candidate;
            }
          }
        if (leaving < 0) {
          // Contacts that squeeze without moving the place gain nothing but rounding.
          closed = excess <= maxExcessOpen;
        } else {
          if (exchange(leaving, leavingRatio)) {
            mask = eligible && generation === id ? 1 << leaving : 15;
            continue;
          }
          // A failed pivot leaves the current basis and its excess intact.
          closed = true;
        }
      }
      // Only the final basis contributes a place to the answer.
      if (eligible && isReach && generation === id) {
        pricedX = toX;
        pricedZ = toZ;
      }
      const x: number = closed
        ? s0 * p0x + s1 * p1x + s2 * p2x + s3 * p3x
        : place[0]! -
          trade[0]! * p0x -
          trade[1]! * p1x -
          trade[2]! * p2x -
          trade[3]! * p3x;
      const z: number = closed
        ? s0 * p0z + s1 * p1z + s2 * p2z + s3 * p3z
        : place[1]! -
          trade[0]! * p0z -
          trade[1]! * p1z -
          trade[2]! * p2z -
          trade[3]! * p3z;
      return {
        value: isReach ? w0 * s0 + w1 * s1 + w2 * s2 + w3 * s3 : value,
        open: !closed,
        x,
        z,
        held,
        excess,
        moment: { x: mmx, y: mmy, z: mmz },
        force: { x: forceX, y: forceY, z: forceZ },
      };
    }
  }

  /** Let contact forces of zero stand in for what no longer is missing. */
  function settle(): void {
    for (let row: number = 0; row < ROWS; ++row) {
      if (owners[row]! >= 0) continue;
      shares[row] = 0;
      for (let s: number = 0; s < 2; ++s) {
        pricedX = undefined;
        const sign: number = s === 0 ? 1 : -1;
        const w0: number = row === 0 ? sign : 0;
        const w1: number = row === 1 ? sign : 0;
        const w2: number = row === 2 ? sign : 0;
        const w3: number = row === 3 ? sign : 0;
        const c0: number = w0 / lu[0]!;
        const c1: number = (w1 - lu[1]! * c0) / lu[5]!;
        const c2: number = (w2 - lu[2]! * c0 - lu[6]! * c1) / lu[10]!;
        const c3: number =
          (w3 - lu[3]! * c0 - lu[7]! * c1 - lu[11]! * c2) / lu[15]!;
        const t3: number = c3;
        const t2: number = c2 - lu[14]! * t3;
        const t1: number = c1 - lu[13]! * t3 - lu[9]! * t2;
        const t0: number = c0 - lu[12]! * t3 - lu[8]! * t2 - lu[4]! * t1;
        prices[piv[0]!] = t0;
        prices[piv[1]!] = t1;
        prices[piv[2]!] = t2;
        prices[piv[3]!] = t3;
        const turn: number = prices[3]! * invExtent;
        const reach: number = seek(
          turn * pushX,
          turn * pushY,
          turn * pushZ,
          -prices[0]!,
          -prices[1]!,
          -prices[2]!,
        );
        // Where no contact reaches the row, the others already decide it.
        if (reach <= SUPPORT_RESOLUTION) continue;
        weigh();
        if (exchange(row)) break;
      }
    }
    order.fill(0);
    for (let row: number = 0; row < ROWS; ++row) order[row * ROWS + row] = 1;
  }

  const fineLimit: number = SUPPORT_RESOLUTION * FINER * extent;

  return {
    /**
     * Find the farthest place of the total force along a level unit direction.
     *
     * The excess counts for each unit of force, so it ends lower the more the contacts brace.
     */
    reach(x: number, z: number, excessLimit?: number): ILoadOutcome {
      return climb(
        x,
        z,
        0,
        excessLimit !== undefined ? excessLimit : fineLimit,
      );
    },

    /**
     * Carry the whole demand. The value of the outcome is minus the part left
     * missing. The search ends with nothing missing or with a proof that something
     * must. In between, a small share of the forces that were found counts as carried,
     * since their rounding grows with them.
     */
    carry(): { readonly success: boolean; readonly outcome: ILoadOutcome } {
      if (warmFeasible) {
        let x: number = 0;
        let z: number = 0;
        let held: number = 0;
        for (let row: number = 0; row < ROWS; ++row) {
          const share: number = shares[row]!;
          held += share;
          x += share * places[2 * row]!;
          z += share * places[2 * row + 1]!;
        }
        return {
          success: true,
          outcome: {
            value: 0,
            open: false,
            x,
            z,
            held,
            excess: 0,
            moment: { x: 0, y: 0, z: 0 },
            force: { x: 0, y: 0, z: 0 },
          },
        };
      }
      const whole: number =
        Math.abs(demand[0]!) +
        Math.abs(demand[1]!) +
        Math.abs(demand[2]!) +
        Math.abs(demand[3]!);
      const outcome: ILoadOutcome = climb(0, 0, -1, whole);
      const success: boolean = -outcome.value <= CARRIED * Math.max(whole, outcome.held);
      if (success) {
        settle();
        if (
          warm !== undefined &&
          owners[0]! >= 0 &&
          owners[1]! >= 0 &&
          owners[2]! >= 0 &&
          owners[3]! >= 0
        ) {
          warm.owners.set(owners);
          warm.forces.set(forces);
          warm.push[0] = push.x;
          warm.push[1] = push.y;
          warm.push[2] = push.z;
          warm.demand.set(demand);
          warm.shares.set(shares);
          warm.valid = true;
        }
      }
      return { success, outcome };
    },

    /** The present force of each contact, as shares of the vertical demand. */
    loads(): Float64Array {
      const loads: Float64Array = new Float64Array(3 * bearings.length);
      for (let row: number = 0; row < ROWS; ++row) {
        const owner: number = owners[row]!;
        if (owner >= 0) {
          const share: number = shares[row]!;
          loads[3 * owner]! += share * forces[3 * row]!;
          loads[3 * owner + 1]! += share * forces[3 * row + 1]!;
          loads[3 * owner + 2]! += share * forces[3 * row + 2]!;
        }
      }
      return loads;
    },
  };
}

/** Binary digits of a direction, so that no contact can halve its angle more often. */
const DIGITS: number = 52;

/** Share of the sum of all forces that may be left missing. A guess: far below what a friction is known to. */
const CARRIED: number = 1e-6;

/** How much finer a place is found than two places are told apart, so that one corner is not read as two. A guess. */
const FINER: number = 1 / 64;

/** Verify that a candidate warm-start unit force lies inside the current bearing's friction cone. */
function inBearingCone(
  { normal, cosine, reach }: IBearing,
  fx: number,
  fy: number,
  fz: number,
): boolean {
  const len: number = Math.sqrt(fx * fx + fy * fy + fz * fz);
  if (Math.abs(len - 1) > ROUNDING) return false;
  if (reach === "space") return true;
  const along: number = fx * normal.x + fy * normal.y + fz * normal.z;
  if (reach === "line") return Math.abs(along) >= (1 - ROUNDING) * len;
  return along >= (cosine - ROUNDING) * len;
}
