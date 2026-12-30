import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseCoupling } from "./ILooseCoupling";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseRuleCache } from "./ILooseRuleCache";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import { bindSystemWorkspace } from "./bindSystemWorkspace";
import { listHeld } from "./listHeld";
import { listMeets } from "./listMeets";
import { measurePieces } from "./measurePieces";
import { ownsImpulse } from "./ownsImpulse";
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
  ruleCache: ILooseRuleCache = { ratios: new Map(), unstated: new Map(), stated: new Map() },
  following: boolean = false,
): ILooseSpan {
  const { props: { contacts, changes }, cords, solids, holds, masses, pieces, ties, rigids } = one;
  const midpoint: number = AutoMovieGeometryMath.midpoint(start, end);
  // If no interior second is representable, use the included end of [start, end).
  const middle: number = midpoint < end ? midpoint : start;
  const pointsByItem: (readonly number[] | undefined)[] = [];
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
      if (one.links?.links[solid]?.solids.length === 0) continue;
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
      function add(item: number, a: number, b?: number): void {
        if (fixed.has(a) && (b === undefined || fixed.has(b))) return;
        const points = pointsByItem[item] ??= b === undefined ? [a] : [a, b];
        pairs.push({ item, points, solid, cord, rule, slot: item * solids.length + solid });
      }
      if (!following || rule.kind !== "passes")
        for (let point: number = first; point < first + count; ++point)
          add(point, point);
      if (!following && rule.kind === "meets")
        for (let piece: number = from; piece < from + own; ++piece)
          add(masses.length + piece, pieces[2 * piece], pieces[2 * piece + 1]);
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
  type Mechanics = Pick<ILooseSpan, "system" | "arrange" | "meets" | "weave" | "outside" | "pushes">;
  if (following) {
    // A lag span may later need reactions. Build only the missing operations.
    let full: Mechanics | undefined;
    const mechanics = (): Mechanics => full ??= prepareMechanics();
    return {
      start, end, pairs, base, shape: shaped ? shape : null,
      meshes: prepareMeshSpan(one, middle, acts, base, ruleCache),
      get system() { return mechanics().system; },
      get arrange() { return mechanics().arrange; },
      get meets() { return mechanics().meets; },
      get weave() { return mechanics().weave; },
      get outside() { return mechanics().outside; },
      get pushes() { return mechanics().pushes; },
    };
  }
  return {
    start,
    end,
    pairs,
    ...prepareMechanics(),
    meshes: prepareMeshSpan(one, middle, acts, base, ruleCache),
    base,
    shape: shaped ? shape : null,
    solidTreeCache: { tree: null },
    searched: new Map(),
  };

  function prepareMechanics(): Mechanics {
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
        (push) => (ownsImpulse(one.props.interval.start, start, push.second)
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
      meets: listMeets(one, middle, undefined, ruleCache),
      weave: prepareWeave(one, middle, ruleCache),
      outside,
      pushes,
      system,
      arrange,
    };
  }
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
