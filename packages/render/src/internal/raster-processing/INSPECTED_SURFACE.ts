import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";

/** The surface selected before a draw and the slot the draw installed. */
export const INSPECTED_SURFACE: ISymbolSlot<
  THREE.Object3D,
  IInspectedSurface
> = createSymbolSlot("automovieInspectedSurface");

interface IInspectedSurface {
  readonly mask: number;
  readonly source: THREE.Mesh["material"];
  readonly drawn: THREE.Mesh["material"];
  readonly masked: boolean;
  readonly visible: boolean | readonly (THREE.Material | null)[];
}
