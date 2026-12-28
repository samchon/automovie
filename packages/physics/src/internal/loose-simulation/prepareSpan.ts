import type { ILooseCase } from "./ILooseCase";
import type { ILooseCoupling } from "./ILooseCoupling";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import { SAME } from "./SAME";
import { listHeld } from "./listHeld";
import { listMeets } from "./listMeets";
import { measurePieces } from "./measurePieces";
import { prepareMeshSpan } from "./prepareMeshSpan";
import { prepareSystem } from "./prepareSystem";
import { prepareWeave } from "./prepareWeave";
import { readBase } from "./readBase";
import { readLooseRule } from "./readLooseRule";
import { spanEnd } from "./spanEnd";

/**
 * Prepare what holds between two known seconds.
 *
 * A point that something led carries meets nothing, because nothing could move it away. A push of the first
 * second is that of the state in which the span begins. A hold with a point of a sheet or a volume is met by the small
 * steps and not in the system.
 *
 * @param parted Whether each hold has let go.
 * @param gone Statements of the ties that parted.
 */
export function prepareSpan(
  one: ILooseCase,
  start: number,
  end: number,
  { parted, gone, bases, places, rigids: states }: Pick<ILooseState, "parted" | "gone" | "bases" | "places" | "rigids">,
): ILooseSpan {
  const { props: { contacts, changes }, cords, solids, holds, masses, pieces, ties, rigids } = one;
  const middle: number = (start + end) / 2;
  const fixed: Set<number> = new Set(ties.map(({ point }) => point));
  const pairs: ILoosePair[] = [];
  for (
    const [cord, { part, materials: [{ material }], first, count, start: from, pieces: own }] of
    cords.entries()
  )
    for (
      const [solid, { part: side, solid: { id }, material: other, rigid }] of
      solids.entries()
    ) {
      const rule: ILooseRule = readLooseRule(
        contacts,
        part,
        { ...side, solids: [id] },
        material,
        other,
        middle,
      );
      if (
        (rule.kind === "passes" &&
        rule.resists === 0) ||
        (rule.still === 0 &&
        rigid < 0)
      )
        continue;
      function add(item: number, points: readonly number[]): void {
      if (points.every((point) => fixed.has(point))) return;
      pairs.push({
        item,
        points,
        solid,
        cord,
        rule,
        slot: item * solids.length + solid,
      });
    }
      for (let point: number = first; point < first + count; ++point)
        add(point, [point]);
      if (rule.kind === "meets")
        for (let piece: number = from; piece < from + own; ++piece)
          add(masses.length + piece, [pieces[2 * piece], pieces[2 * piece + 1]]);
    }

  const brings: Parameters<typeof readBase>[3] = new Map();
  function base(second: number): Float64Array {
    return readBase(one, bases, second, brings);
  }
  const shaped: boolean = changes.some(
    (change) => change.type === "shape" && change.during.start < end && change.during.end > start,
  );
  /** A piece that kept a stretch keeps the same share of it in another rest shape. */
  function shape(
    from: number,
    second: number,
    lengths: Float64Array,
  ): Float64Array {
    const [before, after]: readonly Float64Array[] = [from, second].map((at) =>
      measurePieces(pieces, base(at)),
    );
    return lengths.map(
      (length, piece) => (length * after[piece]) / before[piece],
    );
  }

  const acts: readonly boolean[] = holds.map(
    ({ during }, hold) => parted[hold] === 0 && middle >= during.start && middle < during.end,
  );
  const strung: readonly boolean[] = holds.map(
    (hold, number) => acts[number] && listHeld(hold).every((point) => point < one.strung),
  );
  /** The request whose holds along a cord join only what they pass until the end. */
  const joined: ILooseCase = {
    ...one,
    holds: holds.map((hold) => ({
      ...hold,
      a: spanEnd(hold.a, start, end),
      b: spanEnd(hold.b, start, end),
      ...(hold.over
        ? { over: hold.over.map((own) => spanEnd(own, start, end)) }
        : {}),
    })),
  };
  const system: ILooseSystem = prepareSystem(joined, strung, []);
  const arranged: {
    readonly couplings: readonly ILooseCoupling[];
    readonly system: ILooseSystem;
  }[] = [];
  function arrange(couplings: readonly ILooseCoupling[]): ILooseSystem {
    if (couplings.length === 0) return system;
    for (let i: number = arranged.length - 1; i >= 0; --i) {
      if (sameCouplings(arranged[i]!.couplings, couplings))
        return arranged[i]!.system;
    }
    const next: ILooseSystem = prepareSystem(joined, strung, couplings);
    if (arranged.length >= 64) arranged.shift();
    arranged.push({
      couplings: couplings.map(({ points, rigids }) => ({
        points: points.slice(),
        rigids: rigids.slice(),
      })),
      system: next,
    });
    return next;
  }
  const outside = rigids.map((rigid) =>
    gone.reduce(
      (reader, statement) => reader && reader.release(statement),
      rigid.outside,
    ),
  );
  const pushes: ILooseSpan["pushes"] = rigids.flatMap((rigid, number) =>
    (rigid.outside?.pushes ?? []).flatMap(
      (push) => (Math.abs(push.second - start) <= SAME
        ? [
            {
              rigid: number,
              push: {
                ...push,
                read: (state: Float64Array, out: Float64Array): void => {
                  rigid.watch?.(states, places);
                  push.read(state, out);
                },
              },
            },
          ]
        : []),
    ),
  );
  return {
    start,
    end,
    pairs,
    meets: listMeets(one, middle),
    weave: prepareWeave(one, middle),
    meshes: prepareMeshSpan(one, middle, acts, base),
    outside,
    pushes,
    base,
    shape: shaped ? shape : null,
    system,
    arrange,
    solidTreeCache: { tree: null },
    searched: new Map(),
  };
}

/** Check whether two coupling lists name the same set of couplings without stringification or sorting. */
function sameCouplings(
  a: readonly ILooseCoupling[],
  b: readonly ILooseCoupling[],
): boolean {
  if (a.length === 0) return false;
  for (let i: number = 0; i < b.length; ++i)
    if (!hasCoupling(a, b[i]!)) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (!hasCoupling(b, a[i]!)) return false;
  return true;
}

function hasCoupling(
  list: readonly ILooseCoupling[],
  target: ILooseCoupling,
): boolean {
  for (let i: number = 0; i < list.length; ++i) {
    const item: ILooseCoupling = list[i]!;
    if (
      item.points.length === target.points.length &&
      item.rigids.length === target.rigids.length &&
      sameNumbers(item.points, target.points) &&
      sameNumbers(item.rigids, target.rigids)
    )
      return true;
  }
  return false;
}

function sameNumbers(a: readonly number[], b: readonly number[]): boolean {
  for (let i: number = 0; i < a.length; ++i) if (a[i] !== b[i]) return false;
  return true;
}
