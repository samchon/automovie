import type * as THREE from "three";

/** Return null for unbounded inputs, which must remain visible. */
export function classifyFrustumSphere(
  frustum: THREE.Frustum,
  sphere: THREE.Sphere,
  scratch?: THREE.Sphere,
  padding: number = 0,
): boolean | null {
  const { center, radius } = sphere;
  if (!(radius >= 0 && radius < Infinity &&
      Math.abs(center.x) < Infinity &&
      Math.abs(center.y) < Infinity &&
      Math.abs(center.z) < Infinity)) return null;
  if (scratch === undefined && padding === 0) return frustum.intersectsSphere(sphere);
  const expanded = scratch ?? sphere.clone();
  expanded.center.copy(center);
  expanded.radius = radius + padding;
  return frustum.intersectsSphere(expanded);
}
