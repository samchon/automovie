import type {
  IAutoMovieCompiledFormation,
  IAutoMovieFormationSlot,
} from "@automovie/interface";
import * as THREE from "three";

import { formationSpacingOffset } from "./formationSpacingOffset";

/*
 * Project a compiled world-space slot into an owned group-local matrix.
 * Positions and the anchor are metres; authored headings are degrees. The
 * engine owns spacing arithmetic, while Three projects the resulting local
 * position and slot heading into an instance buffer without moving the root.
 */
export function slotMatrix(
  slot: IAutoMovieFormationSlot,
  anchor: IAutoMovieCompiledFormation["anchor"],
  spacing: ISlotMatrixSpacing = { lateral: 1, depth: 1 },
  baseFacingDeg: number = 0,
): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    formationSpacingOffset(slot.position, anchor, spacing, baseFacingDeg),
    new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      THREE.MathUtils.degToRad(slot.facingDeg),
    ),
    new THREE.Vector3(1, 1, 1),
  );
}

interface ISlotMatrixSpacing {
  lateral: number;
  depth: number;
}
