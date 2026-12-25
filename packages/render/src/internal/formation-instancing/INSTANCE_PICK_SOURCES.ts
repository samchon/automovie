import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IInstancePickSource } from "./IInstancePickSource";

/** Only the builder can certify a batch. User data and clones convey no identity. */
export const INSTANCE_PICK_SOURCES: ISymbolSlot<
  THREE.InstancedMesh,
  IInstancePickSource
> = createSymbolSlot("automovieInstancePickSources");
