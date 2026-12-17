import type { ILeafFlutter } from "./ILeafFlutter";

/**
 * A number naming one bound leaf turn, for passes that share an override
 * between meshes: two kinds read different cells, so they never share one.
 */
export function leafKind(flutter: ILeafFlutter): number {
  let kind: number | undefined = KINDS.get(flutter);
  if (kind === undefined) KINDS.set(flutter, (kind = ++last));
  return kind;
}

const KINDS: WeakMap<ILeafFlutter, number> = new WeakMap();
let last: number = 0;
