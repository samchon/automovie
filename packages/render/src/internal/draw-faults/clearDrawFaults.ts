import type { IDrawFault } from "./IDrawFault";
import { readDrawFaults } from "./readDrawFaults";
import { setDrawFault } from "./setDrawFault";

/**
 * Take back every fault of a code, or the one about a subject, once the object is
 * drawn as it was asked for.
 */
export function clearDrawFaults(
  holder: { userData: Record<string, unknown> },
  code: string,
  about?: string,
): void {
  const faults: readonly IDrawFault[] = readDrawFaults(holder, false);
  const kept: readonly IDrawFault[] = faults.filter(
    (fault): boolean =>
      fault.code !== code || (about !== undefined && fault.about !== about),
  );
  if (kept.length === faults.length) return;
  delete holder.userData.automovieDrawFaults;
  for (const fault of kept) setDrawFault(holder, fault);
}
