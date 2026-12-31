import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";
import { STATE } from "../free-flight/STATE";
import { upperFrameProduct } from "../surface-gap/upperFrameProduct";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { withLooseWorkspace } from "./withLooseWorkspace";

/**
 * Transport the reported reactions through the accepted rigid steps.
 *
 * Use momentum P and mass times displacement X. For history weight f
 * the discrete equations give dP = -f dPprev + rate F and
 * dX = -f dXprev + reach P. Trapezoidal startup adds the old momentum
 * to P for this last product. A strike then changes P without changing X.
 * Carry increments so the history multiplier is nonnegative on both
 * signed bounds. Never reset a discrepancy at a new contact.
 *
 * This checks the returned motion against the computed loads. A force
 * error shared by the solve and the recorded reaction is not detected.
 *
 * @returns Combined centre error at each checked hit for playback. Null marks an interrupted comparison.
 */
export function tellImpulseDrift(
  one: ILooseCase,
  frames: readonly ILooseFrame[],
  previous: Float64Array,
): ReadonlyMap<ILooseHit, number | null> | undefined {
  return withLooseWorkspace(one.work, (workspace) => transport(one, frames, previous, workspace));
}

function transport(
  { rigids, solids, matters, holds, joints, props, distance, report, work }: ILooseCase,
  frames: readonly ILooseFrame[],
  previous: Float64Array,
  workspace: ILooseWorkspace | undefined,
): ReadonlyMap<ILooseHit, number | null> | undefined {
  const origin = frames[0]?.states[0];
  if (!origin || !rigids.length || matters.length || holds.length || joints.length ||
      props.strands?.length || props.laws.length) return;
  const initial: Float64Array = origin.rigids;
  const gravity: readonly number[] = [props.gravity.x, props.gravity.y, props.gravity.z];
  const rows: Map<number, IRow> = new Map();
  for (const { steps } of frames)
    for (const { balance, hits } of steps) {
      work?.debit("dependencies", 1 + (balance ? hits.length : 0));
      if (!balance) continue;
      for (const { meet: { a, b } } of hits)
        for (const solid of [a, b]) {
          const body: number = solids[solid].rigid;
          if (body < 0 || rows.has(body)) continue;
          const { mass, shape } = rigids[body];
          if (mass <= 0 || !shape.firm) continue;
          workspace?.doubles(36);
          const row: IRow = {
            error: 0,
            momentum: new Float64Array(6), change: new Float64Array(6),
            displacement: new Float64Array(6), advance: new Float64Array(6),
            force: new Float64Array(6), impulse: new Float64Array(6),
          };
          for (let k: number = 0; k < 6; ++k) {
            const i: number = STATE * body + k % 3;
            const sign: number = k < 3 ? 1 : -1;
            row.momentum[k] = upperFrameProduct(mass, sign * initial[i + 7]);
            row.change[k] = upperFrameProduct(mass, upperSum(sign * initial[i + 7], -sign * previous[i + 7]));
            row.advance[k] = upperFrameProduct(mass, upperSum(sign * initial[i], -sign * previous[i]));
          }
          rows.set(body, row);
        }
    }
  if (!rows.size) return;

  const errors = new Map<ILooseHit, number | null>();
  let worst: number = distance;
  let first: number | undefined;
  let at: number = origin.second;
  let subject: number = -1;
  let lost = false;
  for (const frame of frames) {
    // A later balanced step cannot reconstruct momentum missing from an
    // earlier frame. Retain that fact even across a subsequent stop.
    if (!frame.states.length || (!frame.stopped && frame.steps.at(-1)?.state.rigids !== frame.state.rigids))
      lost = true;
    if (lost) {
      for (const step of frame.steps) remember(step.hits);
      continue;
    }
    // A stopped frame retains the same positions and projects all rates to
    // zero. Its trial loads can repeat many times without advancing the state.
    // Keep the accumulated displacement across the stop and its release.
    if (frame.stopped) {
      work?.debit("operations", rows.size);
      for (const row of rows.values()) {
        row.momentum.fill(0);
        row.change.fill(0);
        row.advance.fill(0);
      }
      inspect(frame, 0);
      for (const step of frame.steps) remember(step.hits);
      continue;
    }
    let cursor = 0;
    if (frame.states[0] !== origin) inspect(frame, cursor);
    for (const { second, length, hits, strikes, balance } of frame.steps) {
      if (lost || (!balance && hits.length) || frame.states[cursor + 1]?.second !== second) {
        lost = true;
        remember(hits);
        continue;
      }
      // A flight under constant gravity has the exact trapezoidal update.
      const far: number = balance?.far ?? 0;
      const reach: number = balance?.reach ?? length / 2;
      const rate: number = balance?.rate ?? length;
      work?.debit("operations", rows.size + hits.length + strikes.length);
      for (const row of rows.values()) {
        row.force.fill(0);
        row.impulse.fill(0);
      }
      for (const { meet, force } of hits) add(meet, force, false);
      for (const { meet, impulse } of strikes) add(meet, impulse, true);
      for (const [body, row] of rows) {
        const mass: number = rigids[body].mass;
        for (let k: number = 0; k < 6; ++k) {
          const weight: number = upperFrameProduct(mass, k < 3 ? gravity[k] : -gravity[k - 3]);
          const push: number = upperFrameProduct(rate, upperSum(weight, row.force[k]));
          const change: number = upperSum(upperFrameProduct(-far, row.change[k]), push);
          const old: number = row.momentum[k];
          const moved: number = upperSum(old, change);
          const pace: number = rate === reach ? moved : upperSum(old, moved);
          row.advance[k] = upperSum(upperFrameProduct(-far, row.advance[k]), upperFrameProduct(reach, pace));
          row.displacement[k] = upperSum(row.displacement[k], row.advance[k]);
          row.change[k] = upperSum(change, row.impulse[k]);
          row.momentum[k] = moved;
        }
      }
      // The impulse changes the outgoing tangent only. A strike keeps
      // both rows at its second, including a possible zero impulse.
      inspect(frame, ++cursor);
      // The impulse cannot move a centre at its own instant. Keep the
      // incoming error, even if the contact opens on the following step.
      remember(hits);
      if (strikes.length)
        for (const row of rows.values())
          for (let k = 0; k < 6; ++k)
            row.momentum[k] = upperSum(row.momentum[k], row.impulse[k]);
      while (frame.states[cursor + 1]?.second === second) inspect(frame, ++cursor);
    }
  }
  if (subject >= 0)
    report.tell(
      "undecided", worst < Infinity ? [at, subject, worst] : [at, subject],
      `each contacting centre within ${distance} metres of its reaction trajectory`,
      `The motion of rigid body ${subject} adjoining second ${at} could not be reconciled with the accumulated forces and impulses. ` +
        `The first unresolved sample was at second ${first}.` +
        (worst < Infinity ? ` The largest discrepancy bound was ${worst} metres.` : ""),
      "Check the contact reactions and the times of the impacts.",
    );

  return errors;

  function remember(hits: readonly ILooseHit[]): void {
    work?.debit("operations", hits.length);
    for (const hit of hits) {
      const { a, b } = hit.meet;
      if (lost) {
        if (rows.has(solids[a].rigid) || rows.has(solids[b].rigid)) errors.set(hit, null);
        continue;
      }
      const left = rows.get(solids[a].rigid)?.error ?? 0;
      const right = rows.get(solids[b].rigid)?.error ?? 0;
      errors.set(hit, Math.max(errors.get(hit) ?? 0, upperSum(left, right)));
    }
  }

  /** Enclose the position and both adjacent Hermite controls once per sample. */
  function inspect({ states }: ILooseFrame, index: number): void {
    const { second, rigids: sample } = states[index];
    const third = upperDiv(Math.max(
      index > 0 ? upperSum(second, -states[index - 1].second) : 0,
      index + 1 < states.length ? upperSum(states[index + 1].second, -second) : 0,
    ), 3);
    for (const [body, row] of rows) {
      const mass = rigids[body].mass;
      // Force entries are free after integration and cleared before the next step.
      const position = row.force;
      function component(axis: number): number {
        const i = STATE * body + axis;
        const error = Math.max(
          upperSum(upperFrameProduct(mass, upperSum(sample[i], -initial[i])), row.displacement[axis + 3]),
          upperSum(upperFrameProduct(mass, upperSum(initial[i], -sample[i])), row.displacement[axis]),
        );
        position[axis] = error;
        const rate = Math.max(
          upperSum(upperFrameProduct(mass, sample[i + 7]), row.momentum[axis + 3]),
          upperSum(upperFrameProduct(mass, -sample[i + 7]), row.momentum[axis]),
        );
        const bound = upperSum(error, upperFrameProduct(third, rate));
        return bound / mass < Number.MAX_VALUE ? upperDiv(bound, mass) : Infinity;
      }
      const drift = upperHypot3(component(0), component(1), component(2));
      const miss = upperHypot3(position[0], position[1], position[2]);
      row.error = miss / mass < Number.MAX_VALUE ? upperDiv(miss, mass) : Infinity;
      if (drift <= worst) continue;
      first ??= second;
      worst = drift < Infinity ? drift : Infinity;
      at = second;
      subject = body;
    }
  }

  function add({ a, b, rule }: ILooseMeet, values: readonly number[], strike: boolean): void {
    // The force is on the first solid. The impulse is on the second.
    for (let side: number = 0; side < 2; ++side) {
      if (rule.still === side) continue;
      const row: IRow | undefined = rows.get(solids[side ? b : a].rigid);
      if (!row) continue;
      const result: Float64Array = strike ? row.impulse : row.force;
      for (let axis: number = 0; axis < 3; ++axis) {
        const value: number = (side === 1) === strike ? values[axis] : -values[axis];
        result[axis] = upperSum(result[axis], value);
        result[axis + 3] = upperSum(result[axis + 3], -value);
      }
    }
  }
}

/** Upper bounds for x, y, z, then for their negatives. */
interface IRow {
  error: number;
  readonly momentum: Float64Array;
  readonly change: Float64Array;
  readonly displacement: Float64Array;
  readonly advance: Float64Array;
  readonly force: Float64Array;
  readonly impulse: Float64Array;
}
