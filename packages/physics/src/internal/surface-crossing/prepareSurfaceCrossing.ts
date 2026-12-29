import type { AutoMoviePhysicsBoxTree } from "../../services/AutoMoviePhysicsBoxTree";
import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingAnswer } from "./ICrossingAnswer";
import type { ICrossingBudget } from "./ICrossingBudget";
import type { ICrossingSlot } from "./ICrossingSlot";
import { boxCrossingPart } from "./boxCrossingPart";
import { doCrossingBoxesMeet } from "./doCrossingBoxesMeet";
import { measureCrossingExtent } from "./measureCrossingExtent";
import { poseCrossingPart } from "./poseCrossingPart";
import { prepareBoxTree } from "./prepareBoxTree";
import { prepareCrossingLaw } from "./prepareCrossingLaw";
import { readCrossingPair } from "./readCrossingPair";
import { takeCrossingPart } from "./takeCrossingPart";

/**
 * Keep surfaces with their boxes in one tree and the last answer of each pair whose boxes meet.
 *
 * A part that moved looks for its partners anew and its pairs lose their answers. A pair also
 * loses it when its allowances change. A pair that the budget cut off has none and is read
 * again.
 */
export function prepareSurfaceCrossing(
  props: AutoMoviePhysicsSurfaceCrossing.IProps,
): AutoMoviePhysicsSurfaceCrossing.ISession {
  const slots: readonly ICrossingSlot[] = props.parts.map(
    (part): ICrossingSlot => takeCrossingPart(part),
  );
  const count: number = slots.length;
  /** One number for a pair in either order. */
  function keyOf(a: number, b: number): number {
    return Math.min(a, b) * count + Math.max(a, b);
  }
  const excluded = new Set<number>();
  for (const [a, b] of props.exclusions) excluded.add(keyOf(a, b));
  const gives: Map<number, number> = new Map();
  for (const { a, b, depth } of props.gives)
    gives.set(keyOf(a, b), Math.max(gives.get(keyOf(a, b)) ?? 0, depth));
  const tree: AutoMoviePhysicsBoxTree.ITree = prepareBoxTree();
  /** Lazily allocated partners of each part whose boxes meet its own. */
  const partners: (Set<number> | null)[] = new Array(count).fill(null);
  const answers: Map<number, ICrossingAnswer | null> = new Map();
  let present: Map<number, AutoMoviePhysicsSurfaceCrossing.IAllowance[]> = new Map();
  let snapshot: AutoMoviePhysicsSurfaceCrossing.IAllowance[] = [];
  const laws = new Map<number, ReturnType<typeof prepareCrossingLaw>>();
  /** Reusable set of parts modified during a single read(). */
  const moved: Set<number> = new Set();
  /** Cached sorted keys of `answers` to avoid sorting on unchanged/rest frames. */
  const sortedKeys: number[] = [];
  let keysDirty: boolean = false;
  /** Reusable list of pending pair keys for `judge()`. */
  const waiting: number[] = [];
  let pendingCount: number = 0;
  /** The pair that was judged or cut off last. */
  let tried: number = -1;

  function partnerSet(index: number): Set<number> {
    let set = partners[index];
    if (set === null || set === undefined) {
      set = new Set();
      partners[index] = set;
    }
    return set;
  }

  function setAnswer(key: number, value: ICrossingAnswer | null): void {
    const prev = answers.get(key);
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

  function deleteAnswer(key: number): void {
    const prev = answers.get(key);
    if (prev === undefined) return;
    if (prev === null) --pendingCount;
    answers.delete(key);
    keysDirty = true;
  }

  function meet({ boxed, box }: ICrossingSlot, other: ICrossingSlot): boolean {
    return boxed && other.boxed && doCrossingBoxesMeet(box, other.box);
  }
  function mayJudge(a: number, b: number): boolean {
    const group: number | undefined = slots[a]!.group;
    return (
      a !== b &&
      (group === undefined || group !== slots[b]!.group) &&
      !excluded.has(keyOf(a, b))
    );
  }

  /** Take over the shapes and places, and populate `moved` with the parts that changed. */
  function move({
    places,
    replaced,
    bent,
  }: AutoMoviePhysicsSurfaceCrossing.IReading): void {
    moved.clear();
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
        if (positions.length !== slot.shape.stated.positions.length)
          throw new RangeError("A bent surface must retain its vertex count.");
        if (slot.local !== slot.shape.stated.positions && slot.local instanceof Float64Array)
          slot.local.set(positions);
        else slot.local = Float64Array.from(positions);
        slot.extent = measureCrossingExtent(
          slot.local,
          slot.shape.stated.indices,
          slot.shape.usedVertices,
        );
        slot.error = error ?? slot.error;
        moved.add(part);
      }
    }
    for (let index: number = 0; index < count; ++index) {
      const { place, boxed }: ICrossingSlot = slots[index]!;
      const base: number = 12 * index;
      let same: boolean = boxed;
      for (let i: number = 0; i < 12; ++i) {
        const v: number = places[base + i]!;
        if (place[i] !== v) {
          same = false;
          place[i] = v;
        }
      }
      if (!same) moved.add(index);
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
      boxCrossingPart(slot);
      tree.put(index, slot.box);
      slot.boxed = true;
    }
    for (const index of moved) {
      const slot: ICrossingSlot = slots[index]!;
      const ownPartners = partners[index];
      if (ownPartners !== null && ownPartners !== undefined) {
        for (const other of ownPartners) {
          const key: number = keyOf(index, other);
          if (meet(slot, slots[other]!)) setAnswer(key, null);
          else {
            deleteAnswer(key);
            ownPartners.delete(other);
            partners[other]?.delete(index);
          }
        }
      }
      if (!slot.boxed) continue;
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
        if (answers.has(key)) setAnswer(key, null);
      }
      present.clear();
      laws.clear();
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
    laws.clear();
    const next: Map<number, AutoMoviePhysicsSurfaceCrossing.IAllowance[]> = new Map();
    for (let i: number = 0; i < snapshot.length; ++i) {
      const allowance = snapshot[i]!;
      const key: number = keyOf(allowance.a.part, allowance.b.part);
      const held: AutoMoviePhysicsSurfaceCrossing.IAllowance[] | undefined = next.get(key);
      if (held === undefined) next.set(key, [allowance]);
      else held.push(allowance);
    }
    for (const [key, prevList] of present) {
      if (answers.has(key)) {
        const nextList = next.get(key);
        if (nextList === undefined || !areAlike(prevList, nextList))
          setAnswer(key, null);
      }
    }
    for (const [key, nextList] of next) {
      if (answers.has(key) && !present.has(key) && nextList.length > 0)
        setAnswer(key, null);
    }
    present = next;
  }

  /**
   * Judge the pairs without an answer in a ring that begins behind the last one that was tried,
   * so a pair that costs more than the budget keeps no other one waiting.
   *
   * @returns How many got an answer.
   */
  function judge(keys: readonly number[], budget: ICrossingBudget): number {
    if (pendingCount === 0) return 0;
    waiting.length = 0;
    let start: number = 0;
    for (let i: number = 0; i < keys.length; ++i) {
      const key: number = keys[i]!;
      if (answers.get(key) === null) {
        waiting.push(key);
        if (key <= tried) ++start;
      }
    }
    const waitCount: number = waiting.length;
    let judged: number = 0;
    for (let i: number = 0; i < waitCount && budget.left > 0; ++i) {
      const key: number = waiting[(start + i) % waitCount]!;
      const a: number = Math.floor(key / count);
      let law = laws.get(key);
      if (law === undefined) {
        const pair = present.get(key);
        law = prepareCrossingLaw(gives.get(key) ?? 0, pair ?? EMPTY_PAIR_ALLOWANCES, undefined, undefined, a);
        if (pair !== undefined) laws.set(key, law);
      }
      const answer: ICrossingAnswer | null = readCrossingPair(
        poseCrossingPart(slots[a]!),
        poseCrossingPart(slots[key % count]!),
        law,
        props.tolerance,
        budget,
      );
      if (answer !== null) ++judged;
      setAnswer(key, answer);
      tried = key;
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
        sortedKeys.sort((a: number, b: number): number => a - b);
        keysDirty = false;
      }
      const budget: ICrossingBudget = { left: reading.budget };
      const judged: number = judge(sortedKeys, budget);
      const findings: AutoMoviePhysicsSurfaceCrossing.IFinding[] = [];
      const left: AutoMoviePhysicsSurfaceCrossing.ILeft[] = [];
      for (let i: number = 0; i < sortedKeys.length; ++i) {
        const key: number = sortedKeys[i]!;
        const a: number = Math.floor(key / count);
        const b: number = key % count;
        const answer: ICrossingAnswer | null = answers.get(key)!;
        if (answer === null) left.push({ a, b, reason: "budget" });
        else if (answer.type === "open") left.push({ a, b, reason: "error" });
        else if (answer.type !== "clear")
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
          tests: reading.budget - Math.max(0, budget.left),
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
