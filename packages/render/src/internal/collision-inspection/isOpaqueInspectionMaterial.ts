import * as THREE from "three";
import { drawsOpaque } from "./drawsOpaque";

/**
 * Whether a material draws opaque, so nothing behind it shows through.
 */
export function isOpaqueInspectionMaterial(material: THREE.Material): boolean {
  return drawsOpaque(material);
}
