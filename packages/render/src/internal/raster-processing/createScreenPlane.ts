import * as THREE from "three";

/**
 * Keep Three's corner order, winding and UV convention. WebGLGeometries
 * uploads every attribute, even when the active program never reads it.
 * Each stage owns its buffers and retires them with the stage.
 */
export function createScreenPlane(
  input: "position" | "uv",
): THREE.PlaneGeometry {
  const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 2);
  geometry.deleteAttribute("normal");
  if (input === "position") geometry.deleteAttribute("uv");
  return geometry;
}
