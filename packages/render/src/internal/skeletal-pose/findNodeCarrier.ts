import type { Object3D } from "three";

/**
 * Find the link whose frame a node of a bound model keeps its place in.
 *
 * A node is moved by the nearest node above it that a link moves. It does so without a change of
 * its shape only where the object keeps the unit of the world and nothing above that link's node
 * is scaled unevenly, since such a scale shears whatever turns below it.
 *
 * @param links The number of the link that moves each bound node, with the object of the model.
 * @returns The number of the link, or `null` where the node is not in the model or is not
 *   carried rigidly.
 */
export function findNodeCarrier(
  object: Object3D,
  links: ReadonlyMap<Object3D, number>,
  node: Object3D,
): number | null {
  let carrier: Object3D | null = node;
  while (carrier !== null && !links.has(carrier)) carrier = carrier.parent;
  if (carrier === null) return null;
  for (let at: Object3D = carrier; at !== object; at = at.parent) {
    if (at.parent === null) return null;
    const { x, y, z }: Object3D["scale"] = at.parent.scale;
    if (x !== y || y !== z) return null;
  }
  const { x, y, z }: Object3D["scale"] = object.scale;
  return x === 1 && y === 1 && z === 1 ? links.get(carrier)! : null;
}
