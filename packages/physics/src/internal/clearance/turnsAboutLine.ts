import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { exactCollinear } from "./exactCollinear";

/** Whether the local symmetry axes all lie on the carrier's own line. */
export function turnsAboutLine(
  line: AutoMoviePhysicsClearancePreparing.ILink["line"],
  axes: Float64Array | null,
): boolean {
  if (axes === null) return false;
  for (let at: number = 0; at < axes.length; at += 6) {
    const cx: number = axes[at]!;
    const cy: number = axes[at + 1]!;
    const cz: number = axes[at + 2]!;
    const dx: number = axes[at + 3]!;
    const dy: number = axes[at + 4]!;
    const dz: number = axes[at + 5]!;
    if (line === null) {
      if (cx !== 0 || cy !== 0 || cz !== 0 || dx !== 0 || dy !== 0 || dz !== 0)
        return false;
    } else {
      if (!exactCollinear(cx, cy, cz, line.x, line.y, line.z)) return false;
      if (
        (dx !== 0 || dy !== 0 || dz !== 0) &&
        !exactCollinear(dx, dy, dz, line.x, line.y, line.z)
      )
        return false;
    }
  }
  return true;
}
