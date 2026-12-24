import type * as THREE from "three";

/**
 * Tell why a camera can draw no picture: a number of its place or projection
 * is not finite, or one of the two flattens space.
 *
 * @param camera The camera, its place in the world current.
 * @returns The reason, or null for a camera that can draw.
 */
export function refuseCamera(camera: THREE.Camera): string | null {
  const name: string = camera.name === ""
    ? "The camera"
    : `The camera "${camera.name}"`;
  for (const [part, matrix] of [
    ["place in the world", camera.matrixWorld],
    ["projection", camera.projectionMatrix],
  ] as const) {
    if (
      !matrix.elements.every(
        (value: number): boolean => Math.abs(value) < Infinity,
      )
    )
      return `${name} cannot draw: its ${part} holds a number that is not finite.`;
    if (matrix.determinant() === 0)
      return `${name} cannot draw: its ${part} flattens space, as a scale or a picture size of 0 does.`;
  }
  return null;
}
