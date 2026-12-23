import type { IRecoveryVertexLink } from "./IRecoveryVertexLink";
import { walkRecoveryComponents } from "./walkRecoveryComponents";

/**
 * Tell whether the link of a vertex is one circle, one path or neither.
 *
 * The link joins the neighbours that one face shares. A surface has one circle
 * around an interior vertex and one path around a border vertex.
 *
 * @param link Each neighbour with the neighbours it shares a face with; a
 *   repeated entry counts as another face.
 */
export function classifyRecoveryVertexLink<Node>(
  link: ReadonlyMap<Node, Iterable<Node>>,
): IRecoveryVertexLink<Node> {
  const ends: Node[] = [];
  let simple: boolean = true;
  for (const [node, joined] of link) {
    let degree: number = 0;
    for (const _ of joined) degree++;
    if (degree === 1) ends.push(node);
    else if (degree !== 2) simple = false;
  }
  if (
    !simple ||
    (ends.length !== 0 && ends.length !== 2) ||
    walkRecoveryComponents(link.keys(), (node: Node): Iterable<Node> => link.get(node)!).length !== 1
  )
    return { kind: "other", ends };
  return { kind: ends.length === 0 ? "circle" : "path", ends };
}
