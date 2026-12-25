import type { IDrawFault } from "./IDrawFault";

/**
 * Leave a fault on the object, material or texture that is drawn with it, in
 * place of an older one of its code and subject.
 *
 * It is plain data in `userData`, so a clone carries it too. The record is
 * replaced rather than written into, since a shallow copy may share it.
 */
export function setDrawFault(
  holder: { userData: Record<string, unknown> },
  fault: IDrawFault,
): void {
  holder.userData.automovieDrawFaults = {
    ...(holder.userData.automovieDrawFaults as Readonly<Record<string, IDrawFault>> | undefined),
    [JSON.stringify([fault.code, fault.about ?? null])]: { ...fault },
  };
}
