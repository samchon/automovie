import { AutoMovieGeometryMath } from "@automovie/geometry";

import { solveSpanPull } from "../cord-mechanics/solveSpanPull";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { boundLooseLinks } from "./boundLooseLinks";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { readEnd } from "./readEnd";

/**
 * Split each simple open strand at its pins. Free ends hang plumb. Between
 * pins, solve the discrete force balance or seed settling with a smooth arc.
 *
 * Returns a state with updated `places` when any strand was solved analytically,
 * or the input `state` unchanged otherwise.
 */
export function solveCatenaryRest(
  one: ILooseCase,
  state: ILooseState,
  status?: { exact: boolean },
  math: Pick<typeof AutoMovieGeometryMath, "exp" | "log"> = AutoMovieGeometryMath,
): ILooseState {
  if (status) status.exact = false;
  const { cords, strung, solids, holds, bends, curls, laws, pushes, pieces, lengths, ties, props: { gravity, interval } } = one;
  if (cords.length === 0) return state;
  const gMag: number = AutoMovieGeometryMath.hypot(gravity.x, gravity.y, gravity.z);
  if (gMag === 0) return state;
  const dx: number = gravity.x / gMag;
  const dy: number = gravity.y / gMag;
  const dz: number = gravity.z / gMag;

  // Decide eligibility per cord/strand instead of bailing globally when unrelated
  // rigids, sheets, laws, bends, curls, or non-cord holds share the same scene.
  const blockedMatters: Set<number> = new Set();
  for (const law of laws)
    for (const matter of law.matters) blockedMatters.add(matter);
  for (const { cord } of one.guides) blockedMatters.add(cord);

  const blockedPoints: Set<number> = new Set();
  for (const [a, b, c] of bends) {
    blockedPoints.add(a);
    blockedPoints.add(b);
    blockedPoints.add(c);
  }
  for (const { points } of curls) {
    blockedPoints.add(points[0]);
    blockedPoints.add(points[1]);
    blockedPoints.add(points[2]);
  }
  for (const { at } of pushes)
    for (const pt of at.points) if (pt < strung) blockedPoints.add(pt);

  const tiedSet: Set<number> = new Set(ties.map(({ point }) => point));
  const heldTargets: Map<number, { readonly place: readonly [number, number, number]; readonly arm: number }> = new Map();
  if (holds.length > 0) {
    const second: number = interval.start;
    for (const hold of holds) {
      const aCord: boolean = hold.a.points.some((pt) => pt < strung);
      const bCord: boolean = hold.b.points.some((pt) => pt < strung);
      const overCord: boolean =
        hold.over?.some((end) => end.points.some((pt) => pt < strung)) ?? false;
      if (!aCord && !bCord && !overCord) continue;

      const blockAllCordPoints = (): void => {
        for (const pt of hold.a.points) if (pt < strung) blockedPoints.add(pt);
        for (const pt of hold.b.points) if (pt < strung) blockedPoints.add(pt);
        if (hold.over)
          for (const end of hold.over)
            for (const pt of end.points) if (pt < strung) blockedPoints.add(pt);
      };

      if (
        hold.over !== undefined ||
        hold.turns ||
        hold.rows.length > 0 ||
        hold.directions.length !== 9 ||
        second < hold.during.start ||
        second >= hold.during.end ||
        (hold.closes ?? 0) > 0
      ) {
        blockAllCordPoints();
        continue;
      }
      const [looseEnd, firmEnd] = hold.a.points.length > 0
        ? [hold.a, hold.b]
        : [hold.b, hold.a];
      if (
        firmEnd.points.length > 0 ||
        firmEnd.rigid >= 0 ||
        looseEnd.points.length !== 1 ||
        looseEnd.along !== undefined
      ) {
        blockAllCordPoints();
        continue;
      }
      const point: number = looseEnd.points[0]!;
      const { place } = readEnd(
        one,
        firmEnd,
        state.places,
        state.rigids,
        second,
      );
      const offset = looseEnd.site?.offset;
      const arm: number = offset
        ? AutoMovieGeometryMath.hypot(offset.x, offset.y, offset.z)
        : 0;
      if (tiedSet.has(point)) {
        // A second prescription at the same vertex must be reconciled
        // by the constraints, even if the two nominal targets agree.
        blockedPoints.add(point);
        continue;
      }
      heldTargets.set(point, {
        place: [place[0] + arm * dx, place[1] + arm * dy, place[2] + arm * dz],
        arm,
      });
      tiedSet.add(point);
    }
  }
  if (tiedSet.size === 0) return state;

  const solidBoxes: Float64Array | null =
    solids.length > 0
      ? boundLooseLinks(one, state.places, state.rigids, interval.start)
      : null;

  let places: Float64Array | null = null;
  let totalStrands: number = 0;
  let solvedStrands: number = 0;
  let exactDiscrete: boolean =
    one.meshes === null &&
    one.rigids.length === 0 &&
    one.guides.length === 0 &&
    solids.length === 0 &&
    bends.length === 0 &&
    curls.length === 0 &&
    laws.length === 0 &&
    pushes.length === 0 &&
    blockedMatters.size === 0 &&
    blockedPoints.size === 0 &&
    !one.props.strands?.length && !one.props.supports?.length;
  for (let cordIndex: number = 0; cordIndex < cords.length; ++cordIndex) {
    const cord = cords[cordIndex]!;
    totalStrands += cord.strands.length;
    if (cord.cord.stretch !== null || cord.cord.closed) exactDiscrete = false;
    if (cord.cord.closed || blockedMatters.has(cordIndex)) continue;
    // Build strand adjacency from piece edges.
    const adj: Map<number, { readonly to: number; readonly len: number }[]> = new Map();
    for (let p: number = cord.start; p < cord.start + cord.pieces; ++p) {
      const a: number = pieces[2 * p]!;
      const b: number = pieces[2 * p + 1]!;
      const len: number = p < state.lengths.length ? state.lengths[p]! : lengths[p]!;
      if (!adj.has(a)) adj.set(a, []);
      if (!adj.has(b)) adj.set(b, []);
      adj.get(a)!.push({ to: b, len });
      adj.get(b)!.push({ to: a, len });
    }
    const legs: { chain: number[]; segLengths: number[] }[] = [];
    for (const strand of cord.strands) {
      if (strand.length < 2) continue;
      if (strand.some((pt) => blockedPoints.has(pt))) continue;
      // Verify simple open chain: every vertex has degree <= 2, exactly two degree-1 endpoints.
      const endpoints: number[] = [];
      let simple: boolean = true;
      for (const pt of strand) {
        const deg: number = adj.get(pt)?.length ?? 0;
        if (deg === 1) endpoints.push(pt);
        else if (deg !== 2) {
          simple = false;
          break;
        }
      }
      if (!simple || endpoints.length !== 2) continue;
      if (!strand.some((pt) => tiedSet.has(pt))) continue;
      if (strand.some((pt) => (heldTargets.get(pt)?.arm ?? 0) > 0 && !endpoints.includes(pt)))
        continue;
      // A pin bears the difference of the two tensions. No unknown force
      // passes it. Include it in both legs, and each edge in just one.
      let curr: number = endpoints[0]!;
      let prev: number = -1;
      let chain: number[] = [curr];
      let segLengths: number[] = [];
      for (let i = 1; i < strand.length; ++i) {
        const nextEdge = adj.get(curr)!.find((edge) => edge.to !== prev);
        if (!nextEdge) break;
        segLengths.push(nextEdge.len);
        prev = curr;
        curr = nextEdge.to;
        chain.push(curr);
        if (!tiedSet.has(curr) && i < strand.length - 1) continue;
        if (!tiedSet.has(chain[0]!)) {
          chain.reverse();
          segLengths.reverse();
        }
        legs.push({ chain, segLengths });
        if (i < strand.length - 1) {
          ++totalStrands;
          chain = [curr];
          segLengths = [];
        }
      }
    }
    for (const { chain, segLengths } of legs) {
      const startPt: number = chain[0]!;
      const endPt: number = chain[chain.length - 1]!;
      const pinned: boolean = tiedSet.has(endPt);
      const target0 = heldTargets.get(startPt);
      const target1 = pinned ? heldTargets.get(endPt) : undefined;
      // An offset arm only aligns along gravity for a single free-hanging endpoint; skip 2-end catenaries with nonzero arm.
      if (
        pinned &&
        ((target0 !== undefined && target0.arm > 0) ||
          (target1 !== undefined && target1.arm > 0))
      )
        continue;
      places ??= state.places.slice();
      if (target0) {
        places[3 * startPt] = target0.place[0];
        places[3 * startPt + 1] = target0.place[1];
        places[3 * startPt + 2] = target0.place[2];
      }
      if (target1) {
        places[3 * endPt] = target1.place[0];
        places[3 * endPt + 1] = target1.place[1];
        places[3 * endPt + 2] = target1.place[2];
      }
      const x0: number = places[3 * startPt]!;
      const y0: number = places[3 * startPt + 1]!;
      const z0: number = places[3 * startPt + 2]!;

      if (!pinned) {
        // Exact plumb line along gravity direction.
        let cum: number = 0;
        for (let i: number = 1; i < chain.length; ++i) {
          cum += segLengths[i - 1]!;
          const pt: number = chain[i]!;
          places[3 * pt] = x0 + cum * dx;
          places[3 * pt + 1] = y0 + cum * dy;
          places[3 * pt + 2] = z0 + cum * dz;
        }
        ++solvedStrands;
        continue;
      }

      // Two fixed endpoints constrain the whole length of this leg.
      const x1: number = places[3 * endPt]!;
      const y1: number = places[3 * endPt + 1]!;
      const z1: number = places[3 * endPt + 2]!;
      const rx: number = x1 - x0;
      const ry: number = y1 - y0;
      const rz: number = z1 - z0;
      const spanDist: number = AutoMovieGeometryMath.hypot(rx, ry, rz);
      let totalLen: number = 0;
      for (let i: number = 0; i < segLengths.length; ++i)
        totalLen += segLengths[i]!;
      // Derive slack and vertical-alignment floors from the caller's distance tolerance.
      const slackFloor: number = Math.min(1e-6, 1e-3 * one.distance);
      if (chain.length === 2) {
        if (Math.abs(totalLen - spanDist) <= slackFloor) ++solvedStrands;
        continue;
      }
      if (totalLen <= spanDist + slackFloor) continue;

      // Two fixed endpoints with exactly 2 links: exact closed-form discrete triangle equilibrium
      // (avoids continuum-catenary sag error on taut 2-link V-shapes with zero exp/log calls).
      if (chain.length === 3 && spanDist > 0) {
        const l1: number = segLengths[0]!;
        const l2: number = segLengths[1]!;
        if (l1 + l2 > spanDist + slackFloor && Math.abs(l1 - l2) < spanDist) {
          const cx: number = rx / spanDist;
          const cy: number = ry / spanDist;
          const cz: number = rz / spanDist;
          const dDotC: number = dx * cx + dy * cy + dz * cz;
          const px: number = dx - dDotC * cx;
          const py: number = dy - dDotC * cy;
          const pz: number = dz - dDotC * cz;
          const pMag: number = AutoMovieGeometryMath.hypot(px, py, pz);
          const along: number = (l1 * l1 - l2 * l2 + spanDist * spanDist) / (2 * spanDist);
          const drop: number = Math.sqrt(Math.max(0, l1 * l1 - along * along));
          const midPt: number = chain[1]!;
          // Both tensions must pull inward horizontally.
          const across: number = along * pMag - drop * dDotC;
          if (pMag > 0 && across >= 0 && across <= spanDist * pMag) {
            const nx: number = px / pMag;
            const ny: number = py / pMag;
            const nz: number = pz / pMag;
            places[3 * midPt] = x0 + along * cx + drop * nx;
            places[3 * midPt + 1] = y0 + along * cy + drop * ny;
            places[3 * midPt + 2] = z0 + along * cz + drop * nz;
            ++solvedStrands;
            continue;
          }
        }
      }

      // Vertical displacement along `up = -down`.
      const upX: number = -dx;
      const upY: number = -dy;
      const upZ: number = -dz;
      const deltaY: number = rx * upX + ry * upY + rz * upZ;
      const hx: number = rx - deltaY * upX;
      const hy: number = ry - deltaY * upY;
      const hz: number = rz - deltaY * upZ;
      const dh: number = AutoMovieGeometryMath.hypot(hx, hy, hz);
      if (dh <= Math.min(1e-9, 1e-6 * one.distance)) {
        // Vertically aligned pins: hangs straight down then straight up.
        const downDist: number = 0.5 * (totalLen - deltaY);
        let cum: number = 0;
        for (let i: number = 1; i < chain.length - 1; ++i) {
          cum += segLengths[i - 1]!;
          const depth: number = cum <= downDist ? cum : 2 * downDist - cum;
          const pt: number = chain[i]!;
          places[3 * pt] = x0 + depth * dx;
          places[3 * pt + 1] = y0 + depth * dy;
          places[3 * pt + 2] = z0 + depth * dz;
        }
        continue;
      }

      const ux: number = hx / dh;
      const uy: number = hy / dh;
      const uz: number = hz / dh;
      if (status && exactDiscrete && chain.length > 3) {
        // Two normalized rows and two seven-number Newton work rows.
        const release = one.work?.reserve((2 * segLengths.length + 14) * Float64Array.BYTES_PER_ELEMENT);
        try {
          if (balanceLeg(
            chain, segLengths, one, places, totalLen, dh, deltaY,
            ux, uy, uz, upX, upY, upZ, slackFloor,
          )) {
            ++solvedStrands;
            continue;
          }
        } finally {
          release?.();
        }
      }

      // Squaring the cord length can overflow before the vertical part is removed.
      const square = totalLen * totalLen;
      if (square === Infinity) continue;
      const rad: number = Math.sqrt(Math.max(0, square - deltaY * deltaY));
      const targetRatio: number = rad / dh;
      if (targetRatio <= 1 + 1e-12) continue;
      // The Newton correction alone can be small at a steep root. Also
      // require the projected arc length dh * sinh(z) / z to agree in metres.
      // This continuum solution only seeds the discrete settling solve.
      const excess: number = targetRatio - 1;
      let z: number;
      if (targetRatio < 3) {
        z = Math.sqrt((6 * excess) / (1 + 0.3 * excess));
      } else {
        const ln2r: number = math.log(2 * targetRatio);
        z = ln2r + math.log(ln2r);
      }
      let low: number = 0;
      let high: number = 0;
      let expZ: number = 0;
      let invZ: number = 0;
      let converged = false;
      for (let iter: number = 0; iter < 12; ++iter) {
        expZ = math.exp(z);
        invZ = 1 / expZ;
        const sinhIter: number = 0.5 * (expZ - invZ);
        const f: number = sinhIter - targetRatio * z;
        const df: number = 0.5 * (expZ + invZ) - targetRatio;
        if (df > 0 && 0.5 * totalLen * Math.abs(f / df) <= 0.01 * one.distance &&
          Math.abs((dh / z) * f) <= 0.01 * one.distance) {
          converged = true;
          break;
        }
        if (f < 0) low = z;
        else high = z;
        const cand: number = df > 0 ? z - f / df : 0;
        if (cand > low && (high === 0 || cand < high)) {
          z = cand;
        } else {
          if (high === 0) {
            high = Math.max(z * 2, 1);
            while (sinhWith(math.exp, high) < targetRatio * high && high < 700) high *= 2;
          }
          z = 0.5 * (low + high);
        }
      }
      if (!converged) continue;
      const aParam: number = dh / (2 * z);
      if (aParam <= 0 || Math.abs(deltaY) >= totalLen) continue;
      const tParam: number = deltaY === 0
        ? 0
        : 0.5 * math.log((totalLen + deltaY) / (totalLen - deltaY));
      const xm: number = 0.5 * dh - aParam * tParam;
      // Scaling the horizontal offset can overflow near a vertical span.
      if (AutoMovieGeometryMath.overflowsBinary64(xm)) continue;
      const sinhZ: number = 0.5 * (expZ - invZ);
      const coshZ: number = 0.5 * (expZ + invZ);
      // Level pins have xm = dh / 2 = a * z, so exp(-xm / a) = invZ and cosh0 = coshZ with 0 extra exp/log calls.
      const exp0: number = deltaY === 0 ? invZ : math.exp(-xm / aParam);
      const inv0: number = deltaY === 0 ? expZ : 1 / exp0;
      // Analytic identity `a * sinh(t - z) = 0.5 * (deltaY * coth(z) - totalLen)` keeps symmetric pins exact.
      const s0: number = deltaY === 0
        ? -0.5 * totalLen
        : sinhZ > 0
          ? 0.5 * ((deltaY * coshZ) / sinhZ - totalLen)
          : aParam * 0.5 * (exp0 - inv0);
      const cosh0: number = deltaY === 0 ? coshZ : 0.5 * (exp0 + inv0);
      // The hyperbolic functions can overflow before the heights are subtracted.
      if (AutoMovieGeometryMath.overflowsBinary64(s0) || cosh0 === Infinity) continue;

      const nextCoords: Float64Array = new Float64Array(3 * (chain.length - 2));
      let inReach: boolean = true;
      let cum: number = 0;
      for (let i: number = 1; i < chain.length - 1; ++i) {
        cum += segLengths[i - 1]!;
        const v: number = (s0 + cum) / aParam;
        const h: number = AutoMovieGeometryMath.hypot(v, 1);
        // Branch on sign of v to prevent catastrophic cancellation when v << -1.
        const asinhV: number =
          v >= 0 ? math.log(v + h) : -math.log(-v + h);
        const xi: number = xm + aParam * asinhV;
        // cosh(asinh(v)) = sqrt(v^2 + 1) = h avoids two exp() calls per interior point.
        const yi: number = aParam * (h - cosh0);
        // The offset from a very steep catenary can overflow.
        if (AutoMovieGeometryMath.overflowsBinary64(xi) || AutoMovieGeometryMath.overflowsBinary64(yi)) {
          inReach = false;
          break;
        }
        const px: number = x0 + xi * ux + yi * upX;
        const py: number = y0 + xi * uy + yi * upY;
        const pz: number = z0 + xi * uz + yi * upZ;
        // Translation by the first endpoint can overflow the world coordinates.
        if (
          AutoMovieGeometryMath.overflowsBinary64(px) ||
          AutoMovieGeometryMath.overflowsBinary64(py) ||
          AutoMovieGeometryMath.overflowsBinary64(pz)
        ) {
          inReach = false;
          break;
        }
        const slot: number = 3 * (i - 1);
        nextCoords[slot] = px;
        nextCoords[slot + 1] = py;
        nextCoords[slot + 2] = pz;
      }
      if (!inReach) continue;
      for (let i: number = 1; i < chain.length - 1; ++i) {
        const pt: number = chain[i]!;
        const slot: number = 3 * (i - 1);
        places[3 * pt] = nextCoords[slot]!;
        places[3 * pt + 1] = nextCoords[slot + 1]!;
        places[3 * pt + 2] = nextCoords[slot + 2]!;
      }
      // A continuum catenary on N >= 3 discrete links differs from the discrete polygon equilibrium
      // by O(h^2 / (8a)) even when chord residuals are small; keep it as a warm start for settling.
      exactDiscrete = false;
      ++solvedStrands;
    }
  }
  if (!places) return state;
  // Never warm-start a cord into or near a solid; let comeToRest drape it instead.
  if (solidBoxes !== null) {
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    const cordCoords: number = 3 * strung;
    for (let k: number = 0; k < cordCoords; k += 3) {
      const px: number = places[k]!;
      const py: number = places[k + 1]!;
      const pz: number = places[k + 2]!;
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (pz < minZ) minZ = pz;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
      if (pz > maxZ) maxZ = pz;
    }
    let pad: number = one.distance;
    for (const cord of cords) if (cord.radius > pad) pad = cord.radius;
    for (let s: number = 0; s < solids.length; ++s) {
      const at: number = 6 * s;
      if (
        maxX + pad >= solidBoxes[at]! &&
        minX - pad <= solidBoxes[at + 3]! &&
        maxY + pad >= solidBoxes[at + 1]! &&
        minY - pad <= solidBoxes[at + 4]! &&
        maxZ + pad >= solidBoxes[at + 2]! &&
        minZ - pad <= solidBoxes[at + 5]!
      ) {
        // The space between independent cords is empty. Only refine the combined
        // box if it would cost a start, and leave possible interactions to settling.
        if (cords.length < 2 || holds.length || one.props.contacts.length)
          return state;
        const boxes = new Float64Array(6 * cords.length);
        for (const [index, { first, count }] of cords.entries())
          for (let axis: number = 0; axis < 3; ++axis) {
            let low: number = Infinity;
            let high: number = -Infinity;
            for (let point: number = first; point < first + count; ++point) {
              const value: number = places[3 * point + axis]!;
              low = Math.min(low, value);
              high = Math.max(high, value);
            }
            boxes[6 * index + axis] = low - pad;
            boxes[6 * index + axis + 3] = high + pad;
          }
        const tree = buildBoxTree(boxes);
        for (let solid: number = s; solid < solids.length; ++solid)
          if (findBoxes(tree, boxes, solidBoxes, solid).length) return state;
        for (let cord: number = 0; cord < cords.length; ++cord)
          if (findBoxes(tree, boxes, boxes, cord, cord + 1).length)
            return state;
        break;
      }
    }
  }
  if (status && exactDiscrete && totalStrands > 0 && solvedStrands === totalStrands)
    status.exact = true;
  return { ...state, places, before: places, rest: places };
}

