/**
 * The connected components of a graph, each in breadth-first order.
 *
 * The order of `nodes` decides the order of the components and the first node
 * of each. A node reached through `neighbours` belongs to the component even if
 * `nodes` does not list it.
 *
 * @param nodes The start nodes, in the order to try them.
 * @param neighbours The nodes joined to one node, in the order to visit them.
 */
export function walkRecoveryComponents<Node>(
  nodes: Iterable<Node>,
  neighbours: (node: Node) => Iterable<Node>,
): Node[][] {
  const seen: Set<Node> = new Set();
  const components: Node[][] = [];
  for (const start of nodes) {
    if (seen.has(start)) continue;
    seen.add(start);
    const queue: Node[] = [start];
    for (let at: number = 0; at < queue.length; at++)
      for (const next of neighbours(queue[at]!))
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
    components.push(queue);
  }
  return components;
}
