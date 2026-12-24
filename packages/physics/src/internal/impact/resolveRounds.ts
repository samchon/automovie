import type { IImpactAim } from "./IImpactAim";
import type { IImpactContact } from "./IImpactContact";
import type { IImpactPush } from "./IImpactPush";
import type { IImpactSystem } from "./IImpactSystem";
import { STILL } from "./STILL";
import { pushTogether } from "./pushTogether";

/**
 * Greatest number of rounds. Behind that a rebound of one half has a thousandth of its speed left, and
 * a push has gone through a row of ten bodies.
 */
const ROUNDS: number = 10;

/** Share of the speeds there up to which an approach counts as ended: a millimetre on each metre. */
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
 * Energy never grows when all shares are those of materials. With one share `e` for all
 * pushes `p` of a round it changes by `(1 + e) (½ (1 + e) p W p + p u)`, and at the end
 * of an approach `p W p <= -p u`. A touch without a share is solved again after that,
 * which only takes energy.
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
): number {
  const { speeds, scales } = system;
  const nearing = ({ row }: IImpactContact, at: Float64Array): boolean => at[row] <
    -STILL * scales[row];
  const add = (found: IImpactPush): void => {
    speeds.set(found.speeds);
    for (const [row, value] of found.pushes.entries()) pushes[row] += value;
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
    let found: IImpactPush = pushTogether(system, aims);
    for (;;) {
      const { speeds: after } = found;
      const driven: readonly IImpactContact[] = contacts.filter(
        (one) => one.restitution === 0 && nearing(one, after) && !aims.some((
          { contact },
        ) => contact === one),
      );
      // Each pass takes in one touch more at least, so it ends.
      if (!driven.length) break;
      aims.push(...driven.map((contact) => ({ contact, aim: 0, fixed: null })));
      found = pushTogether(system, aims);
    }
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
      );
    }
    add(found);
  }
  if (contacts.some((one) => nearing(one, speeds)))
    add(pushTogether(
      system,
      contacts.map((contact) => ({ contact, aim: 0, fixed: null })),
    ));
  const rest: number = Math.max(
    ...contacts.map(({ row }) => (scales[row] > 0 ? -speeds[row] / scales[row] : 0)),
  );
  return rest > ENDED ? rest : 0;
}
