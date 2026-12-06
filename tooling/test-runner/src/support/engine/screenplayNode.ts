import { IAutoMovieScriptNode } from "@automovie/interface";

/**
 * Create a fresh script node with null temporal metadata and a fresh
 * interaction list before applying caller fields; nested supplied payloads
 * remain borrowed.
 */
export function screenplayNode(
  partial: Omit<IAutoMovieScriptNode, "temporal" | "interactsWith">,
): IAutoMovieScriptNode {
  return {
    temporal: null,
    interactsWith: [],
    ...partial,
  } as IAutoMovieScriptNode;
}
