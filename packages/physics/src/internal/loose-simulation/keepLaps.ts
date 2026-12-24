import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseLap } from "./ILooseLap";
import type { ILooseLapPair } from "./ILooseLapPair";
import type { ILooseLapTouch } from "./ILooseLapTouch";
import type { ILooseState } from "./ILooseState";
import { readFoot } from "./readFoot";

/**
 * Keep what cords do to each other at the end of a step.
 *
 * Two that stick let go once they pull each other by more than they bear. What stops them in the step that
 * catches them, and in the next one, is no lasting pull. What was let go pushes nothing until it was apart.
 */
export function keepLaps(
  one: ILooseCase,
  listed: readonly ILooseLapPair[],
  { touches, sunk }: { readonly touches: readonly ILooseLapTouch[]; readonly sunk: ReadonlyMap<ILooseLapPair, number> },
  from: Pick<ILooseState, "laps" | "calm">,
  places: Float64Array,
): IKept {
  const { cords, owners, masses, pieces } = one;
  const pulls: Map<ILooseCross, [number, number, number]> = new Map();
  for (const { pair: { cross, last }, force } of touches) {
    if (
      cross.rule.kind !== "sticks" ||
      cross.rule.breaks === null ||
      last?.mark !== 3 ||
      from.calm < 0
    )
      continue;
    const sum: [number, number, number] = pulls.get(cross) ?? [0, 0, 0];
    pulls.set(cross, [sum[0] + force[0], sum[1] + force[1], sum[2] + force[2]]);
  }
  const loosed: ReadonlySet<ILooseCross> = new Set(
    [...pulls].flatMap(
      ([cross, [x, y, z]]) => (Math.sqrt(x * x + y * y + z * z) > cross.rule.breaks!
        ? [cross]
        : []),
    ),
  );

  const laps: ILooseLap[] = [];
  const touching: Set<ILooseLapPair> = new Set();
  for (const { pair, anchor, feet, slides } of touches) {
    touching.add(pair);
    if (loosed.has(pair.cross)) continue;
    laps.push({
      a: pair.a,
      b: pair.b,
      mark: pair.cross.rule.kind === "sticks" ? 3 : slides ? 5 : 1,
      anchor,
      feet,
      sunk: sunk.get(pair) ?? 0,
    });
  }
  for (const [pair, own] of sunk)
    if (!touching.has(pair))
    laps.push({ a: pair.a, b: pair.b, mark: 0, anchor: [0, 0, 0], feet: [0, 0], sunk: own });
  for (const { a, b, cross, gone } of listed)
    if (
      a >= masses.length &&
      (gone ||
      loosed.has(cross)) &&
      readFoot(one, a, b, places).length < cross.near
    )
      laps.push({ a, b, mark: 2, anchor: [0, 0, 0], feet: [0, 0], sunk: 0 });

  /** The cords that touch each other. */
  function touchesOf(all: readonly ILooseLap[]): string {
    const keys: readonly number[] = all.filter(({ mark }) => mark % 2 > 0).map(
      ({ a, b }) => {
        const [first, second]: readonly number[] = [owners[a < masses.length ? a : pieces[2 * (a - masses.length)]], owners[pieces[2 * b]]].sort(
          (x, y) => x - y,
        );
        return first * cords.length + second;
      },
    );
    return [...new Set(keys)].sort((x, y) => x - y).join();
  }
  return {
    laps,
    unlapped: [...loosed].map((cross) => ({
      cross,
      place: touches.find(({ pair }) => pair.cross === cross)!.place,
    })),
    strikes: touches.some(({ strikes }) => strikes),
    changed: loosed.size > 0 || touchesOf(laps) !== touchesOf(from.laps),
    turns: touches.some(({ turns }) => turns),
    caught: touches.some(
      ({ pair: { cross, last } }) => cross.rule.kind === "sticks" && last?.mark !== 3,
    ),
    depth: touches.reduce(
      (most, { pair: { cross: { rule } }, depth }) => (rule.kind !== "passes" && (rule.layers.length > 0 || rule.give === null)
        ? Math.max(most, depth)
        : most),
      0,
    ),
  };
}

/** What a step leaves of the places at which cords touch, and what of it the step has to know. */
interface IKept {
  /** What the next step finds. */
  readonly laps: readonly ILooseLap[];

  /** Cords that stuck to each other and let go, with the place where they did. */
  readonly unlapped: readonly { readonly cross: ILooseCross; readonly place: readonly [number, number, number] }[];

  /** Whether something firm ended a speed at once. */
  readonly strikes: boolean;

  /** Whether two cords began or ceased to touch, or let go. */
  readonly changed: boolean;

  /** Whether the friction of a touch jumps behind this step. */
  readonly turns: boolean;

  /** Whether something was caught, so that nothing before it counts. */
  readonly caught: boolean;

  /** Greatest depth of a touch whose give nobody stated, metres. */
  readonly depth: number;
}