function sinhWith(exp: (x: number) => number, x: number): number {
  const e: number = exp(x);
  return 0.5 * (e - 1 / e);
}

/**
 * Use the same tension equations as a loaded span. The assembled masses
 * already include the weights of carried loads. A pin supports its own
 * mass, so only the interior masses enter the normalized force differences.
 */
function balanceLeg(
  chain: readonly number[],
  lengths: readonly number[],
  { masses, work, distance }: ILooseCase,
  places: Float64Array,
  length: number,
  width: number,
  rise: number,
  ux: number,
  uy: number,
  uz: number,
  upX: number,
  upY: number,
  upZ: number,
  tolerance: number,
): boolean {
  const count: number = lengths.length;
  const sums = new Float64Array(count);
  work?.debit("operations", count - 1);
  for (let i = 1; i < count; ++i) {
    const mass = masses[chain[i]!]!;
    if (!(mass > 0)) return false;
    sums[i] = sums[i - 1]! + mass;
  }
  const total = sums[count - 1]!;
  if (!(total > 0 && total < Infinity && length < Infinity)) return false;
  for (let i = 1; i < count; ++i) sums[i] /= total;
  const shares = Float64Array.from(lengths, (value) => value / length);
  const pull = solveSpanPull(shares, sums, 0, width / length, rise / length);
  if (pull.type !== "pull" || !pull.settles || !(pull.level > 0)) return false;
  const residual = length * pull.miss;
  if (!(residual <= tolerance)) return false;

  // The trial and exact tensions differ by one vector for every piece.
  // Its dot product with the endpoint error equals the sum of squared
  // direction errors weighted by length times half the two tension norms.
  // Projecting the exact chain on its first tension t gives at least
  // 1 - 2 / |t|² of its length, since all load offsets are at most one.
  const round = 16 * Number.EPSILON * count * length;
  const slack = length - AutoMovieGeometryMath.hypot(width, rise) - round;
  if (!(slack > 0)) return false;
  const change = Math.sqrt(2 * length / slack) + AutoMovieGeometryMath.hypot(pull.level, pull.up);
  let trace = 0;
  work?.debit("operations", count);
  for (let i = 0; i < count; ++i) {
    const tension = AutoMovieGeometryMath.hypot(pull.level, pull.up + sums[i]!);
    trace += lengths[i]! / tension;
    shares[i] = tension;
  }
  // Apply Cauchy-Schwarz to each prefix. Reserve room for translating
  // the polygon back to the world coordinates of the first pin.
  const origin = 3 * chain[0]!;
  const x = places[origin]!, y = places[origin + 1]!, z = places[origin + 2]!;
  const scale = Math.max(Math.abs(x), Math.abs(y), Math.abs(z), length);
  const miss = Math.sqrt(2 * change * (residual + round) * trace);
  if (!(miss <= distance / 2 && round + 16 * Number.EPSILON * scale <= distance / 2)) return false;
  let along = 0;
  let height = 0;
  work?.debit("operations", count - 1);
  for (let i = 0; i < count - 1; ++i) {
    along += lengths[i]! * (pull.level / shares[i]!);
    height += lengths[i]! * ((pull.up + sums[i]!) / shares[i]!);
    const at = 3 * chain[i + 1]!;
    places[at] = x + along * ux + height * upX;
    places[at + 1] = y + along * uy + height * upY;
    places[at + 2] = z + along * uz + height * upZ;
  }
  return true;
}
