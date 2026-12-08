import type {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieInstanceSlot,
} from "@automovie/interface";
import * as THREE from "three";

import { toThreeVector } from "../scene-assembly/toThreeVector";
import { instanceHeadingRadians } from "./instanceHeadingRadians";

/**
 * One slot's batch matrix relative to its set's anchor: the slot's own
 * rotation, or its heading about +Y when it carries none, and its uniform or
 * per-axis scale.
 */
export function instanceMatrix(
  slot: IAutoMovieInstanceSlot,
  anchor: IAutoMovieCompiledInstanceSet["anchor"],
): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(
      slot.position.x - anchor.x,
      slot.position.y - anchor.y,
      slot.position.z - anchor.z,
    ),
    slot.rotation === undefined
      ? new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(0, 1, 0),
          instanceHeadingRadians(slot.facingDeg),
        )
      : new THREE.Quaternion(
          slot.rotation.x,
          slot.rotation.y,
          slot.rotation.z,
          slot.rotation.w,
        ),
    slot.scale3 === undefined
      ? new THREE.Vector3(slot.scale, slot.scale, slot.scale)
      : toThreeVector(slot.scale3),
  );
}
