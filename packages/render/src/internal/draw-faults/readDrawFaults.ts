import { DIRECT_FAULTS } from "./DIRECT_FAULTS";
import type { IDrawFault } from "./IDrawFault";

/**
 * Read the object's own faults and, by default, those of its last standalone
 * draw. A change to persistent user data reads only the object's own faults.
 */
export function readDrawFaults(
  holder: { readonly userData: Readonly<Record<string, unknown>> },
  standalone: boolean = true,
): readonly IDrawFault[] {
  const faults: IDrawFault[] = Object.values(
    (holder.userData.automovieDrawFaults ?? {}) as Readonly<Record<string, IDrawFault>>,
  );
  const direct = standalone ? DIRECT_FAULTS.get(holder) : undefined;
  if (direct?.drawing.active) faults.push(...direct.faults.values());
  return faults;
}
