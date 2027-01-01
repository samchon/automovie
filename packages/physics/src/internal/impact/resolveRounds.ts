import type { IImpactContact } from "./IImpactContact";
import type { IImpactResidual } from "./IImpactResidual";
import type { IImpactSystem } from "./IImpactSystem";
import { applyRounds } from "./applyRounds";
import { remainingApproach } from "./remainingApproach";

/** Resolve a stand-alone row system without body mass factors. */
export function resolveRounds(
  system: IImpactSystem,
  contacts: readonly IImpactContact[],
  pushes: Float64Array,
  residual?: IImpactResidual,
): number {
  const { speeds, scales, inverse } = system;
  const begin = speeds.slice();
  if (!applyRounds({ ...system, scales: scales.slice() }, contacts, pushes, residual)) return 0;
  const size: number = begin.length;
  for (let row: number = 0; row < size; ++row) {
    let net: number = 0;
    for (let col: number = 0; col < size; ++col)
      net += inverse[row * size + col]! * pushes[col]!;
    speeds[row] = begin[row]! + net;
  }
  return remainingApproach(contacts, speeds, scales);
}
