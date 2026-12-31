import { upperDiv } from "../clearance/upperDiv";
import { SPARE } from "../free-flight/SPARE";
import type { IShareLeft } from "./IShareLeft";
import type { ISoakGap } from "./ISoakGap";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound what a fluid with a surface bears of the parts of a solid after others took theirs.
 *
 * With the wet share `W` of the solid and the share `r` that the others leave, the law bears of a part with the wet share `p` only
 * `p q` with `q = min(1, r / W)`. Written out from the state with `p` and `W`, `q` changes by at most `(|ΔW| + |Δr|) / W`, on either
 * side of `r = W` and across it. As `q` is at most 1, `p q` changes by at most `|Δp| + p / W (|ΔW| + |Δr|)`.
 *
 * `W` is the mean of all parts, so `p / W` is at most their number. That is why nothing grows where both shares come down to 0.
 *
 * @param soak How the solid lies in the fluid as if that were alone.
 * @returns The same parts with the share that is borne and how far it differs.
 */
export function leaveParts<T extends Pick<ISoakGap.IPart, "share" | "change">>(
  { wet, greatest, change, parts }: Pick<ISoakGap, "wet" | "greatest" | "change"> & { readonly parts: readonly T[] },
  left: IShareLeft,
): readonly T[] {
  // More is left than is wet, so the fluid takes all of it.
  if (left.least >= greatest) return parts;
  const moves: number = (change + left.change) * (1 + SPARE);
  return parts.map((part) => {
    const weighs: number = Math.min(parts.length, upperDiv(part.share, wet.least));
    return {
      ...part,
      share: Math.min(part.share, sizeTimes(weighs, left.greatest) * (1 + SPARE)),
      change: Math.min(1, (part.change + sizeTimes(weighs, moves)) * (1 + SPARE)),
    };
  });
}
