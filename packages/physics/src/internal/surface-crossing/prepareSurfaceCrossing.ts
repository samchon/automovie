import type { AutoMoviePhysicsBoxTree } from "../../services/AutoMoviePhysicsBoxTree";
import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingAnswer } from "./ICrossingAnswer";
import type { ICrossingBudget } from "./ICrossingBudget";
import type { ICrossingLaw } from "./ICrossingLaw";
import type { ICrossingSlot } from "./ICrossingSlot";
import type { ICrossingSurface } from "./ICrossingSurface";
import { boxCrossingPart } from "./boxCrossingPart";
import { doCrossingBoxesMeet } from "./doCrossingBoxesMeet";
import { isCrossingBoxOpen } from "./isCrossingBoxOpen";
import { isTouchByBoxes } from "./isTouchByBoxes";
import { measureCrossingExtent } from "./measureCrossingExtent";
import { prepareBoxTree } from "./prepareBoxTree";
import { prepareCrossingLaw } from "./prepareCrossingLaw";
import { readCrossingPair } from "./readCrossingPair";
import { takeCrossingPart } from "./takeCrossingPart";

/**
 * Keep surfaces with their boxes in one tree and the last answer of each pair whose boxes meet.
 *
 * Only a new box, an expansion or a group change can add a neighbour. A pair
 * loses its answer when a part moves or changes shape. A pair also
 * loses it when its allowances change. A pair that the budget cut off has none and is read
 * again, and so is one that the caller passed over, once it is asked for.
 */
