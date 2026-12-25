import type { IDrawFault } from "./IDrawFault";

/** Read the faults that {@link setDrawFault} left on an object, a material or a texture. */
export function readDrawFaults(
  holder: { readonly userData: Readonly<Record<string, unknown>> },
): readonly IDrawFault[] {
  return Object.values(
    (holder.userData.automovieDrawFaults ?? {}) as Readonly<Record<string, IDrawFault>>,
  );
}
