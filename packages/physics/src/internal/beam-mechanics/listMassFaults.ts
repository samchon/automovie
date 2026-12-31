import type { IFinding } from "../findings/IFinding";
import type { ICarriedMass } from "./ICarriedMass";

/** One finding for each unusable mass that a link carries, a link before the links it carries, in joint order. */
export function listMassFaults(carried: ICarriedMass): readonly IFinding[] {
  const faults: IFinding[] = [];
  // A chain of links can be longer than the call stack.
  const open: ICarriedMass[] = [carried];
  while (open.length > 0) {
    const { fault, faulty }: ICarriedMass = open.pop()!;
    if (fault !== null) faults.push(fault);
    for (let at: number = faulty.length - 1; at >= 0; --at) open.push(faulty[at]!);
  }
  return faults;
}
