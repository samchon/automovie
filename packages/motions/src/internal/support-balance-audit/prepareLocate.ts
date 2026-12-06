import type { IHumanAuditLattice } from "../motion-audit-timing/IHumanAuditLattice";

/** Locate the first grid sample at or strictly after the second. */
export function prepareLocate(
  times: IHumanAuditLattice,
): (t: number, strict: boolean) => number {
  return (t: number, strict: boolean): number => {
    let from: number = 0;
    let to: number = times.length;
    while (from < to) {
      const middle: number = from + Math.floor((to - from) / 2);
      const time: number = times.at(middle);
      if (time < t || (strict && time === t)) from = middle + 1;
      else to = middle;
    }
    return from;
  };
}
