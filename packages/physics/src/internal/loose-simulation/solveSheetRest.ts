import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseSettling } from "./ILooseSettling";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { isSoft } from "./isSoft";
import { meshSweepCost } from "./meshSweepCost";
import { readEnd } from "./readEnd";
import { readSheetPotential } from "./readSheetPotential";
import { readSheetSupport } from "./readSheetSupport";
import { sheetStepClear } from "./sheetStepClear";

/**
 * Seek stationary equilibrium of a frictionless sheet under constant load.
 *
 * Eliminate held coordinates. Use the free translation mode to reach the
 * first support, then a scalar secant inverse stiffness on the free gradient.
 * Discard the secant on a contact change. Only a decrease in potential along
 * a certified path replaces the current feasible iterate. A residual force
 * must move each mass less than the rest tolerance over the full watch time.
 * Any unproved limit returns null and leaves the original start untouched.
 *
 * @reference [Liu et al.](https://users.cs.utah.edu/~ladislav/liu17towards/liu17towards.pdf)
 *   quasi-Newton descent and Armijo backtracking with sufficient decrease 0.3.
 */
export function solveSheetRest(
  one: ILooseCase,
  { meshes: span }: ILooseSpan,
  state: ILooseState,
  bound: ILooseSettling,
  budget: { left: number },
): Float64Array | null {
  const { props, meshes, masses, solids, distance, holds } = one;
  const { gravity, interval: { start } } = props;
  const { longest, lasts, shuts, way } = bound;
  if (!span || !meshes || !state.swept || one.matters.length !== 1 || meshes.sheets.length !== 1 ||
    props.start !== "settled" || longest < lasts || longest < shuts || props.changes.length ||
    props.laws.length || one.laws.length || one.pushes.length || one.rigids.length || one.ties.length ||
    span.pins.length || span.holds.length !== holds.length || span.passes.size ||
    state.swept.glues.length || state.swept.lips.length || state.swept.wear.some((v) => v !== 0) ||
    state.swept.radii.some((r, i) => r !== one.radii[i]) || state.sunk.some((d) => d !== 0) ||
    props.bodies.some(({ shape, moves, pieces }) => shape.length || moves?.length || !pieces ||
      !still(pieces.place) || !still(pieces.attitude) || pieces.coordinates.length) ||
    one.movers.some(({ move }) => !still(move.place) || !still(move.attitude)) ||
    props.contacts.some(({ breaks, during }) => breaks !== null || during.start > start || during.end < start + longest) ||
    span.walls.size !== solids.length || span.solids.some((s) => s?.type !== "surface" || s.solid.kind !== "mesh") ||
    [...span.walls.values(), ...span.crosses.values()].some((row) =>
      !firm(row.rule) || row.runs?.some(({ rule }) => !firm(rule)))) return null;
  const { sheet, fabrics } = meshes.sheets[0]!;
  const declared = sheet.sheet;
  if (declared.breaks !== undefined || declared.weaker || declared.yields !== undefined || declared.pressure ||
    declared.carries || sheet.areas.some((a) => a <= 0) || masses.some((m) => m <= 0) ||
    fabrics.some(({ stretch, across, shear, contraction }) =>
      contraction !== null || stretch === null || across === null || shear === null)) return null;
  const shape: ILooseSheet = span.shape(start).sheets[0]!;
  const wear: Float64Array = state.swept.wear;
  const limit: number = Math.min(way, distance);
  const g: number = Math.sqrt(gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z);
  const fall: number = g * longest * longest / 2;
  const axes: Map<number, number> = new Map();
  const joins: [number, number][] = [];
  const initial: Float64Array = state.places;
  const places: Float64Array = initial.slice();
  for (const hold of holds) {
    const { a, b, directions, during } = hold;
    if (hold.turns || hold.rows.length || hold.over || hold.breaks || hold.yields ||
      during.start > start || during.end < start + longest || a.site || b.site || a.along || b.along ||
      a.made || b.made || a.points.length !== 1 || a.weights[0] !== 1) return null;
    const at: number = 3 * a.points[0]!;
    if (b.points.length === 1 && b.weights[0] === 1 && directions.length === 9 &&
      directions.every((v, i) => v === (i % 4 === 0 ? 1 : 0))) {
      // With self contact the open copies cannot coincide. Leave their
      // coupled closure and thickness reactions to the full continuation.
      if (hold.gap !== undefined || span.crosses.size || g > 0) return null;
      joins.push([at, 3 * b.points[0]!]);
    } else if (b.mover >= 0 && directions.length === 3) {
      const { place, frame } = readEnd(one, b, initial, state.rigids, start);
      const axis: number = directions.indexOf(1);
      if (axis < 0 || directions.some((v, k) => k !== axis && v !== 0) ||
        !frame || frame[3 + axis * 3] !== directions[0] || frame[4 + axis * 3] !== directions[1] ||
        frame[5 + axis * 3] !== directions[2]) return null;
      if (axes.has(at + axis) && axes.get(at + axis) !== place[axis]) return null;
      axes.set(at + axis, place[axis]!);
    } else return null;
  }
  if (g > 0 && axes.size === 0 && solids.length === 0) return null;
  const reach: number = Math.max(distance, fall, ...joins.map(([a, b]) =>
    Math.abs(initial[a]! - initial[b]!) + Math.abs(initial[a + 1]! - initial[b + 1]!) +
    Math.abs(initial[a + 2]! - initial[b + 2]!)), ...Array.from(axes, ([at, target]) =>
      2 * Math.abs(initial[at]! - target)));
  // Leave the entire 960 Hz dynamic continuation available on failure.
  // Count every potential self pair, including neighbours, before pruning.
  const points: number = masses.length;
  const corners: number = meshes.facets.length;
  const edges: number = meshes.edges.length / 2;
  const pairs: number = span.crosses.size ? points * (corners / 3) + edges * (edges - 1) / 2 : 0;
  const cost: number = meshSweepCost(corners, span.pairCount, points, pairs);
  const repeat: number = holds.length ? 7 * meshSweepCost(corners, 0, points, 0) : 0;
  const iterations: number = Math.ceil(60 * longest);
  const reserve: number = iterations * (960 / 60) * (cost + repeat);
  if (budget.left < reserve + cost) return null;
  const gradient: Float64Array = new Float64Array(places.length);
  const active: Uint8Array = new Uint8Array(state.marks.length);
  const previous: Uint8Array = active.slice();
  const before: Float64Array = places.slice();
  const last: Float64Array = gradient.slice();
  const trialGradient: Float64Array = gradient.slice();
  const trial: Float64Array = places.slice();
  const stiffness: number = fabrics.reduce((k, f) => Math.max(k, f.stretch!, f.across!, f.shear!), 0);
  if (stiffness <= 0) return null;
  // A direct solve is worthwhile only within the number of frames otherwise advanced.
  for (let step: number = 0; step < iterations; ++step) {
    if (budget.left < reserve + cost) return null;
    budget.left -= cost;
    const energy: number = readSheetPotential(one, shape, places, wear, gradient);
    if (!Number.isFinite(energy)) return null;
    previous.set(active);
    active.fill(0);
    const room: number = readSheetSupport(one, span, state, places, gradient, active, reach);
    if (!(room >= 0)) return null;
    if (step === 0 && g > 0 && axes.size === 0 && room >= fall) return null;
    // The straight segment is a continuation of the initial opening down to zero.
    if (step === 0 && (axes.size || joins.length)) {
      for (const [k, target] of axes) places[k] = target;
      for (const [a, b] of joins)
        for (let k: number = 0; k < 3; ++k) {
          const middle: number = (places[a + k]! + places[b + k]!) / 2;
          places[a + k] = middle;
          places[b + k] = middle;
        }
      if (places.some((v, k) => v !== initial[k])) {
        if (largest(places, initial) < room && sheetStepClear(one, span, initial, places)) continue;
        return null;
      }
    }
    for (const [k, target] of axes) {
      if (places[k] !== target) return null;
      gradient[k] = 0;
    }
    for (const [a, b] of joins)
      for (let k: number = 0; k < 3; ++k) {
        if (places[a + k] !== places[b + k]) return null;
        const mean: number = (gradient[a + k]! + gradient[b + k]!) / 2;
        gradient[a + k] = mean;
        gradient[b + k] = mean;
      }
    let acceleration: number = 0;
    for (let p: number = 0; p < masses.length; ++p) {
      const x: number = gradient[3 * p]!;
      const y: number = gradient[3 * p + 1]!;
      const z: number = gradient[3 * p + 2]!;
      acceleration = Math.max(acceleration, Math.sqrt(x * x + y * y + z * z) / masses[p]!);
    }
    if ((g === 0 || axes.size > 0 || active.includes(1)) &&
      acceleration * lasts * lasts / 2 <= limit && room >= 0 &&
      sheetStepClear(one, span, places, places)) return places;
    if (room <= 0) return null;
    let scale: number = 1 / stiffness;
    if (step > 0 && active.every((v, i) => v === previous[i])) {
      let ss: number = 0;
      let sy: number = 0;
      for (let k: number = 0; k < places.length; ++k) {
        const s: number = places[k]! - before[k]!;
        ss += s * s;
        sy += s * (gradient[k]! - last[k]!);
      }
      if (sy > 0) scale = ss / sy;
    }
    const falling: boolean = step === 0 && g > 0 && axes.size === 0 && !active.includes(1);
    const down: readonly number[] = [gravity.x, gravity.y, gravity.z];
    const direction: Float64Array = gradient.map((v, k) => falling ? down[k % 3]! * room / g : -scale * v);
    const size: number = largest(direction);
    const slope: number = direction.reduce((sum, v, k) => sum + v * gradient[k]!, 0);
    if (slope >= 0 || size === 0) return null;
    const safe: number = room - Math.min(room / 2, limit / 2);
    let share: number = Math.min(1, safe / size);
    let accepted: boolean = false;
    while (share * size > Number.EPSILON * limit && budget.left >= reserve + cost) {
      budget.left -= cost;
      for (let k: number = 0; k < places.length; ++k) trial[k] = places[k]! + share * direction[k]!;
      const next: number = readSheetPotential(one, shape, trial, wear, trialGradient);
      if (next < energy && next <= energy + 0.3 * share * slope &&
        largest(trial, places) < room && sheetStepClear(one, span, places, trial)) {
        before.set(places);
        last.set(gradient);
        places.set(trial);
        accepted = true;
        break;
      }
      share /= 2;
    }
    if (!accepted) return null;
  }
  return null;
}

function still(curve: IAutoMovieStagedCurve | null): boolean {
  return curve !== null && curve.times.length === 2 && curve.coefficients.every((v, k) => k % 4 === 0 || v === 0);
}

function firm(rule: ILooseRule): boolean {
  return rule.kind === "meets" && rule.friction === 0 && rule.breaks === null && !isSoft(rule);
}

/** Upper bound on the longest displacement of one point. */
function largest(values: Float64Array, base?: Float64Array): number {
  let square: number = 0;
  for (let k: number = 0; k < values.length; k += 3) {
    const x: number = values[k]! - (base?.[k] ?? 0);
    const y: number = values[k + 1]! - (base?.[k + 1] ?? 0);
    const z: number = values[k + 2]! - (base?.[k + 2] ?? 0);
    square = Math.max(square, x * x + y * y + z * z);
  }
  return Math.sqrt(square) * (1 + 8 * Number.EPSILON) + Math.sqrt(Number.MIN_VALUE);
}
