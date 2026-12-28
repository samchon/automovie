import type { IDrawFault } from "./IDrawFault";

/**
 * Take back every fault of a code, or the one about a subject, once the object is
 * drawn as it was asked for.
 */
export function clearDrawFaults(
  holder: { userData: Record<string, unknown> },
  code: string,
  about?: string,
): void {
  const existing = holder.userData.automovieDrawFaults as
    | Readonly<Record<string, IDrawFault>>
    | undefined;
  if (existing === undefined) return;
  const next: Record<string, IDrawFault> = {};
  let removed: boolean = false;
  let kept: number = 0;
  for (const [key, fault] of Object.entries(existing)) {
    if (fault.code === code && (about === undefined || fault.about === about)) {
      removed = true;
      continue;
    }
    next[key] = fault;
    ++kept;
  }
  if (!removed) return;
  if (kept === 0) delete holder.userData.automovieDrawFaults;
  else holder.userData.automovieDrawFaults = next;
}
