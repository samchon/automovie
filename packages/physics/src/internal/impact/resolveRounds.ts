import type { IImpactAim } from "./IImpactAim";
import type { IImpactContact } from "./IImpactContact";
import type { IImpactPush } from "./IImpactPush";
import type { IImpactSystem } from "./IImpactSystem";
import { STILL } from "./STILL";
import { pushTogether } from "./pushTogether";
import { sumRounds } from "./sumRounds";

/**
 * Let all touches that approach push back, again and again until none approaches.
 *
 * A round first ends the approach: each touch pushes until its surfaces no longer come
 * nearer. A touch that gives nothing back and that this drives together belongs to the
 * same round, so a push goes through a stack at once. Then the touches of materials
 * push once more by their share of that push, the least share of those that met. A touch
 * with a stated share reaches that share of its closing speed instead.
 *
 * Where a body is caught between others the rounds may shrink by one ratio for ever. Then
 * their sum is taken at once.
 *
 * Energy never grows when all shares are those of materials. With one share `e` for all
 * pushes `p` of a round it changes by `(1 + e) (½ (1 + e) p W p + p u)`, and at the end
 * of an approach `p W p <= -p u`. A touch without a share is solved again after that,
 * which only takes energy.
 *
 * Speeds and scales of the system are changed in place, and the pushes are added.
 *
 * @returns The greatest share of approach that remained, and 0 when none did.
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
): number {
  const { speeds, scales } = system;
  const nearing = ({ row }: IImpactContact, at: Float64Array): boolean => at[row] <
    -STILL * scales[row];

  const past: IImpactPush[] = [];
  for (let round: number = 0; round < ROUNDS; ++round) {
    const met: readonly IImpactContact[] = contacts.filter((one) =>
      nearing(one, speeds),
    );
    if (!met.length) return 0;
    past.push({ pushes: pushes.slice(), speeds: speeds.slice() });
    if (past.length > 2 * contacts.length + 3) past.shift();
    const end: IImpactPush | null = sumRounds(past, met, scales);
    if (end) {
      pushes.set(end.pushes);
      speeds.set(end.speeds);
      past.length = 0;
      continue;
    }
    const aims: IImpactAim[] = met.map((contact) => ({
      contact,
      aim: contact.stated ? -contact.restitution * speeds[contact.row] : 0,
      fixed: null,
    }));
    let found: IImpactPush | null = pushTogether(system, aims, ROUNDS);
    while (found) {
      const { speeds: after } = found;
      const driven: readonly IImpactContact[] = contacts.filter(
        (one) => one.restitution === 0 && nearing(one, after) && !aims.some((
          { contact },
        ) => contact === one),
      );
      if (!driven.length) break;
      aims.push(...driven.map((contact) => ({ contact, aim: 0, fixed: null })));
      found = pushTogether(system, aims, ROUNDS);
    }
    if (found) {
      const { pushes: stopped } = found;
      const springs = ({ contact }: IImpactAim): boolean =>
        !contact.stated && contact.restitution > 0 && stopped[contact.row] > 0;
      const back: readonly IImpactAim[] = aims.filter(springs);
      if (back.length) {
        const share: number = 1 +
          Math.min(...back.map(({ contact }) => contact.restitution));
        found = pushTogether(
          system,
          aims.map((one) => (springs(one) ? { ...one, fixed: share * stopped[one.contact.row] } : one)),
          ROUNDS,
        );
      }
    }
    if (!found) break;
    speeds.set(found.speeds);
    for (const [row, value] of found.pushes.entries()) pushes[row] += value;
  }
  return Math.max(
    ...contacts.map(({ row }) => (scales[row] > 0 ? -speeds[row] / scales[row] : 0)),
  );
}

/**
 * Greatest number of rounds, and of sweeps in one of them. A light body between a heavy
 * one and a wall is met about `π / 2` times the root of their ratio, so this is enough
 * for 1 to 400,000.
 */
const ROUNDS: number = 1024;
