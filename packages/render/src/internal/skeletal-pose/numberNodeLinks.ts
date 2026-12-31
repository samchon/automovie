import type { Object3D } from "three";

/**
 * Number the link that moves each bound node of a model.
 *
 * The object of the model rides the root link, whatever names it. Where an id stands twice, the
 * later link moves its nodes, except that the id of the root always means the root.
 *
 * @param nodes The nodes that ride each link, by the id of the link.
 * @param ids The links in the order of their frames, from the root on.
 */
export function numberNodeLinks(
  object: Object3D,
  nodes: ReadonlyMap<string, readonly Object3D[]>,
  ids: readonly string[],
): ReadonlyMap<Object3D, number> {
  const links: Map<Object3D, number> = new Map([[object, 0]]);
  for (const [number, id] of ids.entries())
    for (const node of nodes.get(id) ?? [])
      if (node !== object) links.set(node, id === ids[0] ? 0 : number);
  return links;
}
