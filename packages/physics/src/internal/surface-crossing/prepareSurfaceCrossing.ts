import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingAnswer } from "./ICrossingAnswer";
import type { ICrossingBudget } from "./ICrossingBudget";
import type { ICrossingSlot } from "./ICrossingSlot";
import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";
import { boxCrossingPart } from "./boxCrossingPart";
import { createDynamicAabbTree } from "./createDynamicAabbTree";
import { doCrossingBoxesMeet } from "./doCrossingBoxesMeet";
import { measureCrossingExtent } from "./measureCrossingExtent";
import { placeCrossingLeaf } from "./placeCrossingLeaf";
import { poseCrossingPart } from "./poseCrossingPart";
import { prepareCrossingLaw } from "./prepareCrossingLaw";
import { queryDynamicAabbTree } from "./queryDynamicAabbTree";
import { readCrossingPair } from "./readCrossingPair";
import { removeDynamicAabbLeaf } from "./removeDynamicAabbLeaf";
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
  const excluded: Set<number> = new Set(
    props.exclusions.map(([a, b]): number => keyOf(a, b)),
  );
  const gives: Map<number, number> = new Map();
  for (const { a, b, depth } of props.gives)
    gives.set(keyOf(a, b), Math.max(gives.get(keyOf(a, b)) ?? 0, depth));
  const tree: IDynamicAabbTree = createDynamicAabbTree();
  const stack: IDynamicAabbNode[] = [];
  /** The partners of each part whose boxes meet its own. */
  const partners: readonly Set<number>[] = slots.map((): Set<number> => new Set());
  const answers: Map<number, ICrossingAnswer | null> = new Map();
  let present: Map<number, AutoMoviePhysicsSurfaceCrossing.IAllowance[]> = new Map();
  /** The pair that was judged or cut off last. */
  let tried: number = -1;

  function meet({ leaf, box }: ICrossingSlot, other: ICrossingSlot): boolean {
    return leaf !== null && other.leaf !== null && doCrossingBoxesMeet(box, other.box);
  }
  function mayJudge(a: number, b: number): boolean {
    const group: number | undefined = slots[a]!.group;
    return (
      a !== b &&
      (group === undefined || group !== slots[b]!.group) &&
      !excluded.has(keyOf(a, b))
    );
  }

  /** Take over the shapes and places, and list the parts that they change. */
  function move({
    places,
    replaced = [],
    bent = [],
  }: AutoMoviePhysicsSurfaceCrossing.IReading): ReadonlySet<number> {
    const moved: Set<number> = new Set();
    for (const { part, by } of replaced) {
      takeCrossingPart(by, slots[part]!);
      moved.add(part);
    }
    for (const { part, positions, error } of bent) {
      const slot: ICrossingSlot = slots[part]!;
      slot.local = Float64Array.from(positions);
      slot.extent = measureCrossingExtent(slot.local, slot.shape.stated.indices);
      slot.error = error ?? slot.error;
      moved.add(part);
    }
    for (let index: number = 0; index < count; ++index) {
      const { place, leaf }: ICrossingSlot = slots[index]!;
      let same: boolean = leaf !== null;
      for (let i: number = 0; i < 12; ++i) {
        if (place[i] !== places[12 * index + i]) same = false;
        place[i] = places[12 * index + i]!;
      }
      if (!same) moved.add(index);
    }
    return moved;
  }

  function findPartners(moved: ReadonlySet<number>): void {
    for (const index of moved) {
      const slot: ICrossingSlot = slots[index]!;
      slot.posed = false;
      if (slot.shape.stated.indices.length === 0) {
        if (slot.leaf !== null) removeDynamicAabbLeaf(tree, slot.leaf);
        slot.leaf = null;
        continue;
      }
      const before: Float64Array | null = slot.leaf === null ? null : slot.box.slice();
      boxCrossingPart(slot);
      slot.leaf = placeCrossingLeaf(tree, slot.leaf, index, slot.box, before);
    }
    for (const index of moved) {
      const slot: ICrossingSlot = slots[index]!;
      for (const other of partners[index]!) {
        const key: number = keyOf(index, other);
        if (meet(slot, slots[other]!)) answers.set(key, null);
        else {
          answers.delete(key);
          partners[index]!.delete(other);
          partners[other]!.delete(index);
        }
      }
      if (slot.leaf === null) continue;
      const [x, y, z, toX, toY, toZ] = slot.box;
      queryDynamicAabbTree(tree, x!, y!, z!, toX!, toY!, toZ!, stack, (other: number): void => {
        if (partners[index]!.has(other) || !mayJudge(index, other) || !meet(slot, slots[other]!))
          return;
        partners[index]!.add(other);
        partners[other]!.add(index);
        answers.set(keyOf(index, other), null);
      });
    }
  }

  /** Take over the allowances, and drop the answers of the pairs whose own ones changed. */
  function permit(allowances: readonly AutoMoviePhysicsSurfaceCrossing.IAllowance[]): void {
    const next: Map<number, AutoMoviePhysicsSurfaceCrossing.IAllowance[]> = new Map();
    for (const allowance of allowances) {
      const key: number = keyOf(allowance.a.part, allowance.b.part);
      const held: AutoMoviePhysicsSurfaceCrossing.IAllowance[] | undefined = next.get(key);
      if (held === undefined) next.set(key, [allowance]);
      else held.push(allowance);
    }
    for (const key of new Set([...present.keys(), ...next.keys()]))
      if (answers.has(key) && !areAlike(present.get(key) ?? [], next.get(key) ?? []))
        answers.set(key, null);
    present = next;
  }

  /**
   * Judge the pairs without an answer in a ring that begins behind the last one that was tried,
   * so a pair that costs more than the budget keeps no other one waiting.
   *
   * @returns How many got an answer.
   */
  function judge(keys: readonly number[], budget: ICrossingBudget): number {
    const waiting: readonly number[] = keys.filter(
      (key: number): boolean => answers.get(key) === null,
    );
    const start: number = waiting.filter((key: number): boolean => key <= tried).length;
    let judged: number = 0;
    for (let i: number = 0; i < waiting.length && budget.left > 0; ++i) {
      const key: number = waiting[(start + i) % waiting.length]!;
      const a: number = Math.floor(key / count);
      const answer: ICrossingAnswer | null = readCrossingPair(
        poseCrossingPart(slots[a]!),
        poseCrossingPart(slots[key % count]!),
        prepareCrossingLaw(
          gives.get(key) ?? 0,
          (present.get(key) ?? []).map((allowance) => {
            const [one, other] =
              allowance.a.part === a ? [allowance.a, allowance.b] : [allowance.b, allowance.a];
            return { one: one.labels, other: other.labels, depth: allowance.depth };
          }),
        ),
        props.tolerance,
        budget,
      );
      if (answer !== null) ++judged;
      answers.set(key, answer);
      tried = key;
    }
    return judged;
  }

  return {
    read: (reading): AutoMoviePhysicsSurfaceCrossing.IRead => {
      findPartners(move(reading));
      permit(reading.allowances ?? []);
      const budget: ICrossingBudget = { left: reading.budget };
      const keys: readonly number[] = [...answers.keys()].sort(
        (a: number, b: number): number => a - b,
      );
      const judged: number = judge(keys, budget);
      const findings: AutoMoviePhysicsSurfaceCrossing.IFinding[] = [];
      const left: AutoMoviePhysicsSurfaceCrossing.ILeft[] = [];
      for (const key of keys) {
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
