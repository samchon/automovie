import type { IImpactAim } from "./IImpactAim";
import type { IImpactContact } from "./IImpactContact";
import type { IImpactPush } from "./IImpactPush";
import type { IImpactResidual } from "./IImpactResidual";
import type { IImpactSystem } from "./IImpactSystem";
import { STILL } from "./STILL";
import { pushTogether } from "./pushTogether";

/**
 * Dimensionless simultaneous-impact round cap (`10`, Smith et al., ACM TOG
 * 31(4), 2012). Ten rounds reduce a 0.5-restitution rebound below `2^-10 < 1e-3`
 * and propagate impulses across a 10-body chain. When exhausted with approach
 * still above `ENDED`, stops all touches together and returns the remaining
 * approach share so `resolveImpact` reports an `"undecided"` finding. Invariant
 * under length, mass, and time unit rescaling.
 */
const ROUNDS: number = 10;

/**
 * Share of the speeds at a touch (`1e-3`) above which what still approaches is returned as such. It admits no
 * approach. The last stop asks every touch for none, so its `residual` is at least that share and
 * tells a smaller one down to {@link STILL}.
 */
const ENDED: number = 1 / 1_000;

/**
 * Let all touches that approach push back, from the first ones outwards.
 *
 * A round first ends the approach: each touch pushes until its surfaces no longer come
 * nearer. A touch that gives nothing back and that this drives together belongs to the
 * same round, so a push goes through a stack at once. Then the touches of materials
 * push once more by their share of that push, the least share of those that met. A touch
 * with a stated share reaches that share of its closing speed instead. The next round has the touches
 * that this drives together.
 *
 * What still approaches after the last round gives nothing back any more, and all touches are stopped
 * together. A light body between a heavy one and a wall ends like that, as it would after
 * rounds without a number.
 *
 * Energy never grows when all shares are those of materials and at most 1. With one share `e` for all
 * pushes `p` of a round it changes by `(1 + e) (½ (1 + e) p W p + p u)`, and at the end
 * of an approach `p W p <= -p u`. Friction under the fixed pushes of the rebound is the least of the energy over
 * their limits, so it takes more. Only a touch without a share that slides on under another push than before can
 * give some. Where that adds up to more than was taken, all pushes of the round are the stopping ones and their share.
 *
 * Speeds and scales of the system are changed in place, and the pushes are added.
 *
 * @returns The greatest share of approach that remained, and 0 when all of it has ended.
 * @reference Smith, Kaufman, Vouga, Tamstorf and Grinspun, Reflections on Simultaneous
 *   Impact, ACM Transactions on Graphics 31(4), 2012: rounds over the touches that
 *   approach.
 * @reference Anitescu and Potra, Formulating Dynamic Multi-Rigid-Body Contact Problems
 *   with Friction as Solvable Linear Complementarity Problems, Nonlinear Dynamics 14,
 *   1997: the return as a share of the push.
 */
