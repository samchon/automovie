import { readSize } from "../influence/readSize";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseState } from "./ILooseState";
import { readStrand } from "./readStrand";

/**
 * Read by how much a way through several places misses its length, and what it gives for each newton.
 *
 * One that stretches pulls by its strain and by the speed of its strain in the step, both at the end of the step. So a
 * stiff one throws a light point nowhere. It never pushes.
 *
 * @param reading The way at the end of the step.
 * @param give What a way that does not stretch gives way for each newton.
 * @param from The state at the begin of the step.
 * @returns A miss that is not above 0 where it does not pull.
 */
export function yieldStrand(
  one: ILooseCase,
  hold: Pick<ILooseHold, "a" | "b" | "rows" | "yields"> & { readonly over: readonly ILooseEnd[] },
  { miss, length }: Pick<ReturnType<typeof readStrand>, "miss" | "length">,
  give: number,
  from: Pick<ILooseState, "places" | "rigids">,
  begin: number,
  second: number,
): { readonly miss: number; readonly give: number } {
  const { yields } = hold;
  if (!yields || miss <= 0) return { miss, give };
  const size: number = readSize(yields.size, second);
  const damping: number = yields.damping / (second - begin);
  const firm: number = size * (yields.stretch + damping);
  if (firm <= 0) return { miss: 0, give };
  const before = damping > 0
    ? readStrand(one, hold, from.places, from.rigids, begin, "right")
    : { miss: 0, length };
  return {
    miss: miss - ((size * damping) / firm) * length * (before.miss / before.length),
    give: length / firm,
  };
}
