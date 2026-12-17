import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import type { ISupportContactStance } from "./ISupportContactStance";
import type { ISupportStepProps } from "./ISupportStepProps";
import { supportContactsByIdentity } from "./supportContactsByIdentity";

/**
 * Resolve fixed, released and stepping chains from the authored contacts.
 * A stable shape can carry a previous admission only on the same stationary
 * datums. The caller separately rules out trajectories and paired performers.
 *
 * @param stance The destination, with placement identities already resolved.
 * @param i Its index in the admitted prefix.
 * @param stances The ordered stances.
 * @returns The stepping inputs and whether the same static pose continues.
 */
export function supportTransition(
  stance: ISupportContactStance,
  i: number,
  stances: readonly ISupportContactStance[],
): Pick<ISupportStepProps, "moved" | "from" | "kept" | "added"> & {
  previous: readonly ISupportContactPlaced[];
  stationary: boolean;
} {
  // A part the stance lets go free bears no more from its start: it is
  // neither held through the move nor kept beside the new contacts.
  const previous: readonly ISupportContactPlaced[] =
    i === 0
      ? []
      : stances[i - 1]!.contacts.filter(
          (c: ISupportContactPlaced): boolean =>
            stance.free?.includes(c.part) !== true,
        );
  const leaving: ReturnType<typeof supportContactsByIdentity> =
    supportContactsByIdentity(previous);
  const arriving: ReturnType<typeof supportContactsByIdentity> =
    supportContactsByIdentity(stance.contacts);
  const added: ISupportContactPlaced[] = stance.contacts.filter(
    (c: ISupportContactPlaced): boolean => leaving[c.identity] === undefined,
  );
  // A limb set down anew (another target, a foot to its knee, a `step`)
  // lets go, swings over the middle of its step clear of the surface and
  // sets down while the rest bear: a contact broken, then made (Escande,
  // Kheddar and Miossec 2013); a limb never bears in two places at once.
  const left: readonly ISupportContactPlaced[] = previous.filter(
    (p: ISupportContactPlaced): boolean =>
      arriving[p.identity] === undefined,
  );
  // The contact each limb leaves, by the limb's index.
  const from: (ISupportContactPlaced | undefined)[] = [];
  for (const p of left) if (from[p.limb] === undefined) from[p.limb] = p;
  const moved: ISupportContactPlaced[] = added.filter(
    (c: ISupportContactPlaced): boolean => from[c.limb] !== undefined,
  );
  const kept: ISupportContactPlaced[] = previous.filter(
    (p: ISupportContactPlaced): boolean =>
      !(
        arriving[p.identity] === undefined &&
        moved.some((m: ISupportContactPlaced): boolean => m.limb === p.limb)
      ),
  );
  const prior: ISupportContactStance | undefined = stances[i - 1];
  const stationary: boolean = prior !== undefined && stance.prefer !== undefined &&
    prior.prefer === stance.prefer && prior.turn === stance.turn &&
    prior.shoulders === stance.shoulders && previous.length === prior.contacts.length &&
    previous.length === stance.contacts.length &&
    stance.contacts.every((
      contact: ISupportContactPlaced,
      k: number,
    ): boolean =>
      contact.identity === previous[k]!.identity &&
      (contact.target === undefined ||
       (contact.target !== "on" && contact.target.kind === "point" && contact.target.frame === "world")),
    );
  return {
    added,
    kept,
    moved,
    previous,
    stationary,
    from: (contact: ISupportContactPlaced): ISupportContactPlaced => from[contact.limb]!,
  };
}
