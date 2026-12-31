import type { ILooseCase } from "./ILooseCase";
import type { ILooseTrees } from "./ILooseTrees";
import { createPieceTree } from "./createPieceTree";
import { createPiercedCache } from "./createPiercedCache";
import { createSearchCache } from "./createSearchCache";
import { prepareChains } from "./prepareChains";

/**
 * Create what the spans of a request share. How its cords hang together is known at once. The first span that needs any
 * of the rest builds it.
 */
export function createLooseTrees(
  one: Pick<ILooseCase, "meshes" | "masses" | "pieces" | "lengths">,
): ILooseTrees {
  const { meshes, pieces } = one;
  return {
    solidTreeCache: { tree: null },
    pieceTree: createPieceTree(pieces.length / 2),
    chains: prepareChains(one),
    layouts: new Map(),
    orders: new Map(),
    searchCache: createSearchCache(meshes?.points.length ?? 0),
    shapes: { laid: new Map(), clamped: new Map(), last: null },
    sheetMatterCache: meshes?.sheets.map(() => null) ?? [],
    piercedCache: createPiercedCache(),
    passedCache: createPiercedCache(),
    sunkenCache: { trees: new Map(), spots: new Float64Array(0) },
  };
}
