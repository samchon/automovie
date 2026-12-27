import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartRefinementClosure,
  IAutoMovieRecoveryError,
} from "../contracts";

import { createRecoveryChartDistanceHeap } from "../chart-topology/createRecoveryChartDistanceHeap";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { RecoveryTensorSide } from "../tensor-sides/RecoveryTensorSide";

/** One covering partition. A refused series of closures must be rolled back as a unit. */
export function prepareRecoveryChartPartition(
  input: Pick<IAutoMovieRecoveryChartRefinementClosure.IInput, "leaves" | "maxLeaves">,
): IAutoMovieResult<{
  readonly leaves: ReadonlyMap<string, Leaf>;
  readonly close: (request: IAutoMovieRecoveryChartRefinementClosure.IInput["request"]) =>
    IAutoMovieResult<Split[], Admission, null>;
  readonly commit: () => void;
  readonly rollback: () => void;
}, Admission, null> {
  type Edge = { leaf: string; start: number; end: number };
  type Line = {
    index: number;
    axis: 0 | 1;
    value: number;
    positive: Edge[];
    negative: Edge[];
  };
  function refuse(
    path: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      path,
      value,
      "A complete unit-square partition and a representable split within its leaf limit.",
      reason,
      "Correct the indicated partition or split, or increase the allowed number of leaves.",
    );
  }
  if (input.leaves.length === 0)
    return refuse("$input.leaves", input.leaves, "A covering private partition is required");
  if (input.maxLeaves < input.leaves.length)
    return refuse("$input.maxLeaves", input.maxLeaves, "The private partition already exceeds its leaf limit");
  const leaves: Map<string, Leaf> = new Map(),
    removed: Set<string> = new Set(),
    parents: Leaf[] = [],
    splits: Split[] = [];
  for (const [index, leaf] of input.leaves.entries()) {
    if (
      !leaf.id.trim() ||
      leaves.has(leaf.id) ||
      !leaf.root.trim() ||
      !Number.isSafeInteger(leaf.level) ||
      leaf.level < 0 ||
      !leaf.bounds.every((x: number): boolean => x >= 0 && x <= 1) ||
      leaf.bounds[0] >= leaf.bounds[1] ||
      leaf.bounds[2] >= leaf.bounds[3]
    )
      return refuse(
        `$input.leaves[${index}]`,
        leaf,
        "Private leaves need unique names, roots, safe levels and positive unit rectangles",
      );
    leaves.set(leaf.id, {
      id: leaf.id,
      root: leaf.root,
      level: leaf.level,
      bounds: [leaf.bounds[0], leaf.bounds[1], leaf.bounds[2], leaf.bounds[3]],
    });
  }
  function coverage(): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> | undefined {
    const rows: Leaf[] = [...leaves.values()];
    const ys: number[] = [
      ...new Set(
        rows.flatMap((leaf: Leaf): number[] => [
          leaf.bounds[2],
          leaf.bounds[3],
        ]),
      ),
    ].sort((a: number, b: number): number => a - b);
    const indices: Map<number, number> = new Map(
      ys.map((y: number, i: number): [number, number] => [y, i]),
    );
    const events: IRecoveryChartRefinementClosureEvent[] = rows.flatMap(
      (leaf: Leaf): { x: number; lo: number; hi: number; delta: number }[] =>
        [1, -1].map(
          (
            delta: number,
            side: number,
          ): { x: number; lo: number; hi: number; delta: number } => ({
            x: leaf.bounds[side]!,
            lo: indices.get(leaf.bounds[2])!,
            hi: indices.get(leaf.bounds[3])! - 1,
            delta,
          }),
        ),
    );
    events.sort(
      (a: (typeof events)[number], b: (typeof events)[number]): number =>
        a.x - b.x,
    );
    if (
      ys[0] !== 0 ||
      ys.at(-1) !== 1 ||
      events[0]!.x !== 0 ||
      events.at(-1)!.x !== 1
    )
      return refuse(
        "$input.leaves",
        input.leaves,
        "Private rectangles do not reach every unit-square boundary",
      );
    const minimum: number[] = new Array(4 * ys.length).fill(0),
      maximum: number[] = minimum.slice(),
      lazy: number[] = minimum.slice();
    function add(
      node: number,
      lo: number,
      hi: number,
      a: number,
      b: number,
      delta: number,
    ): void {
      if (a <= lo && hi <= b) {
        minimum[node]! += delta;
        maximum[node]! += delta;
        lazy[node]! += delta;
        return;
      }
      const middle: number = Math.floor((lo + hi) / 2);
      if (a <= middle) add(2 * node, lo, middle, a, b, delta);
      if (b > middle) add(2 * node + 1, middle + 1, hi, a, b, delta);
      minimum[node] =
        lazy[node]! + Math.min(minimum[2 * node]!, minimum[2 * node + 1]!);
      maximum[node] =
        lazy[node]! + Math.max(maximum[2 * node]!, maximum[2 * node + 1]!);
    }
    for (let at: number = 0; at < events.length; ) {
      const x: number = events[at]!.x;
      do {
        const event: (typeof events)[number] = events[at++]!;
        add(1, 0, ys.length - 2, event.lo, event.hi, event.delta);
      } while (at < events.length && events[at]!.x === x);
      if (
        at < events.length
          ? minimum[1] !== 1 || maximum[1] !== 1
          : minimum[1] !== 0 || maximum[1] !== 0
      )
        return refuse(
          "$input.leaves",
          { x, next: events[at]?.x ?? null },
          "Private rectangle coverage has a positive-area gap or overlap",
        );
    }
  }
  const invalidCover: ReturnType<typeof coverage> = coverage();
  if (invalidCover) return invalidCover;
  function occupied(id: string): boolean {
    return leaves.has(id) || removed.has(id);
  }
  function split(
    request: Split,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> | undefined {
    const parent: Leaf | undefined = leaves.get(request.leaf);
    if (!parent || (request.axis !== 0 && request.axis !== 1))
      return refuse(
        "$input.request",
        request,
        "A closure split requires a retained leaf, axis and global phase",
      );
    const lower: number = 2 * request.axis,
      upper: number = lower + 1;
    if (
      !(request.parameter > parent.bounds[lower]! &&
        request.parameter < parent.bounds[upper]!)
    )
      return refuse("$input.request.parameter", request, "A closure split is not representably inside its leaf");
    if (leaves.size >= input.maxLeaves)
      return refuse(
        "$input.maxLeaves",
        { limit: input.maxLeaves, required: leaves.size + 1, split: request },
        "Private interface closure exceeds maxLeaves",
      );
    if (
      !Number.isSafeInteger(parent.level + 1) ||
      occupied(`${parent.id}.0`) ||
      occupied(`${parent.id}.1`)
    )
      return refuse(
        "$input.request",
        request,
        "Closure child levels or names cannot be represented uniquely",
      );
    parents.push(parent);
    removed.add(parent.id);
    leaves.delete(parent.id);
    lift(parent);
    for (const side of [0, 1] as const) {
      const id: string = `${parent.id}.${side}`,
        bounds: Leaf["bounds"] = [...parent.bounds];
      bounds[side === 0 ? upper : lower] = request.parameter;
      const child: Leaf = {
        id,
        root: parent.root,
        level: parent.level + 1,
        bounds,
      };
      leaves.set(id, child);
      lay(child);
    }
    splits.push({ ...request });
  }
  const lines: Map<string, Line> = new Map(),
    keys: string[] = [],
    changed: Set<Line> = new Set();
  // Each axis has a distinct key per coordinate. Keeping the axes separate
  // preserves the exact ordering even for neighbouring binary64 coordinates.
  const queues = [
    createRecoveryChartDistanceHeap(keys),
    createRecoveryChartDistanceHeap(keys),
  ] as const;
  function mark(line: Line): void {
    if (changed.has(line)) return;
    changed.add(line);
    queues[line.axis].push(line.index, line.value);
  }

  /** Visit the interior lines that carry the sides of a leaf. */
  function visit(
    leaf: Leaf,
    change: (line: Line, side: "positive" | "negative") => void,
  ): void {
    for (const side of RecoveryTensorSide.ALL) {
      const axis: 0 | 1 = RecoveryTensorSide.axis(side),
        value: number = leaf.bounds[RecoveryTensorSide.bound(side)];
      if (value === 0 || value === 1) continue;
      const key: string = `${axis}:${value}`;
      let line: Line | undefined = lines.get(key);
      if (line === undefined) {
        line = { index: keys.length, axis, value, positive: [], negative: [] };
        keys.push(key);
        lines.set(key, line);
      }
      change(
        line,
        RecoveryTensorSide.walk(side) === 1 ? "positive" : "negative",
      );
      mark(line);
    }
  }
  function lay(leaf: Leaf): void {
    visit(leaf, (line: Line, side: "positive" | "negative"): void => {
      line[side].push({
        leaf: leaf.id,
        start: leaf.bounds[2 * line.axis]!,
        end: leaf.bounds[2 * line.axis + 1]!,
      });
    });
  }
  function lift(leaf: Leaf): void {
    visit(leaf, (line: Line, side: "positive" | "negative"): void => {
      line[side] = line[side].filter((edge: Edge): boolean => edge.leaf !== leaf.id);
    });
  }

  /** The split that a pair of partly overlapping sides needs, if any. */
  function inspect(line: Line): Split | null {
    function order(a: Edge, b: Edge): number {
      return (
        a.start - b.start ||
        a.end - b.end ||
        AutoMovieGeometryText.compareCodeUnits(a.leaf, b.leaf)
      );
    }
    line.positive.sort(order);
    line.negative.sort(order);
    for (
      let a: number = 0, b: number = 0;
      a < line.positive.length && b < line.negative.length;
    ) {
      const first: Edge = line.positive[a]!,
        second: Edge = line.negative[b]!;
      if (
        first.start < second.start &&
        second.start < first.end &&
        first.end < second.end
      )
        return {
          leaf: second.leaf,
          axis: line.axis,
          parameter: first.end,
          reason: "interface-closure",
        };
      if (
        second.start < first.start &&
        first.start < second.end &&
        second.end < first.end
      )
        return {
          leaf: first.leaf,
          axis: line.axis,
          parameter: second.end,
          reason: "interface-closure",
        };
      if (first.end <= second.end) a++;
      if (second.end <= first.end) b++;
    }
    return null;
  }
  for (const leaf of leaves.values()) lay(leaf);
  let retained: number = keys.length;
  let agreed: boolean = false;

  function close(
    request: IAutoMovieRecoveryChartRefinementClosure.IInput["request"],
  ): IAutoMovieResult<Split[], Admission, null> {
    removed.clear();
    splits.length = 0;
    const invalidRequest: ReturnType<typeof split> = split({
      ...request,
      reason: "requested",
    });
    if (invalidRequest) return invalidRequest;
    while (changed.size > 0) {
      const queue = queues[0].size() > 0 ? queues[0] : queues[1];
      const line: Line = lines.get(keys[queue.pop().vertex]!)!;
      changed.delete(line);
      const next: Split | null = inspect(line);
      if (next === null) continue;
      const invalidPropagation: ReturnType<typeof split> = split(next);
      if (invalidPropagation) return invalidPropagation;
    }
    // The two children replace precisely their parent's rectangle. Neither
    // the cover nor an untouched interface can have changed elsewhere.
    return { success: true, value: splits.slice() };
  }

  function commit(): void {
    parents.length = 0;
    retained = keys.length;
    agreed = true;
  }

  function rollback(): void {
    while (parents.length > 0) {
      const parent: Leaf = parents.pop()!;
      for (const side of [0, 1]) {
        const id: string = `${parent.id}.${side}`;
        lift(leaves.get(id)!);
        leaves.delete(id);
      }
      leaves.set(parent.id, parent);
      lay(parent);
    }
    for (const queue of queues) while (queue.size() > 0) queue.pop();
    changed.clear();
    while (keys.length > retained) lines.delete(keys.pop()!);
    if (!agreed) for (const line of lines.values()) mark(line);
  }
  return { success: true, value: { leaves, close, commit, rollback } };
}
type Leaf = IAutoMovieRecoveryChartRefinementClosure.IResult["leaves"][number];
type Split = IAutoMovieRecoveryChartRefinementClosure.IResult["splits"][number];

type Admission = IAutoMovieRecoveryError.IAdmission;

interface IRecoveryChartRefinementClosureEvent {
  x: number;
  lo: number;
  hi: number;
  delta: number;
}