export function prepareSurfaceCrossing(
  props: AutoMoviePhysicsSurfaceCrossing.IProps,
): AutoMoviePhysicsSurfaceCrossing.ISession {
  const slots: readonly ICrossingSlot[] = props.parts.map(
    (part): ICrossingSlot => takeCrossingPart(part),
  );
  const count: number = slots.length;
  const tolerance: number = props.tolerance;
  // Keys must preserve lexicographic order both for reporting and for the
  // round-robin cursor. Use wider ordinals only beyond the exact range.
  type Pair = number | bigint;
  const stride = count * count > Number.MAX_SAFE_INTEGER ? BigInt(count) : null;
  function keyOf(a: number, b: number): Pair {
    const low = Math.min(a, b), high = Math.max(a, b);
    return stride === null ? low * count + high : BigInt(low) * stride + BigInt(high);
  }
  function firstOf(key: Pair): number {
    return typeof key === "number" ? Math.floor(key / count) : Number(key / stride!);
  }
  function secondOf(key: Pair): number {
    return typeof key === "number" ? key % count : Number(key % stride!);
  }
  const excluded: ReadonlySet<Pair> | null = props.exclusions.length === 0
    ? null
    : new Set(props.exclusions.map(([a, b]): Pair => keyOf(a, b)));
  const gives: Map<Pair, number> = new Map();
  for (const { a, b, depth } of props.gives)
    gives.set(keyOf(a, b), Math.max(gives.get(keyOf(a, b)) ?? 0, depth));
  const tree: AutoMoviePhysicsBoxTree.ITree = prepareBoxTree();
  /** Lazily allocated partners of each part whose boxes meet its own. */
  const partners: (Set<number> | null)[] = new Array(count).fill(null);
  const answers: Map<Pair, ICrossingAnswer | null> = new Map();
  /** Pending pairs whose current boxes already failed the touch proof. */
  const needGeometry = new Set<Pair>();
  let present: Map<Pair, AutoMoviePhysicsSurfaceCrossing.IAllowance[]> = new Map();
  let snapshot: AutoMoviePhysicsSurfaceCrossing.IAllowance[] = [];
  const laws: Map<Pair, ICrossingLaw> = new Map();
  let zeroAllowance: ICrossingLaw | undefined;
  /** What the caller last told that a near pair always admits, where that is more than nothing. */
  const told: Map<Pair, number> = new Map();
  /** The near pairs that the present reading passes over. */
  let passed: Set<Pair> | null = null;
  /** The parts as a caller may take them to other queries, made when it is first asked. */
  const surfaces: (ICrossingSurface | undefined)[] = [];
  /** Reusable set of parts modified during a single read(). */
  const moved: Set<number> = new Set();
  /** Cached sorted keys of `answers` to avoid sorting on unchanged/rest frames. */
  const sortedKeys: Pair[] = [];
  let keysDirty: boolean = false;
  /** Reusable list of pending pair keys for `judge()`. */
  const waiting: Pair[] = [];
  let pendingCount: number = 0;
  /** Clear pairs contribute to coverage but have no row in either output. */
  let clearCount: number = 0;
  /** The pair that was judged or cut off last. */
  let tried: Pair = -1;

  function partnerSet(index: number): Set<number> {
    let set = partners[index];
    if (set === null || set === undefined) {
      set = new Set();
      partners[index] = set;
    }
    return set;
  }

  function setAnswer(key: Pair, value: ICrossingAnswer | null): void {
    const prev = answers.get(key);
    if (prev === value) return;
    if (prev?.type === "clear") --clearCount;
    if (value?.type === "clear") ++clearCount;
    if (prev === undefined) {
      keysDirty = true;
      if (value === null) ++pendingCount;
    } else if (prev === null && value !== null) {
      --pendingCount;
    } else if (prev !== null && value === null) {
      ++pendingCount;
    }
    answers.set(key, value);
  }

  function deleteAnswer(key: Pair): void {
    const prev = answers.get(key);
    if (prev === undefined) return;
    if (prev === null) --pendingCount;
    else if (prev.type === "clear") --clearCount;
    answers.delete(key);
    // On re-entry choose asks again before a law can be used.
    told.delete(key);
    laws.delete(key);
    needGeometry.delete(key);
    keysDirty = true;
  }

  /** A pair without a give or a window shares the session's zero allowance. */
  function lawFor(key: Pair, first: number): ICrossingLaw {
    const known: ICrossingLaw | undefined = laws.get(key);
    if (known !== undefined) return known;
    const pair = present.get(key);
    const give: number = Math.max(gives.get(key) ?? 0, told.get(key) ?? 0);
    if (pair === undefined && give === 0)
      return (zeroAllowance ??= prepareCrossingLaw(0, EMPTY_PAIR_ALLOWANCES));
    const law: ICrossingLaw = prepareCrossingLaw(
      give, pair ?? EMPTY_PAIR_ALLOWANCES, undefined, undefined, first,
    );
    laws.set(key, law);
    return law;
  }

  function meet({ boxed, box }: ICrossingSlot, other: ICrossingSlot): boolean {
    return boxed && other.boxed && doCrossingBoxesMeet(box, other.box);
  }
  function mayJudge(a: number, b: number): boolean {
    const group: number | undefined = slots[a]!.group;
    return (
      a !== b &&
      (group === undefined || group !== slots[b]!.group) &&
      excluded?.has(keyOf(a, b)) !== true
    );
  }

  /** Its slot moves with the part, so it stands where the part does and shares its posed vertices. */
  function surfaceOf(index: number): ICrossingSurface {
    const slot: ICrossingSlot = slots[index]!;
    const known: ICrossingSurface | undefined = surfaces[index];
    return known?.shape === slot.shape ? known : (surfaces[index] = { shape: slot.shape, slot });
  }

  /** Take over the shapes and places, and populate `moved` with the parts that changed. */
  function move({
    places,
    replaced,
    bent,
  }: AutoMoviePhysicsSurfaceCrossing.IReading): void {
    moved.clear();
    // A failed bend must leave the previous poses, tree and answers together.
    if (bent !== undefined && bent.length > 0) {
      const lengths: Map<number, number> | undefined =
        replaced?.length ? new Map<number, number>() : undefined;
      if (lengths !== undefined && replaced !== undefined)
        for (const { part, by } of replaced)
          lengths.set(part, 3 * by.shape.vertices);
      for (const { part, positions } of bent)
        if (positions.length !== (lengths?.get(part) ?? slots[part]!.shape.stated.positions.length))
          throw new RangeError("A bent surface must retain its vertex count.");
    }
    if (replaced !== undefined) {
      for (let i: number = 0; i < replaced.length; ++i) {
        const { part, by } = replaced[i]!;
        takeCrossingPart(by, slots[part]!);
        moved.add(part);
      }
    }
    if (bent !== undefined) {
      for (let i: number = 0; i < bent.length; ++i) {
        const { part, positions, error } = bent[i]!;
        const slot: ICrossingSlot = slots[part]!;
        const copy: Float64Array =
          slot.local !== slot.shape.stated.positions && slot.local instanceof Float64Array
            ? slot.local
            : new Float64Array(positions.length);
        slot.extent = measureCrossingExtent(positions, slot.shape.usedVertices, copy);
        slot.local = copy;
        slot.error = error ?? slot.error;
        moved.add(part);
      }
    }
    for (let index: number = 0; index < count; ++index) {
      const { place, boxed, shape }: ICrossingSlot = slots[index]!;
      if (shape.stated.indices.length === 0) continue;
      const base: number = 12 * index;
      let same: boolean = boxed;
      for (let i: number = 0; i < 12; ++i) {
        const v: number = places[base + i]!;
        if (!Object.is(place[i], v)) {
          same = false;
          place[i] = v;
        }
      }
      if (!same) {
        delete slots[index]!.inverse;
        moved.add(index);
      }
    }
  }

  function findPartners(): void {
    if (moved.size === 0) return;
    for (const index of moved) {
      const slot: ICrossingSlot = slots[index]!;
      slot.posed = false;
      if (slot.shape.stated.indices.length === 0) {
        tree.drop(index);
        slot.boxed = false;
        continue;
      }
      if (boxCrossingPart(slot) || !slot.boxed) slot.search = true;
      tree.put(index, slot.box);
      slot.boxed = true;
    }
    for (const index of moved) {
      const slot: ICrossingSlot = slots[index]!;
      const ownPartners = partners[index];
      if (ownPartners !== null && ownPartners !== undefined) {
        for (const other of ownPartners) {
          // All boxes are current. Only the lower moved endpoint needs to
          // invalidate a shared pair or remove it from both neighbourhoods.
          if (other < index && moved.has(other)) continue;
          const key: Pair = keyOf(index, other);
          needGeometry.delete(key);
          if (mayJudge(index, other) && meet(slot, slots[other]!)) setAnswer(key, null);
          else {
            deleteAnswer(key);
            ownPartners.delete(other);
            partners[other]?.delete(index);
          }
        }
      }
      // If both boxes shrank, every current overlap was already a partner.
      // An expanding neighbour discovers this pair from its own visit.
      if (!slot.boxed || !slot.search) continue;
      slot.search = false;
      tree.visit(slot.box, (other: number): void => {
        const existing = partners[index];
        if (existing?.has(other) || !mayJudge(index, other)) return;
        partnerSet(index).add(other);
        partnerSet(other).add(index);
        setAnswer(keyOf(index, other), null);
      });
    }
  }

  /** Take over the allowances, and drop the answers of the pairs whose own ones changed. */
  function permit(
    allowances: readonly AutoMoviePhysicsSurfaceCrossing.IAllowance[] | undefined,
  ): void {
    if (allowances === undefined || allowances.length === 0) {
      if (present.size === 0) return;
      for (const key of present.keys()) {
        laws.delete(key);
        if (answers.has(key)) setAnswer(key, null);
      }
      present.clear();
      snapshot = [];
      return;
    }
    if (areAlike(snapshot, allowances)) return;
    // Callers may edit a row or its labels in place between successive readings.
    snapshot = allowances.map(({ a, b, depth }) => ({
      a: { part: a.part, ...(a.labels && { labels: a.labels.slice() }) },
      b: { part: b.part, ...(b.labels && { labels: b.labels.slice() }) },
      depth,
    }));
    const next: Map<Pair, AutoMoviePhysicsSurfaceCrossing.IAllowance[]> = new Map();
    for (let i: number = 0; i < snapshot.length; ++i) {
      const allowance = snapshot[i]!;
      const key: Pair = keyOf(allowance.a.part, allowance.b.part);
      const held: AutoMoviePhysicsSurfaceCrossing.IAllowance[] | undefined = next.get(key);
      if (held === undefined) next.set(key, [allowance]);
      else held.push(allowance);
    }
    for (const [key, prevList] of present) {
      const nextList = next.get(key);
      if (nextList !== undefined && areAlike(prevList, nextList)) continue;
      laws.delete(key);
      if (answers.has(key)) setAnswer(key, null);
    }
    for (const [key, nextList] of next) {
      if (present.has(key) || nextList.length === 0) continue;
      laws.delete(key);
      if (answers.has(key)) setAnswer(key, null);
    }
    present = next;
  }

  /**
   * Ask the caller for each near pair. A pair that it passes over keeps what is known of it. One
   * that admits another depth than before loses its answer.
   */
  function choose(
    keys: readonly Pair[],
    ask: AutoMoviePhysicsSurfaceCrossing.IReading["ask"],
  ): void {
    passed?.clear();
    if (ask === undefined && told.size === 0) return;
    for (const key of keys) {
      let depth: number = 0;
      if (ask !== undefined) {
        const a: number = firstOf(key);
        const b: number = secondOf(key);
        const said: number | null = ask({ a, b, surfaceA: surfaceOf(a), surfaceB: surfaceOf(b) });
        if (said === null) {
          (passed ??= new Set()).add(key);
          continue;
        }
        depth = said;
      }
      if (depth === (told.get(key) ?? 0)) continue;
      if (depth === 0) told.delete(key);
      else told.set(key, depth);
      laws.delete(key);
      setAnswer(key, null);
    }
  }

  /**
   * Judge the pairs without an answer in a ring that begins behind the last one that was tried,
   * so a pair that costs more than the budget keeps no other one waiting.
   *
   * @returns How many got an answer.
   */
  function judge(keys: readonly Pair[], budget: ICrossingBudget): number {
    if (pendingCount === 0) return 0;
    waiting.length = 0;
    let start: number = 0;
    for (let i: number = 0; i < keys.length; ++i) {
      const key: Pair = keys[i]!;
      if (answers.get(key) === null && passed?.has(key) !== true) {
        waiting.push(key);
        if (key <= tried) ++start;
      }
    }
    const waitCount: number = waiting.length;
    let judged: number = 0;
    for (let i: number = 0; i < waitCount; ++i) {
      const key: Pair = waiting[(start + i) % waitCount]!;
      const a: number = firstOf(key);
      const one: ICrossingSlot = slots[a]!;
      const other: ICrossingSlot = slots[secondOf(key)]!;
      const clear = !needGeometry.has(key) && isTouchByBoxes(one, other, tolerance);
      if (!clear && (isCrossingBoxOpen(one) || isCrossingBoxOpen(other))) {
        setAnswer(key, { type: "open" });
        ++judged;
        continue;
      }
      if (!clear && budget.left <= 0) {
        needGeometry.add(key);
        continue;
      }
      const answer: ICrossingAnswer | null = clear
        ? { type: "clear" }
        : readCrossingPair(
            one,
            other,
            lawFor(key, a),
            tolerance,
            budget,
          );
      if (answer !== null) {
        needGeometry.delete(key);
        ++judged;
      } else needGeometry.add(key);
      setAnswer(key, answer);
      if (!clear) tried = key;
    }
    return judged;
  }

  return {
    read: (reading): AutoMoviePhysicsSurfaceCrossing.IRead => {
      move(reading);
      findPartners();
      permit(reading.allowances);
      if (keysDirty) {
        sortedKeys.length = 0;
        for (const key of answers.keys()) sortedKeys.push(key);
        sortedKeys.sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
        keysDirty = false;
      }
      choose(sortedKeys, reading.ask);
      // As in a standalone judgment, count from an exactly decrementable limit.
      const whole: number = reading.budget > 0
        ? Math.min(Math.floor(reading.budget), Number.MAX_SAFE_INTEGER)
        : 0;
      const budget: ICrossingBudget = { left: whole };
      const judged: number = judge(sortedKeys, budget);
      const findings: AutoMoviePhysicsSurfaceCrossing.IFinding[] = [];
      const left: AutoMoviePhysicsSurfaceCrossing.ILeft[] = [];
      const rows: number = clearCount === answers.size ? 0 : sortedKeys.length;
      for (let i: number = 0; i < rows; ++i) {
        const key: Pair = sortedKeys[i]!;
        if (passed?.has(key)) continue;
        const answer: ICrossingAnswer | null = answers.get(key)!;
        if (answer?.type === "clear") continue;
        const a: number = firstOf(key);
        const b: number = secondOf(key);
        if (answer === null) left.push({ a, b, reason: "budget" });
        else if (answer.type === "open") left.push({ a, b, reason: "error" });
        else
          findings.push({
            a,
            b,
            point: answer.point,
            labelA: answer.labelA,
            labelB: answer.labelB,
            depth: answer.depth,
            allowed: answer.allowed,
            permitted: answer.type === "admitted",
            cut: answer.type === "beyond" ? answer.line : null,
          });
      }
      return {
        findings,
        left,
        coverage: {
          pairs: answers.size,
          judged,
          tests: whole - Math.max(0, budget.left),
        },
      };
    },
  };
}

const EMPTY_PAIR_ALLOWANCES: readonly AutoMoviePhysicsSurfaceCrossing.IAllowance[] = [];

/** Whether two lists of allowances admit the same. */
function areAlike(
  before: readonly AutoMoviePhysicsSurfaceCrossing.IAllowance[],
  after: readonly AutoMoviePhysicsSurfaceCrossing.IAllowance[],
): boolean {
  return (
    before.length === after.length &&
    before.every((one, i: number): boolean => {
      const other: AutoMoviePhysicsSurfaceCrossing.IAllowance = after[i]!;
      return (
        one === other ||
        (one.depth === other.depth && isSameSide(one.a, other.a) && isSameSide(one.b, other.b))
      );
    })
  );
}

function isSameSide(
  one: AutoMoviePhysicsSurfaceCrossing.ISide,
  other: AutoMoviePhysicsSurfaceCrossing.ISide,
): boolean {
  return (
    one.part === other.part &&
    one.labels?.length === other.labels?.length &&
    (one.labels ?? []).every((label: number, i: number): boolean => label === other.labels![i])
  );
}
