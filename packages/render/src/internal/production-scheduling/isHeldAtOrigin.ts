import type { Matrix4, Object3D } from "three";

/** Whether the axes in which an object is placed are exactly those of the world. */
export function isHeldAtOrigin({ parent }: Object3D): boolean {
  if (parent === null) return true;
  const { elements }: Matrix4 = parent.matrixWorld;
  return elements.every((value: number, i: number): boolean => value === (i % 5 === 0 ? 1 : 0));
}
