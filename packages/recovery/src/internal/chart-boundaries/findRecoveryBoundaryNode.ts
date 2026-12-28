import type { IRecoveryBoundaryNode } from "./IRecoveryBoundaryNode";

/**
 * Walk the canonical orientation of one boundary without copying its word.
 * Create missing prefixes only after the fit and its observations are admitted.
 */
export function findRecoveryBoundaryNode<Value>(
  root: IRecoveryBoundaryNode<Value>,
  word: readonly string[],
  reversed: boolean,
  create: boolean,
): IRecoveryBoundaryNode<Value> | undefined {
  let node: IRecoveryBoundaryNode<Value> = root;
  const last: number = word.length - 1;
  for (let step: number = 0; step < word.length; ++step) {
    const part: string = word[reversed ? last - step : step]!;
    let next: IRecoveryBoundaryNode<Value> | undefined = node.children.get(part);
    if (next === undefined) {
      if (!create) return undefined;
      next = { children: new Map() };
      node.children.set(part, next);
    }
    node = next;
  }
  return node;
}
