import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";

import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import { STATE } from "../free-flight/STATE";
import { boundTurned } from "../influence/boundTurned";
import { upperFrameProduct } from "../surface-gap/upperFrameProduct";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseResponse } from "./ILooseResponse";
import { boundPairReaction } from "./boundPairReaction";
import { checkCurvePieces } from "./checkCurvePieces";
import { responseFrame } from "./responseFrame";
import { withLooseWorkspace } from "./withLooseWorkspace";

/**
 * Bound a passive rigid response against the stored curves through the end of the request.
 *
 * With E the square root of twice the kinetic and recoverable energy
 * in the translating frame of the supports, gravity supplies
 * at most E times |g| sqrt(total mass) watts. For a wrench on one body,
 * divide the force by the square root of its mass and the moment about the
 * centre by the square root of its least inertia. Their sum bounds the rate
 * of E by Cauchy-Schwarz. The same bound for a push follows from the triangle
 * inequality on momentum in the inverse mass metric. A stationary constraint supplies
 * no power, sliding removes energy and a plastic impact cannot increase it.
 * Integrate E even across changes of active set. Any one body may receive
 * the entire energy. This costs sharpness but needs no impulse derivative.
 *
 * @param impulse Receive the bound on a pair's net impulse over any
 *   interval of reaction where it separates a free group from the rest.
 * @returns The largest fraction of a position or rotation tolerance, or
 *   infinity when the work or the fitted motion cannot be bounded.
 */
