import type { ILooseCase } from "./ILooseCase";
import type { ILooseChains } from "./ILooseChains";

/** Follow the pieces of all cords from end to end. Every piece leads from its first point to its second one. */
export function prepareChains(
  { masses, pieces, lengths }: Pick<ILooseCase, "masses" | "pieces" | "lengths">,
): ILooseChains {
  const count: number = lengths.length;
  const around: number[][] = Array.from({ length: masses.length }, () => []);
  const [leaves, enters]: readonly Map<number, number>[] = [
    new Map(),
    new Map(),
  ];
  for (let piece: number = 0; piece < count; ++piece) {
    const [a, b]: [number, number] = [pieces[2 * piece], pieces[2 * piece + 1]];
    around[a].push(piece);
    around[b].push(piece);
    leaves.set(a, piece);
    enters.set(b, piece);
  }
  const befores: Int32Array = Int32Array.from(
    { length: count },
    (_, piece) => enters.get(pieces[2 * piece]) ?? -1,
  );
  const behinds: Int32Array = Int32Array.from(
    { length: count },
    (_, piece) => leaves.get(pieces[2 * piece + 1]) ?? -1,
  );
  const chains: Int32Array = new Int32Array(count).fill(-1);
  const along: Float64Array = new Float64Array(count);
  const rings: Float64Array = new Float64Array(count).fill(Infinity);
  let chain: number = 0;
  function follow(start: number): void {
    let whole: number = 0;
    const own: number[] = [];
    for (
      let piece: number = start;
      piece >= 0 && chains[piece] < 0;
      piece = behinds[piece]
    ) {
      chains[piece] = chain;
      along[piece] = whole;
      whole += lengths[piece];
      own.push(piece);
    }
    if (befores[start] >= 0) for (const piece of own) rings[piece] = whole;
    ++chain;
  }
  // What has no begin is a ring.
  for (let piece: number = 0; piece < count; ++piece)
    if (befores[piece] < 0) follow(piece);
  for (let piece: number = 0; piece < count; ++piece)
    if (chains[piece] < 0) follow(piece);
  return { chains, along, rings, befores, behinds, around };
}
