import type { ILooseCase } from "./ILooseCase";
import type { ILooseEntry } from "./ILooseEntry";
import type { ILooseGlue } from "./ILooseGlue";
import type { ILooseSwept } from "./ILooseSwept";
import type { IMemoryReader } from "./IMemoryReader";
import { spanOfWear } from "./spanOfWear";

/** Numbers of what sticks before its points, of an edge in a cell and of a lip. */
const [GLUE, EDGE, LIP]: readonly [number, number, number] = [9, 6, 3];

/** Read what small steps keep of every part that brings a memory, as `packSwept` wrote it. Parts without one keep `initial`. */
export function unpackSwept(
  one: Pick<ILooseCase, "meshes" | "matters" | "masses">,
  readers: readonly (IMemoryReader | null)[],
  initial: Pick<ILooseSwept, "wear" | "radii">,
): ILooseSwept {
  const wear: Float64Array = initial.wear.slice();
  const radii: Float64Array = initial.radii.slice();
  const glues: IPlaced<ILooseGlue>[] = [];
  const entries: IPlaced<ILooseEntry>[] = [];
  const lips: IPlaced<readonly [number, number]>[] = [];
  for (const [matter, reader] of readers.entries()) {
    if (reader === null) continue;
    const { take, rows }: IMemoryReader = reader;
    const { first, count } = one.matters[matter];
    const [from, size]: readonly [number, number] = spanOfWear(one, matter);
    wear.set(take(size), from);
    radii.set(take(count), first);
    const [stuck]: ArrayLike<number> & Iterable<number> = take(1);
    for (let k: number = 0; k < stuck; ++k) {
      const [place, statement, point, solid, x, y, z, bears, corners]: ArrayLike<number> & Iterable<number> = take(
        GLUE,
      );
      // Where the memory has ended the reader knows it, and no more of the count is read.
      if (corners === undefined) break;
      glues.push({
        place,
        value: {
          statement,
          point,
          solid,
          points: [...take(corners)],
          weights: [...take(corners)],
          anchor: [x, y, z],
          bears: bears < 0 ? Infinity : bears,
        },
      });
    }
    for (const [place, statement, cell, x, y, z] of rows(EDGE))
      entries.push({ place, value: { statement, matter, cell, place: [x, y, z] } });
    for (const [place, a, b] of rows(LIP)) lips.push({ place, value: [a, b] });
  }
  return {
    wear,
    radii,
    freed: new Set(),
    glues: inOrder(glues),
    entries: inOrder(entries),
    lips: inOrder(lips),
  };
}

/** Something with its place in the list of all parts. */
interface IPlaced<Value> {
  readonly place: number;
  readonly value: Value;
}

function inOrder<Value>(all: readonly IPlaced<Value>[]): readonly Value[] {
  return [...all].sort((a, b) => a.place - b.place).map(({ value }) => value);
}
