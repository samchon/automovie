import type { ILooseCase } from "./ILooseCase";
import type { ILooseCoupling } from "./ILooseCoupling";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseRuleCache } from "./ILooseRuleCache";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import { SAME } from "./SAME";
import { bindSystemWorkspace } from "./bindSystemWorkspace";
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
  const ruleCache: ILooseRuleCache = {
    ratios: new Map(),
    unstated: new Map(),
    stated: new Map(),
  };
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
        ruleCache,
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
  const symbolic: Map<
    string,
    Omit<ILooseSystem, "values" | "right" | "forces" | "scratch">
  > = new Map();
  let activeKey: string = "";
  let activeSystem: ILooseSystem = system;
  function arrange(couplings: readonly ILooseCoupling[]): ILooseSystem {
    if (couplings.length === 0) {
      activeKey = "";
      activeSystem = system;
      return system;
    }
    const key: string = canonicalCouplingKey(couplings);
    if (key === activeKey) return activeSystem;
    let layout = symbolic.get(key);
    let next: ILooseSystem;
    if (layout !== undefined) {
      symbolic.delete(key);
      symbolic.set(key, layout);
      next = bindSystemWorkspace(layout, masses.length);
    } else {
      next = prepareSystem(joined, strung, couplings);
      const { values: _v, right: _r, forces: _f, scratch: _s, ...immutable } = next;
      layout = immutable;
      if (symbolic.size >= MAX_SYMBOLIC) {
        const oldest: string | undefined = symbolic.keys().next().value;
        if (oldest !== undefined) symbolic.delete(oldest);
      }
      symbolic.set(key, layout);
    }
    activeKey = key;
    activeSystem = next;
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
    meets: listMeets(one, middle, undefined, ruleCache),
    weave: prepareWeave(one, middle, ruleCache),
    meshes: prepareMeshSpan(one, middle, acts, base, ruleCache),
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

/** Upper bound on retained symbolic elimination layouts per span to prevent O(N^2) sliding-contact retention. */
const MAX_SYMBOLIC: number = 64;

/** Canonical order- and duplicate-invariant key over couplings in O(C log C). */
function canonicalCouplingKey(couplings: readonly ILooseCoupling[]): string {
  const tokens: string[] = new Array<string>(couplings.length);
  for (let i: number = 0; i < couplings.length; ++i) {
    const { points, rigids } = couplings[i]!;
    tokens[i] = `${points.join(",")}|${rigids.join(",")}`;
  }
  if (tokens.length > 1)
    tokens.sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
  let key: string = tokens[0]!;
  for (let i: number = 1; i < tokens.length; ++i) {
    const token: string = tokens[i]!;
    if (token !== tokens[i - 1]) key += `;${token}`;
  }
  return key;
}