export function boundLooseResponse(
  one: ILooseCase,
  { second, states, span, drift, unloaded, independentMesh }: ILooseResponse,
  pieces: readonly IAutoMovieResolvedPieces[],
  impulse?: (limit: ReturnType<typeof boundPairReaction>) => void,
): number {
  const { props, rigids, work } = one;
  const { end } = props.interval;
  if (span.end < end || (!independentMesh && (one.matters.length || props.supports?.length)) ||
      one.joints.length || one.holds.length || props.strands?.length || props.changes.length ||
      one.drives.length || one.shifts.length) return Infinity;
  const frame = responseFrame(one, span.meets, second, end);
  if (!frame) return Infinity;
  const { velocity } = frame;
  // Separate rebounds may share a prescribed support. Only another path
  // through a responding body couples their compression and release.
  let multiplicity: Map<number, number> | undefined;
  function independent(first: number, second: number): boolean {
    if (span.meets.length === 1) return true;
    if (!multiplicity) {
      multiplicity = new Map();
      for (const { a, b } of span.meets) {
        work?.debit("operations");
        const i = one.solids[a]!.rigid;
        const j = one.solids[b]!.rigid;
        multiplicity.set(i, (multiplicity.get(i) ?? 0) + 1);
        if (j >= 0) multiplicity.set(j, (multiplicity.get(j) ?? 0) + 1);
      }
    }
    return multiplicity.get(first) === 1 && (second < 0 || multiplicity.get(second) === 1);
  }
  for (const { rule, a, b } of span.meets) {
    work?.debit("operations");
    if (rule.kind !== "meets" || (rule.still !== null && !(rule.still === 1 && one.solids[b].rigid < 0)) ||
        rule.restitution < 0 || rule.restitution > 1 ||
        rule.friction < 0 || rule.sliding < 0 || rule.rolling < 0 || rule.layers.length) return Infinity;
    // A single normal avoids an indeterminate split of work over a patch.
    // The integral of the compression law is nonnegative and starts at
    // zero only if the preceding flight excluded contact under this law.
    const compliant = rule.give !== null || rule.sides?.some((side) => side.compliance !== 0);
    if (compliant || rule.restitution > 0) {
      if (rule.friction || rule.sliding || rule.rolling || !independent(one.solids[a].rigid, one.solids[b].rigid) ||
          rule.sides?.some((side) => side.compliance < 0 || side.most < 0 || (side.damping ?? 0) < 0) ||
          (compliant && (!unloaded || rule.give === null || rule.give <= 0))) return Infinity;
      const left = one.solids[a].solid.kind, right = one.solids[b].solid.kind;
      if (!(left === "sphere" && (right === "sphere" || right === "box")) &&
          !(right === "sphere" && left === "box")) return Infinity;
    }
  }

  return withLooseWorkspace(work, (workspace) => {
    workspace?.doubles(15 + 2 * rigids.length);
    const shape = new Float64Array(15);
    const least = new Float64Array(rigids.length);
    const offset = new Float64Array(rigids.length);
    let mass: number = 0;
    let twice: number = 0;
    for (const [i, body] of rigids.entries()) {
      work?.debit("operations");
      if (!body.shape.firm || !(body.mass > 0) || body.watch || body.link !== 0) return Infinity;
      body.shape.read(second, shape);
      if (shape[12] !== 0 || shape[13] !== 0 || shape[14] !== 0) return Infinity;
      offset[i] = upperHypot3(shape[0], shape[1], shape[2]);
      // Row sums of a symmetric inertia enclose all principal moments.
      let low: number = Infinity;
      let high: number = 0;
      for (let k = 0; k < 3; ++k) {
        const side = upperSum(Math.abs(shape[9 + (k + 1) % 3]), Math.abs(shape[9 + (k + 2) % 3]));
        low = Math.min(low, lowerSum(shape[6 + k], -side));
        high = Math.max(high, upperSum(shape[6 + k], side));
      }
      if (!(low > 0)) return Infinity;
      least[i] = low;
      const at: number = i * STATE;
      const gap = drift.get(i)?.gap;
      const linear = upperHypot3(difference(states[at + 7], velocity[0]),
        difference(states[at + 8], velocity[1]), difference(states[at + 9], velocity[2]));
      const speed = upperSum(upperSum(linear, frame.speed), gap?.speed ?? 0);
      const spin = upperSum(upperHypot3(states[at + 10], states[at + 11], states[at + 12]), gap?.turning ?? 0);
      mass = upperSum(mass, body.mass);
      twice = upperSum(twice, upperSum(upperProduct(body.mass, upperProduct(speed, speed)),
        upperProduct(high, upperProduct(spin, spin))));
    }
    const { x, y, z } = props.gravity;
    const duration = upperSum(end, -second);
    let gain = upperProduct(upperSum(upperHypot3(x, y, z), frame.acceleration), root(mass));
    let initial = root(twice);
    for (const law of props.laws) {
      work?.debit("operations");
      if (law.during.start >= end) continue;
      if (law.type === "impulse" ? law.during.start < second : law.during.end <= second) continue;
      if (law.type !== "force" && law.type !== "impulse" && law.type !== "field") return Infinity;
      const size = magnitude(law.size, law.type === "impulse" ? law.during.start : Math.max(second, law.during.start));
      if (size === 0) continue;
      if (law.type === "field") {
        if (law.central !== 0) return Infinity;
        // Every affected link is no heavier in total than all bodies.
        if (law.even) gain = upperSum(gain, upperProduct(size, upperProduct(boundTurned(law.even), root(mass))));
        continue;
      }
      const point = law.at;
      if (point.type !== "link" || point.link !== 0) return Infinity;
      const index = rigids.findIndex((body) => body.body === point.body);
      if (index < 0) return Infinity;
      const force = boundTurned(law.type === "force" ? law.force : law.impulse);
      const arm = upperSum(offset[index], boundTurned(point.at.position));
      const torque = upperSum(law.moment ? boundTurned(law.moment) : 0, upperProduct(force, arm));
      const change = upperProduct(size, upperSum(
        upperProduct(force, root(upperDiv(1, rigids[index].mass))),
        upperProduct(torque, root(upperDiv(1, least[index]))),
      ));
      // Charging the whole impulse at the transition also covers a later hit.
      if (law.type === "impulse") initial = upperSum(initial, change);
      else gain = upperSum(gain, change);
    }
    const added = upperProduct(duration, gain);
    const mean = upperSum(initial, upperProduct(added, 0.5));
    const integral = upperProduct(duration, mean);
    if (impulse && span.meets.length && initial < Infinity && added < Infinity) {
      // On a body with one reaction, subtract the external impulse from
      // its momentum change. Both endpoint momenta are at most sqrt(m)
      // times the peak energy norm. Two reactions could cancel instead.
      const peak = upperSum(initial, added);
      const supplied = upperSum(added, upperSum(initial, -root(twice)));
      const scale = upperSum(upperProduct(2, peak), supplied);
      impulse(boundPairReaction(one, span.meets, scale));
    }
    let most = 0, largest = 0, next = 0;
    for (const [i, body] of rigids.entries()) {
      const piece = pieces[body.index];
      if (!piece?.place || !piece.attitude) return Infinity;
      const at = i * STATE;
      const gap = drift.get(i)?.gap;
      const travel = upperSum(upperProduct(integral, root(upperDiv(1, body.mass))),
        upperProduct(duration, frame.speed));
      const spin = upperProduct(integral, root(upperDiv(1, least[i])));
      const place = upperSum(upperSum(gap?.place ?? 0, travel), upperSum(offset[i], excursion(piece.place, at, false)));
      const turn = upperSum(upperSum(gap?.turn ?? 0, spin), excursion(piece.attitude, at + 3, true));
      const arm = upperSum(body.reach, offset[i]);
      const surface = upperSum(place, upperProduct(arm, turn));
      next = Math.max(next, Math.min(surface, largest));
      largest = Math.max(largest, surface);
      most = Math.max(most, upperDiv(turn, one.angle));
    }
    // A gap can change by the errors on both sides. The largest two
    // cover any pair, including a contact absent on the computed path.
    most = Math.max(most, upperDiv(upperSum(largest, next), one.distance));
    return most < Infinity ? most : Infinity;
  });

  function difference(a: number, b: number): number {
    return Math.max(upperSum(a, -b), upperSum(b, -a));
  }

  // Take absolute powers over each complete piece, including the first
  // and last piece when the curve is held outside its declared interval.
  function magnitude(curve: IAutoMovieStagedCurve | null, start: number): number {
    if (!curve) return 1;
    const { times, coefficients, repeats, width } = curve;
    if (width !== 1 || repeats || times.length < 2) return Infinity;
    let size = 0;
    function include(k: number): boolean {
      work?.debit("operations");
      const h = upperSum(times[k + 1], -times[k]);
      let sum = 0;
      for (let d = 3; d >= 0; --d)
        sum = upperSum(Math.abs(coefficients[4 * k + d]), upperProduct(h, sum));
      size = Math.max(size, upperProduct(1 + SPARE, sum));
      return true;
    }
    if (start < times[0]) include(0);
    checkCurvePieces(curve, start, end, include);
    if (end > times[times.length - 1]) {
      if (curve.terminal) size = Math.max(size, Math.abs(curve.terminal[0]));
      else include(times.length - 2);
    }
    return size;
  }

  // Enclose all powers over each actual stored piece, including any piece
  // already in progress at the transition. Normalization changes the chord
  // by at most twice the absolute error divided by the reference norm.
  function excursion(curve: IAutoMovieStagedCurve, at: number, rotation: boolean): number {
    const { times, coefficients, width } = curve;
    if (times.length < 2 || times[0] > second || times[times.length - 1] < end || curve.repeats ||
        (curve.terminal && times[times.length - 1] === end)) return Infinity;
    let most = 0;
    for (let k = times.length - 2; k >= 0 && times[k + 1] >= second; --k) {
      work?.debit("operations");
      const h = upperSum(times[k + 1], -times[k]);
      let norm = 0, dot = 0, sum = 0;
      for (let j = 0; j < width; ++j) {
        norm = Math.max(norm, Math.abs(states[at + j]));
        dot += coefficients[4 * (width * k + j)] * states[at + j];
      }
      const sign = rotation && dot < 0 ? -1 : 1;
      for (let j = 0; j < width; ++j) {
        const i = 4 * (width * k + j);
        const c = coefficients[i];
        const target = sign * states[at + j];
        let growth = 0;
        for (let d = 3; d >= 2; --d)
          growth = upperProduct(h, upperSum(Math.abs(coefficients[i + d]), growth));
        const v: number = rotation ? 0 : velocity[j];
        const raw = upperProduct(h, upperSum(Math.abs(coefficients[i + 1]), growth));
        growth = upperProduct(h, upperSum(difference(coefficients[i + 1], v), growth));
        // Subtract the same linear translation from the whole fitted piece,
        // including pieces that start before the transition.
        const high = upperSum(times[k], -second), low = lowerSum(times[k], -second);
        const base = Math.max(
          upperSum(upperSum(c, -target), upperFrameProduct(-v, v >= 0 ? low : high)),
          upperSum(upperSum(target, -c), upperFrameProduct(v, v >= 0 ? high : low)),
        );
        const round = upperProduct(SPARE, upperSum(Math.abs(c), raw));
        sum = upperSum(sum, upperSum(base, upperSum(growth, round)));
      }
      if (rotation && !(norm > sum)) return Infinity;
      most = Math.max(most, rotation ? upperProduct(upperDiv(sum, norm), 8) : sum);
    }
    return most;
  }
}

/** Upper square root, preserving the zero-energy case. */
function root(value: number): number {
  if (value === 0 || value === Infinity) return value;
  return AutoMovieGeometryMath.adjacentFloat64(Math.sqrt(value), true);
}
