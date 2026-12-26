import type * as THREE from "three";

import type { IPersistentAssemblyEntry } from "./IPersistentAssemblyEntry";

/** Keep where a built model and its parts stand, to see whether they move next. */
export function writeAssemblyPlacement(
  entry: Pick<IPersistentAssemblyEntry, "root" | "parts" | "elements">,
): void {
  entry.elements.set(entry.root.matrixWorld.elements);
  entry.parts.forEach((part: THREE.Object3D, i: number): void =>
    entry.elements.set(part.matrixWorld.elements, (i + 1) * 16),
  );
}