export function resolveRounds(
  system: IImpactSystem,
  contacts: readonly IImpactContact[],
  pushes: Float64Array,
  residual?: IImpactResidual,
): number {
  const { speeds, scales, inverse } = system;
  const begin: Float64Array = speeds.slice();
  const nearing = ({ row }: IImpactContact, at: Float64Array): boolean => at[row] <
    -STILL * scales[row];
  const add = (found: IImpactPush): void => {
    speeds.set(found.speeds);
    for (const [row, value] of found.pushes.entries()) pushes[row] += value;
  };
  const recordAccepted = (
    own: IImpactResidual,
    round: number,
    phase: NonNullable<IImpactResidual["phase"]>,
    sourceOverride?: NonNullable<IImpactResidual["source"]>,
  ): void => {
    if (!residual) return;
    if (own.max > residual.max || own.max === Infinity) {
      residual.max = own.max;
      residual.round = round;
      residual.phase = phase;
      residual.source = sourceOverride ?? own.source ?? "post-projection";
      residual.row = own.row ?? -1;
      residual.preProjection = own.preProjection ?? own.max;
      residual.postProjection = own.postProjection ?? own.max;
      residual.touchBracket = own.touchBracket ?? 0;
    }
  };
  const recordDiscarded = (own: IImpactResidual): void => {
    if (!residual || own.max <= 0) return;
    if (
      residual.discardedMax === undefined ||
      own.max > residual.discardedMax ||
      own.max === Infinity
    )
      residual.discardedMax = own.max;
  };

  for (let round: number = 0; round < ROUNDS; ++round) {
    const aims: IImpactAim[] = contacts.filter((one) => nearing(one, speeds)).map(
      (contact) => ({
        contact,
        aim: contact.stated ? -contact.restitution * speeds[contact.row] : 0,
        fixed: null,
      }),
    );
    if (aims.length === 0) return 0;
    // When only some of the supports approach, start with the fastest
    // closing ones. Others may be driven into this round later.
    if (aims.length > 1 && aims.length < contacts.length)
      aims.sort((a, b) => speeds[a.contact.row]! - speeds[b.contact.row]!);
    let compressionRes: IImpactResidual = { max: 0 };
    let found: IImpactPush = pushTogether(
      system,
      aims,
      compressionRes,
      undefined,
      contacts,
    );
    for (;;) {
      const { speeds: after } = found;
      // A failed subset cannot establish which other supports stay open.
      // Include their unilateral constraints before accepting the round.
      const uncertain: boolean = compressionRes.max > STILL;
      const driven: readonly IImpactContact[] = contacts.filter(
        (one) => one.restitution === 0 && (uncertain || nearing(one, after)) && !aims.some((
          { contact },
        ) => contact === one),
      );
      // Each pass takes in one touch more at least, so it ends.
      if (!driven.length) break;
      // The prior subset solve is superseded by the expanded solve and contributes
      // nothing to accepted impulses or restitution inputs; track separately as discarded.
      recordDiscarded(compressionRes);
      aims.push(...driven.map((contact) => ({ contact, aim: 0, fixed: null })));
      if (uncertain)
        aims.sort((a, b) => speeds[a.contact.row]! - speeds[b.contact.row]!);
      compressionRes = { max: 0 };
      found = pushTogether(system, aims, compressionRes, found, contacts);
    }
    const { pushes: stopped, speeds: halted } = found;
    const springs = ({ contact }: IImpactAim): boolean =>
      !contact.stated && contact.restitution > 0 && stopped[contact.row]! > 0;
    const back: readonly IImpactAim[] = aims.filter(springs);
    if (back.length) {
      // Retain any unresolved compression residual because `stopped` feeds restitution's fixed impulses.
      recordAccepted(compressionRes, round, "compression", "compression-input");
      const share: number = 1 +
        Math.min(...back.map(({ contact }) => contact.restitution));
      const restRes: IImpactResidual = { max: 0 };
      found = pushTogether(
        system,
        aims.map((one) => (springs(one) ? { ...one, fixed: share * stopped[one.contact.row]! } : one)),
        restRes,
        found,
        contacts,
      );
      if (share <= 2 && !aims.some(({ contact }) => contact.stated) && givesEnergy(speeds, found)) {
        // What this drives together belongs to the next round.
        recordDiscarded(restRes);
        found = {
          pushes: stopped.map((push) => share * push),
          speeds: speeds.map((speed, row) => speed + share * (halted[row]! - speed)),
        };
      } else recordAccepted(restRes, round, "restitution");
    } else {
      recordAccepted(compressionRes, round, "compression");
    }
    add(found);
  }
  if (contacts.some((one) => nearing(one, speeds))) {
    const capRes: IImpactResidual = { max: 0 };
    add(pushTogether(
      system,
      contacts.map((contact) => ({ contact, aim: 0, fixed: null })),
      capRes,
      undefined,
      contacts,
    ));
    recordAccepted(capRes, ROUNDS, "final-cap");
  }
  // Reconstruct final row speeds from the accumulated impulses, matching the caller's
  // velocity reconstruction so a redundant or non-answering system cannot report a
  // share that disagrees with the returned bodies.
  const size: number = begin.length;
  for (let row: number = 0; row < size; ++row) {
    let net: number = begin[row]!;
    for (let col: number = 0; col < size; ++col)
      net += inverse[row * size + col]! * pushes[col]!;
    speeds[row] = net;
  }
  const rest: number = Math.max(
    ...contacts.map(({ row }) => (scales[row] > 0 ? -speeds[row] / scales[row] : 0)),
  );
  return rest > ENDED ? rest : 0;
}

/** Whether pushes give the bodies more energy than rounding does: half of each push times its speeds before and after. */
function givesEnergy(before: Float64Array, { pushes, speeds }: IImpactPush): boolean {
  let given: number = 0;
  let size: number = 0;
  for (const [row, push] of pushes.entries()) {
    given += push * (before[row]! + speeds[row]!);
    size += Math.abs(push) * (Math.abs(before[row]!) + Math.abs(speeds[row]!));
  }
  return given > STILL * size;
}
